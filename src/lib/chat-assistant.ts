import type { DeliveryConfig } from "./content/schema.ts";
import type { Product } from "./domain/types.ts";
import { deliveryNote } from "./pricing.ts";

export interface ChatSiteInfo {
  phone?: string;
  whatsapp?: string;
  email?: string;
  address?: string;
  facebook?: string;
  messengerPage?: string;
  showChatButton?: boolean;
}

export interface ChatAssistantContext {
  products: Product[];
  commerce: DeliveryConfig;
  site: ChatSiteInfo;
}

export interface ChatAssistantReply {
  intent: "greeting" | "price_list" | "how_to_order" | "delivery" | "contact" | "handoff";
  text: string;
  handoff: boolean;
}

export const HUMAN_HANDOFF_MESSAGE = "আমাদের team শীঘ্রই reply করবে";

/** Builds a safe https://m.me/... Messenger URL from a Facebook Page URL, handle, or numeric Page ID. */
export function buildMessengerUrl(messengerPage: string | undefined | null): string {
  const raw = (messengerPage ?? "").trim();
  if (!raw) return "https://m.me/meatbondfoods";
  if (/^(javascript|data|vbscript):/i.test(raw) || /^http:\/\//i.test(raw)) {
    return "https://m.me/meatbondfoods";
  }

  if (/^https:\/\/m\.me\//i.test(raw)) return raw;

  if (/^https:\/\//i.test(raw)) {
    try {
      const u = new URL(raw);
      if (/(^|\.)facebook\.com$/i.test(u.hostname) || /(^|\.)fb\.com$/i.test(u.hostname)) {
        const parts = u.pathname.split("/").filter(Boolean);
        const slug = parts[0];
        if (slug && slug !== "profile.php") return `https://m.me/${slug}`;
        const id = u.searchParams.get("id");
        if (id && /^\d+$/.test(id)) return `https://m.me/${id}`;
      }
      return raw;
    } catch {
      return "https://m.me/meatbondfoods";
    }
  }

  const cleanHandle = raw.replace(/^@+/, "").replace(/^\/+|\/+$/g, "");
  return cleanHandle ? `https://m.me/${encodeURIComponent(cleanHandle)}` : "https://m.me/meatbondfoods";
}

/** Builds a safe Facebook Page URL for display/linking alongside Messenger. */
export function buildFacebookPageUrl(messengerPage: string | undefined | null, fallbackFacebook?: string): string {
  const raw = (messengerPage ?? "").trim();
  if (/^https:\/\/(www\.)?(facebook|fb)\.com\//i.test(raw)) return raw;
  if (fallbackFacebook && /^https:\/\//i.test(fallbackFacebook)) return fallbackFacebook;
  const cleanHandle = raw.replace(/^@+/, "").replace(/^\/+|\/+$/g, "");
  if (cleanHandle && !cleanHandle.includes("://")) {
    return `https://www.facebook.com/${encodeURIComponent(cleanHandle)}`;
  }
  return "https://www.facebook.com/meatbondfoods";
}

/** Builds a WhatsApp wa.me link from a local BD or international phone number. */
export function buildWhatsAppUrl(phone: string | undefined | null): string | null {
  const digits = (phone ?? "").replace(/[^\d]/g, "");
  if (!digits) return null;
  const normalized = digits.startsWith("0") ? `88${digits}` : digits;
  return `https://wa.me/${normalized}`;
}

function formatPublishedProductLine(p: Product): string {
  const availableOptions = p.options.filter((o) => o.isAvailable !== false);
  const optionsToShow = availableOptions.length > 0 ? availableOptions : p.options;
  if (optionsToShow.length === 0) {
    return `• ${p.name}`;
  }
  const prices = optionsToShow.map((o) => {
    const offer = `৳${o.price.toLocaleString("en-BD")}`;
    const regular = o.compareAtPrice && o.compareAtPrice > o.price ? ` (regular ৳${o.compareAtPrice.toLocaleString("en-BD")})` : "";
    const stockTag = p.availability === "out_of_stock" || o.isAvailable === false ? " [Stock out]" : "";
    return `${o.label}: ${offer}${regular}${stockTag}`;
  });
  return `• ${p.name} — ${prices.join(", ")}`;
}

const DELIVERY_KEYWORDS = [
  "ডেলিভারি", "চার্জ", "এরিয়া", "এরিয়া", "চট্টগ্রাম", "পাঠান", "কখন",
  "delivery", "deliver", "shipping", "courier", "charge", "fee", "areas", "chattogram", "chattagram",
];

const ORDER_KEYWORDS = [
  "অর্ডার", "অডার", "কিনব", "কিনবো", "কিনতে", "কীভাবে", "কিভাবে", "পেমেন্ট", "বিকাশ", "নগদ", "ক্যাশ",
  "order", "buy", "purchase", "checkout", "cart", "how to", "payment", "bkash", "nagad", "cod", "track",
];

const PRICE_KEYWORDS = [
  "দাম", "কত", "কতো", "টাকা", "মূল্য", "অফার", "রেট", "প্রাইস",
  "price", "prices", "rate", "cost", "offer", "discount", "how much", "menu", "list", "catalog", "products",
];

const CONTACT_KEYWORDS = [
  "যোগাযোগ", "নম্বর", "নাম্বার", "ফোন", "হোয়াটসঅ্যাপ", "হোয়াটসঅ্যাপ", "মেসেঞ্জার", "ফেসবুক", "ইমেইল", "ঠিকানা",
  "contact", "phone", "number", "whatsapp", "email", "mail", "messenger", "facebook", "address", "location",
];

const GREETING_KEYWORDS = [
  "hi", "hello", "hey", "hlw", "salam", "assalam", "assalamu", "walaikum",
  "good morning", "good afternoon", "good evening",
  "সালাম", "আসসালামু", "হ্যালো", "হাই", "নমস্কার", "কেমন আছেন",
];

function hasAnyKeyword(q: string, keywords: string[]): boolean {
  return keywords.some((kw) => {
    if (/^[a-z\s]+$/.test(kw)) {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return new RegExp(`(^|\\b|\\s)${escaped}(\\b|\\s|$|[?!.,])`, "i").test(q);
    }
    return q.includes(kw);
  });
}

function findMatchingProducts(q: string, published: Product[]): Product[] {
  const words = q
    .split(/[\s,?!./-]+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 3);
  if (words.length === 0) return [];
  return published.filter((p) => {
    const hay = `${p.name} ${p.slug} ${p.tags.join(" ")}`.toLowerCase();
    return words.some((w) => hay.includes(w));
  });
}

/**
 * Generates an instant FAQ assistant response grounded strictly in approved FAQ copy,
 * published storefront prices, and configured delivery/contact settings.
 * Never invents prices, offers, or delivery promises.
 */
export function answerCustomerQuestion(rawQuery: string, ctx: ChatAssistantContext): ChatAssistantReply {
  const q = rawQuery.trim().toLowerCase();
  const published = ctx.products.filter((p) => p.isPublished !== false);

  if (!q || hasAnyKeyword(q, GREETING_KEYWORDS)) {
    const hasOnlyGreetingOrEmpty =
      !q ||
      (!hasAnyKeyword(q, DELIVERY_KEYWORDS) &&
        !hasAnyKeyword(q, ORDER_KEYWORDS) &&
        !hasAnyKeyword(q, PRICE_KEYWORDS) &&
        !hasAnyKeyword(q, CONTACT_KEYWORDS));
    if (hasOnlyGreetingOrEmpty) {
      return {
        intent: "greeting",
        handoff: false,
        text:
          "আসসালামু আলাইকুম! MeatBond Foods-এ স্বাগতম।\n" +
          "আমি আপনাকে published product-এর দাম (offer price), কীভাবে order করবেন এবং delivery তথ্য দিয়ে সাহায্য করতে পারি। নিচের যেকোনো topic বেছে নিন বা প্রশ্ন লিখুন।",
      };
    }
  }

  // Check delivery before generic "কত" price keyword so "ডেলিভারি চার্জ কত?" gets the delivery answer.
  if (hasAnyKeyword(q, DELIVERY_KEYWORDS)) {
    const rule = deliveryNote(ctx.commerce);
    const areasPreview =
      ctx.commerce.active && ctx.commerce.areas.length > 0
        ? `\nAvailable areas (${ctx.commerce.areas.length}): ${ctx.commerce.areas
            .slice(0, 6)
            .map((a) => a.name)
            .join(", ")}${ctx.commerce.areas.length > 6 ? " ও আরও অনেক এলাকা" : ""}।`
        : "";
    return {
      intent: "delivery",
      handoff: false,
      text:
        `Delivery তথ্য:\n${rule}\n` +
        "Timing: দুপুর ১২:০০ টার আগে confirm হওয়া order-গুলো চট্টগ্রামের ভেতরে same-day chilled dispatch-এ পাঠানো হয়; দুপুর বা সন্ধ্যার order পরদিন সকালের dispatch-এ যায়।" +
        areasPreview,
    };
  }

  if (hasAnyKeyword(q, ORDER_KEYWORDS)) {
    return {
      intent: "how_to_order",
      handoff: false,
      text:
        "কীভাবে order করবেন:\n" +
        "১. Shop (/shop) পেজ থেকে পছন্দের product ও pack size বেছে 'Add to cart' করুন।\n" +
        "২. Cart থেকে 'Proceed to checkout' (/checkout) পেজে যান।\n" +
        "৩. আপনার নাম, মোবাইল নম্বর, delivery area ও ঠিকানা দিন এবং payment method (Cash on delivery, bKash, Nagad অথবা Card) select করে order confirm করুন।\n" +
        "৪. Order confirm হওয়ার পর /track পেজ থেকে order reference ও মোবাইল নম্বর দিয়ে live status দেখতে পারবেন।",
    };
  }

  const matchedProducts = findMatchingProducts(q, published);
  if (hasAnyKeyword(q, PRICE_KEYWORDS) || matchedProducts.length > 0) {
    if (published.length === 0) {
      return {
        intent: "price_list",
        handoff: false,
        text: "এই মুহূর্তে website-এ কোনো published product price তালিকাভুক্ত নেই। অনুগ্রহ করে /shop দেখুন অথবা আমাদের team-এর সাথে যোগাযোগ করুন।",
      };
    }
    const list = matchedProducts.length > 0 ? matchedProducts : published.slice(0, 8);
    const lines = list.map(formatPublishedProductLine).join("\n");
    const extra =
      matchedProducts.length === 0 && published.length > 8
        ? `\n\nআরও ${published.length - 8}টি product দেখতে /shop পেজ ভিজিট করুন।`
        : "\n\nসব product-এর বিস্তারিত দেখতে /shop পেজ ভিজিট করুন।";
    return {
      intent: "price_list",
      handoff: false,
      text: `বর্তমান published website price তালিকা:\n${lines}${extra}`,
    };
  }

  if (hasAnyKeyword(q, CONTACT_KEYWORDS)) {
    const parts = [
      ctx.site.phone && `Phone: ${ctx.site.phone}`,
      ctx.site.whatsapp && `WhatsApp: ${ctx.site.whatsapp}`,
      ctx.site.email && `Email: ${ctx.site.email}`,
      ctx.site.address && `Address: ${ctx.site.address}`,
    ].filter(Boolean);
    return {
      intent: "contact",
      handoff: false,
      text: parts.length > 0 ? `যোগাযোগের তথ্য:\n${parts.join("\n")}` : HUMAN_HANDOFF_MESSAGE,
    };
  }

  return {
    intent: "handoff",
    handoff: true,
    text: `${HUMAN_HANDOFF_MESSAGE}। সরাসরি কথা বলতে নিচের Messenger বা WhatsApp বাটন ব্যবহার করুন।`,
  };
}
