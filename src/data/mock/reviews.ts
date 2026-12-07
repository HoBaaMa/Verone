import type { ProductReview, ReviewRating, SkinType } from "@/types";
import { products } from "./products";

type Group = "face" | "hair" | "body" | "sun" | "deo" | "bundle";
type Text = { rating: ReviewRating; title: string; body: string };

/** Review copy by product group, written the way shoppers actually leave reviews. */
const EN: Record<Group, Text[]> = {
  face: [
    { rating: 5, title: "My skin has never looked calmer", body: "Two weeks in and the redness around my nose is basically gone. Absorbs fast, no sticky film under makeup." },
    { rating: 5, title: "Holy grail for oily skin", body: "Controls shine until late afternoon without drying me out. I've already reordered." },
    { rating: 4, title: "Gentle and effective", body: "Visible glow after a week. Took off one star because the pump sometimes sticks." },
    { rating: 3, title: "Nice, but slow results", body: "Texture is lovely and it doesn't break me out, but I expected faster results on dark spots." },
  ],
  hair: [
    { rating: 5, title: "Flakes gone after three washes", body: "I've tried every anti-dandruff product at the pharmacy. This is the first one that actually lasted." },
    { rating: 5, title: "Softer, stronger ends", body: "My hair feels thicker at the roots and my brush has far less shedding. Smells clean, not medicinal." },
    { rating: 4, title: "Great for my scalp", body: "Itching stopped quickly. The bottle could be bigger for the price, but it works." },
  ],
  body: [
    { rating: 5, title: "Rough elbows finally smooth", body: "Rich but not greasy, and the scent fades gently. My skin stays soft until the next shower." },
    { rating: 4, title: "Lovely everyday lotion", body: "Absorbs quickly so I can get dressed right away. I'd love a pump bottle." },
    { rating: 5, title: "Worth every pound", body: "Bought it on sale and now I'm stocking up. My keratosis pilaris is noticeably better." },
  ],
  sun: [
    { rating: 5, title: "No white cast at all", body: "Finally an SPF 50 that disappears on medium-brown skin. Wears beautifully under foundation." },
    { rating: 5, title: "Survived a day at the beach", body: "Reapplied twice in August heat and didn't burn once. Doesn't sting my eyes either." },
    { rating: 4, title: "Light and comfortable", body: "Feels like a moisturiser. Slightly dewy finish, so I powder my T-zone." },
  ],
  deo: [
    { rating: 5, title: "Lasts through a Cairo summer", body: "Still fresh after a full day commuting in 38°C. No yellow marks on white shirts." },
    { rating: 4, title: "Fresh and gentle", body: "No irritation after shaving, which is rare for me. Scent is subtle." },
    { rating: 5, title: "Visible brightening", body: "Underarms look more even after a month. Dries quickly, no residue." },
  ],
  bundle: [
    { rating: 5, title: "The perfect routine in one box", body: "Takes the guesswork out — both products work together and the saving is real." },
    { rating: 5, title: "Gifted it, then bought my own", body: "Beautiful set and great value. My sister loved it so much I ordered one for myself." },
    { rating: 4, title: "Great value", body: "Both steps are good, though I use the serum more than the cleanser. Still a bargain." },
  ],
};

const AR: Record<Group, Text[]> = {
  face: [
    { rating: 5, title: "بشرتي أهدأ من أي وقت", body: "بعد أسبوعين اختفى الاحمرار حول الأنف تقريباً. يمتص بسرعة ولا يترك ملمساً لزجاً تحت المكياج." },
    { rating: 5, title: "الأفضل للبشرة الدهنية", body: "يتحكم في اللمعان حتى آخر اليوم دون أن يجفف بشرتي. طلبته للمرة الثانية." },
    { rating: 4, title: "لطيف وفعّال", body: "لاحظت إشراقة بعد أسبوع. نجمة أقل لأن المضخة تعلق أحياناً." },
  ],
  hair: [
    { rating: 5, title: "اختفت القشرة من ثالث غسلة", body: "جربت كل منتجات القشرة في الصيدلية، وهذا أول منتج تدوم نتيجته فعلاً." },
    { rating: 4, title: "مريح لفروة الرأس", body: "توقفت الحكة بسرعة. أتمنى لو كانت العبوة أكبر، لكنه فعّال." },
  ],
  body: [
    { rating: 5, title: "نعومة تدوم طوال اليوم", body: "قوامه غني لكنه غير دهني، ورائحته خفيفة. بشرتي تبقى ناعمة حتى الاستحمام التالي." },
    { rating: 4, title: "لوشن يومي رائع", body: "يمتص بسرعة فأرتدي ملابسي فوراً. أتمنى عبوة بمضخة." },
  ],
  sun: [
    { rating: 5, title: "بدون أي أثر أبيض", body: "أخيراً واقي شمس SPF 50 يختفي على البشرة القمحية، وثابت تحت كريم الأساس." },
    { rating: 5, title: "صمد يوماً كاملاً على البحر", body: "جددته مرتين في حر أغسطس ولم تحترق بشرتي إطلاقاً، ولا يلسع العين." },
  ],
  deo: [
    { rating: 5, title: "يصمد في صيف القاهرة", body: "ما زلت منتعشة بعد يوم كامل في المواصلات بحرارة 38 درجة، ولا بقع صفراء على القمصان البيضاء." },
    { rating: 4, title: "منعش ولطيف", body: "لا تهيّج بعد الحلاقة، وهذا نادر بالنسبة لي. الرائحة هادئة." },
  ],
  bundle: [
    { rating: 5, title: "روتين كامل في علبة واحدة", body: "يوفّر الحيرة، المنتجان يكمّلان بعضهما والتوفير حقيقي." },
    { rating: 5, title: "أهديتها ثم اشتريت لنفسي", body: "مجموعة جميلة وسعرها ممتاز. أعجبت أختي جداً فطلبت واحدة لي." },
  ],
};

const EN_NAMES = ["Olivia B.", "Ava T.", "Sophia R.", "Emma C.", "Grace W.", "Chloe N.", "Leah K.", "Natalie H.", "Isabel O.", "Maya S."];
const AR_NAMES = ["نور ا.", "مريم ف.", "سلمى ح.", "ياسمين ع.", "فريدة م.", "حبيبة ك.", "ليلى ش.", "هنا ز.", "ملك إ.", "رنا ع."];
const SKIN: Array<SkinType | undefined> = ["oily", "combination", "dry", "normal", "sensitive", undefined];

const groupOf = (category: string): Group =>
  category === "hair"
    ? "hair"
    : category === "body"
      ? "body"
      : category === "sun-care"
        ? "sun"
        : category === "deodorants"
          ? "deo"
          : category === "bundles"
            ? "bundle"
            : "face";

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deterministic review history: 3–7 reviews per product in English and Arabic,
 * mostly approved, with a few pending and one hidden so moderation has work.
 */
export function generateSeedReviews(): ProductReview[] {
  const rand = mulberry32(31_337);
  const now = Date.now();
  const reviews: ProductReview[] = [];
  products.forEach((p, pi) => {
    const group = groupOf(p.categorySlug);
    const count = 3 + Math.floor(rand() * 5);
    for (let i = 0; i < count; i++) {
      const ar = rand() < 0.45;
      const pool = (ar ? AR : EN)[group];
      const text = pool[(pi + i) % pool.length];
      const skinType = group === "face" || group === "sun" ? SKIN[Math.floor(rand() * SKIN.length)] : undefined;
      reviews.push({
        id: `r-${p.id}-${i}`,
        productId: p.id,
        authorName: (ar ? AR_NAMES : EN_NAMES)[Math.floor(rand() * 10)],
        skinType,
        rating: text.rating,
        title: text.title,
        body: text.body,
        lang: ar ? "ar" : "en",
        verifiedBuyer: rand() < 0.8,
        status: "approved",
        createdAt: new Date(now - Math.floor(rand() * 120 + 1) * 86_400_000).toISOString(),
      });
    }
  });
  // A moderation queue: recent pending reviews and one hidden spam-like review.
  const pick = (i: number) => reviews[(i * 37) % reviews.length];
  for (const i of [1, 2, 3, 4]) {
    const r = pick(i);
    r.status = "pending";
    r.createdAt = new Date(now - i * 5 * 3_600_000).toISOString();
  }
  const hidden = pick(9);
  hidden.status = "hidden";
  hidden.rating = 1;
  hidden.title = "Buy followers cheap!!!";
  hidden.body = "Visit my page for cheap followers and likes, link in bio.";
  hidden.lang = "en";
  hidden.verifiedBuyer = false;
  return reviews.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
