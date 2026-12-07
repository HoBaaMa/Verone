import type { ShippingAddress, User } from "@/types";
import type { AdminOrder } from "./types";
import { customerName } from "./lib";

export interface Customer {
  /** Lowercased email or phone; stable across orders. */
  id: string;
  name: string;
  email: string;
  phone: string;
  region: "EG" | "US" | null;
  orders: AdminOrder[];
  /** Spend per currency, excluding cancelled orders. */
  spend: { EGP: number; USD: number };
  lastOrderAt: string | null;
  firstSeenAt: string;
  addresses: ShippingAddress[];
  hasAccount: boolean;
}

const key = (value: string) => value.trim().toLowerCase().replace(/[\s-]/g, "");
const addressKey = (a: ShippingAddress) => key(`${a.country}|${a.region}|${a.city}|${a.street}|${a.details}`);

/**
 * Customer directory derived from order history plus demo accounts. The API
 * would serve this from its customers table; the shape matches.
 */
export function buildCustomers(orders: AdminOrder[], accounts: User[]): Customer[] {
  const map = new Map<string, Customer>();
  // Oldest first so the newest order wins name, phone and region.
  for (const o of [...orders].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    const id = key(o.contact.email || o.contact.phone);
    const c =
      map.get(id) ??
      ({
        id,
        name: "",
        email: o.contact.email,
        phone: o.contact.phone,
        region: null,
        orders: [],
        spend: { EGP: 0, USD: 0 },
        lastOrderAt: null,
        firstSeenAt: o.createdAt,
        addresses: [],
        hasAccount: false,
      } satisfies Customer);
    c.name = customerName(o);
    c.phone = o.contact.phone || c.phone;
    c.region = o.address.country;
    c.orders.unshift(o);
    if (o.status !== "cancelled") c.spend[o.currency] += o.totals.total;
    c.lastOrderAt = o.createdAt;
    if (!c.addresses.some((a) => addressKey(a) === addressKey(o.address))) c.addresses.unshift(o.address);
    map.set(id, c);
  }
  for (const u of accounts) {
    const id = key(u.identifier);
    const existing = map.get(id);
    if (existing) {
      existing.hasAccount = true;
      if (u.createdAt < existing.firstSeenAt) existing.firstSeenAt = u.createdAt;
      continue;
    }
    const isEmail = u.identifier.includes("@");
    map.set(id, {
      id,
      name: u.fullName,
      email: isEmail ? u.identifier : "",
      phone: isEmail ? "" : u.identifier,
      region: null,
      orders: [],
      spend: { EGP: 0, USD: 0 },
      lastOrderAt: null,
      firstSeenAt: u.createdAt,
      addresses: [],
      hasAccount: true,
    });
  }
  return [...map.values()].sort((a, b) => (b.lastOrderAt ?? b.firstSeenAt).localeCompare(a.lastOrderAt ?? a.firstSeenAt));
}
