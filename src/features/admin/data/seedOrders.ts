import type { CartItem, DeliveryMethod, PaymentDetails, ShippingAddress } from "@/types";
import { products } from "@/data/mock/products";
import { localizeProduct } from "@/data/mock/i18n/localize";
import { calculateCheckoutTotals } from "@/features/cart/lib/cartCalculations";
import type { PaymentStatus } from "@/types";
import type { AdminOrder, OrderStatus, StatusEvent } from "../types";

/** Small deterministic PRNG so the demo data is identical on every load. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const EG_CUSTOMERS = [
  ["Nour", "El-Sayed"],
  ["Mariam", "Fouad"],
  ["Salma", "Hassan"],
  ["Yasmin", "Abdelrahman"],
  ["Farida", "Mostafa"],
  ["Habiba", "Kamel"],
  ["Laila", "Shawky"],
  ["Omar", "Nabil"],
  ["Hana", "Zaki"],
  ["Malak", "Ibrahim"],
  ["Jana", "Sherif"],
  ["Rana", "Adel"],
  ["Dina", "Morsy"],
  ["Karim", "Tawfik"],
];

const US_CUSTOMERS = [
  ["Olivia", "Bennett"],
  ["Ava", "Thompson"],
  ["Sophia", "Ramirez"],
  ["Emma", "Collins"],
  ["Grace", "Whitaker"],
  ["Chloe", "Nguyen"],
  ["Madison", "Brooks"],
  ["Leah", "Kaplan"],
  ["Isabel", "Ortiz"],
  ["Natalie", "Hughes"],
];

const EG_PLACES: Array<Pick<ShippingAddress, "region" | "city" | "street" | "landmark">> = [
  { region: "Cairo", city: "Zamalek", street: "14 Brazil St.", landmark: "Opposite Cilantro café" },
  {
    region: "Cairo",
    city: "New Cairo",
    street: "90th St., Fifth Settlement",
    landmark: "Near Point 90 Mall",
  },
  {
    region: "Cairo",
    city: "Heliopolis",
    street: "22 El-Merghany St.",
    landmark: "Next to Korba metro",
  },
  {
    region: "Cairo",
    city: "Maadi",
    street: "Road 9, Sarayat",
    landmark: "Behind Maadi Grand Mall",
  },
  {
    region: "Giza",
    city: "Sheikh Zayed",
    street: "Beverly Hills Compound, Bldg 17",
    landmark: "Gate 3",
  },
  {
    region: "Giza",
    city: "6th of October",
    street: "Central Axis, District 7",
    landmark: "Near Mall of Arabia",
  },
  { region: "Giza", city: "Dokki", street: "5 Mossadak St.", landmark: "Above Seoudi Market" },
  {
    region: "Alexandria",
    city: "Smouha",
    street: "Victor Emmanuel Sq.",
    landmark: "Facing Smouha Club",
  },
  {
    region: "Alexandria",
    city: "Gleem",
    street: "Corniche Rd., Tower 4",
    landmark: "Sea view entrance",
  },
  {
    region: "Alexandria",
    city: "Sidi Gaber",
    street: "Abou Qir St.",
    landmark: "Near the train station",
  },
];

const US_PLACES: Array<Pick<ShippingAddress, "region" | "city" | "street" | "postalCode">> = [
  { region: "New York", city: "Brooklyn", street: "418 Atlantic Ave", postalCode: "11217" },
  { region: "California", city: "Los Angeles", street: "1520 Sunset Blvd", postalCode: "90026" },
  { region: "Texas", city: "Austin", street: "902 S Lamar Blvd", postalCode: "78704" },
  { region: "Illinois", city: "Chicago", street: "2211 N Clybourn Ave", postalCode: "60614" },
  { region: "Florida", city: "Miami", street: "77 NE 40th St", postalCode: "33137" },
  { region: "Washington", city: "Seattle", street: "1400 E Pine St", postalCode: "98122" },
  { region: "Massachusetts", city: "Boston", street: "305 Newbury St", postalCode: "02115" },
];

const NOTES = [
  "Please call before delivery.",
  "Gift wrap if possible, it's a birthday present.",
  "Leave with the doorman.",
  "Deliver after 5 pm please.",
  "",
  "",
  "",
  "",
];

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** Status for an order of the given age, walking it forward through fulfilment. */
function statusForAge(ageDays: number, roll: number): OrderStatus {
  if (roll < 0.06 && ageDays > 0.5) return "cancelled";
  if (ageDays < 1) return roll < 0.75 ? "pending" : "confirmed";
  if (ageDays < 2) return roll < 0.3 ? "pending" : roll < 0.7 ? "confirmed" : "processing";
  if (ageDays < 4) return roll < 0.5 ? "processing" : "shipped";
  if (ageDays < 7) return roll < 0.55 ? "shipped" : "delivered";
  return "delivered";
}

const FLOW: OrderStatus[] = ["pending", "confirmed", "processing", "shipped", "delivered"];

/** Plausible history up to `status`, spaced out after the order was placed. */
export function buildTimeline(createdAt: string, status: OrderStatus, now: number): StatusEvent[] {
  const start = new Date(createdAt).getTime();
  const steps = [3 * HOUR, 20 * HOUR, 26 * HOUR, 60 * HOUR];
  const events: StatusEvent[] = [{ status: "pending", at: createdAt }];
  if (status === "pending") return events;
  const target = status === "cancelled" ? 1 : FLOW.indexOf(status);
  let t = start;
  for (let i = 1; i <= target; i++) {
    t = Math.min(t + steps[i - 1], now);
    events.push({ status: FLOW[i], at: new Date(t).toISOString() });
  }
  if (status === "cancelled") {
    events.push({ status: "cancelled", at: new Date(Math.min(t + 5 * HOUR, now)).toISOString() });
  }
  return events;
}

/** Payment state implied by a seeded history, with the matching timeline entry. */
function seedPayment(
  method: PaymentDetails["method"],
  status: OrderStatus,
  timeline: StatusEvent[],
): PaymentStatus {
  const last = timeline[timeline.length - 1];
  if (method === "cod") {
    if (status !== "delivered") return "unpaid";
    timeline.push({ status, at: last.at, payment: "paid" });
    return "paid";
  }
  if (status === "cancelled") {
    timeline.push({ status, at: last.at, payment: "refunded" });
    return "refunded";
  }
  return "paid";
}

const toCartItem = (index: number, quantity: number): CartItem => {
  const p = localizeProduct(products[index], "en");
  return {
    productId: p.id,
    slug: p.slug,
    brand: p.brand,
    name: p.name,
    subtitle: p.subtitle,
    image: p.images[0]?.url ?? "",
    size: p.size,
    titles: p.titles,
    prices: p.prices,
    quantity,
  };
};

/**
 * ~90 days of sample orders across Egypt (EGP) and the US (USD), anchored to
 * today so the dashboard always looks current.
 */
export function generateSeedOrders(count = 150): AdminOrder[] {
  const rand = mulberry32(20_260_517);
  const now = Date.now();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const pick = <T>(list: T[]) => list[Math.floor(rand() * list.length)];
  // Favour best sellers so brand and product rankings feel real.
  const weighted = products.flatMap((p, i) =>
    Array(Math.max(1, Math.round(p.popularity / 20))).fill(i),
  );

  const orders: AdminOrder[] = [];
  for (let i = 0; i < count; i++) {
    // Skew towards recent days: denser activity lately.
    const ageDays = Math.floor(Math.pow(rand(), 1.35) * 90);
    const hour = 8 + rand() * 14;
    const created = Math.min(
      today.getTime() - ageDays * DAY + hour * HOUR,
      now - (i + 1) * 9 * 60_000,
    );
    const isEgypt = rand() < 0.66;
    const [firstName, lastName] = pick(isEgypt ? EG_CUSTOMERS : US_CUSTOMERS);
    const lineCount = 1 + Math.floor(rand() * 3);
    const used = new Set<number>();
    const items: CartItem[] = [];
    for (let l = 0; l < lineCount; l++) {
      const index = pick(weighted) as number;
      if (used.has(index)) continue;
      used.add(index);
      items.push(toCartItem(index, rand() < 0.8 ? 1 : 2));
    }
    const currency = isEgypt ? "EGP" : "USD";
    const delivery: DeliveryMethod = rand() < 0.22 ? "express" : "standard";
    const payRoll = rand();
    const payment: PaymentDetails = isEgypt
      ? payRoll < 0.45
        ? { method: "cod" }
        : payRoll < 0.7
          ? { method: "card", cardLast4: String(1000 + Math.floor(rand() * 9000)) }
          : { method: payRoll < 0.86 ? "valu" : "contact", installmentMonths: pick([3, 6, 12]) }
      : { method: "card", cardLast4: String(1000 + Math.floor(rand() * 9000)) };

    const address: ShippingAddress = isEgypt
      ? {
          country: "EG",
          ...pick(EG_PLACES),
          details: `Bldg ${1 + Math.floor(rand() * 40)}, Floor ${1 + Math.floor(rand() * 12)}, Apt ${1 + Math.floor(rand() * 20)}`,
          postalCode: "",
        }
      : {
          country: "US",
          ...pick(US_PLACES),
          details: rand() < 0.4 ? `Apt ${1 + Math.floor(rand() * 30)}${pick(["A", "B", "C"])}` : "",
          landmark: "",
        };

    const createdAt = new Date(created).toISOString();
    const status = statusForAge((now - created) / DAY, rand());
    const timeline = buildTimeline(createdAt, status, now);
    const paymentStatus = seedPayment(payment.method, status, timeline);
    const email =
      `${firstName}.${lastName}`.toLowerCase().replace(/[^a-z.]/g, "") +
      "@" +
      pick(["gmail.com", "outlook.com", "icloud.com"]);
    orders.push({
      id: `seed-${i}`,
      number: "",
      createdAt,
      items,
      currency,
      contact: {
        firstName,
        lastName,
        email,
        phone: isEgypt
          ? `+20 10${Math.floor(10_000_000 + rand() * 89_999_999)}`
          : `+1 (${200 + Math.floor(rand() * 700)}) 555-0${100 + Math.floor(rand() * 899)}`,
        newsletter: rand() < 0.5,
      },
      address,
      delivery,
      payment,
      note: pick(NOTES),
      totals: calculateCheckoutTotals(items, currency, delivery),
      estimatedDelivery: {
        from: new Date(created + 2 * DAY).toISOString(),
        to: new Date(created + 5 * DAY).toISOString(),
      },
      status,
      paymentStatus,
      timeline,
      source: "seed",
    });
  }
  // Oldest first gets the lowest number, like a real sequence.
  orders.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  orders.forEach((o, i) => (o.number = `VR-${24100 + i * 3 + (i % 3)}`));
  return orders.reverse();
}
