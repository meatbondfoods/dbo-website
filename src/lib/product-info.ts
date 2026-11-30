export interface ProductKnowledge {
  descriptionEn: string;
  descriptionBn: string;
  storage: string;
  prep: string;
  halalNote: string;
}

const DEFAULT_POULTRY_KNOWLEDGE: ProductKnowledge = {
  descriptionEn:
    "100% Halal hand-slaughtered chicken, processed under strict temperature-controlled sanitary conditions. Carefully eviscerated, washed, and vacuum-sealed to preserve natural tenderness, juiciness, and nutritional purity.",
  descriptionBn:
    "১০০% হালাল পদ্ধতিতে হাতে জবাইকৃত তাজা মুরগির মাংস। স্বাস্থ্যসম্মত কোল্ড-চেইন প্রক্রিয়ায় পরিষ্কার ও প্রসেসকৃত, যা মাংসের আসল স্বাদ ও পুষ্টি ধরে রাখে।",
  storage:
    "Refrigerate at 0°C to 4°C and cook within 48 hours, or freeze at -18°C or below for longer preservation.",
  prep:
    "Wash lightly under cold potable water before cooking. Suitable for traditional curries, aromatic roast, biryani, or grilling.",
  halalNote: "100% Hand-slaughtered Zabiha Halal by trained Muslim slaughterers.",
};

const KNOWLEDGE_BY_SLUG: Record<string, ProductKnowledge> = {
  "whole-broiler-chicken": {
    descriptionEn:
      "Premium dressed whole broiler chicken, cleaned with skin on. Hand-slaughtered following strict Halal Zabiha standards, eviscerated, and rapidly chilled to 0–4°C to lock in freshness without chemical soaking or water injection.",
    descriptionBn:
      "১০০% হালাল পদ্ধতিতে হাতে জবাইকৃত তাজা আস্ত ব্রয়লার মুরগি (চামড়াসহ)। সম্পূর্ণ পরিষ্কার ও স্বাস্থ্যসম্মতভাবে প্রস্তুত, পারিবারিক রোস্ট বা স্পেশাল কারির জন্য সেরা।",
    storage:
      "Keep chilled at 0°C to 4°C for immediate cooking within 2 days, or store frozen at -18°C.",
    prep:
      "Rinse with cold water. Perfect for classic Bangladeshi chicken roast, rezala, spicy bhuna, or whole tandoori oven baking.",
    halalNote: "100% Hand-slaughtered Zabiha Halal by trained Muslim slaughterers.",
  },
  "fresh-chicken-breast-fillet": {
    descriptionEn:
      "Tender, skinless and boneless chicken breast fillets trimmed from fresh prime broilers. Exceptionally lean, high in pure protein, and meticulously portioned for fitness meal prep, healthy home cooking, and gourmet continental recipes.",
    descriptionBn:
      "তাজা মুরগির চামড়াহীন ও হাড়হীন নরম ব্রেস্ট ফিলেট। সর্বোচ্চ প্রোটিনযুক্ত ও চর্বিমুক্ত, ডায়েট, গ্রিল ও যেকোনো মুখরোচক রান্নার জন্য নিখুঁত।",
    storage:
      "Refrigerate at 0°C to 4°C and consume within 48 hours, or freeze at -18°C.",
    prep:
      "Thaw in refrigerator if frozen. Ideal for pan-seared chicken steak, stir-fries, crispy nuggets, shredded chicken salads, or skewered shashlik.",
    halalNote: "100% Hand-slaughtered Zabiha Halal.",
  },
  "chicken-breast-boneless": {
    descriptionEn:
      "Premium trimmed boneless chicken breast, cut from healthy prime birds. Hand-cut and vacuum-sealed for zero drip loss and maximum tenderness.",
    descriptionBn:
      "সম্পূর্ণ হাড়হীন পরিষ্কার চিকেন ব্রেস্ট কাট। অতিরিক্ত চর্বিমুক্ত এবং স্বাস্থ্যকর রান্নার জন্য আদর্শ।",
    storage: "Store chilled at 0°C to 4°C or frozen at -18°C.",
    prep: "Great for quick sautéing, chicken strips, pastas, or homemade chicken cutlets.",
    halalNote: "100% Hand-slaughtered Zabiha Halal.",
  },
  "sonali-chicken-cut-pieces": {
    descriptionEn:
      "Deshi-taste premium Sonali chicken, professionally dressed, portioned, and skin-on curry cut. Known for its firm, lean meat texture and rich, aromatic country-style flavor reminiscent of traditional village chicken.",
    descriptionBn:
      "গ্রামের দেশি মুরগির আসল স্বাদের সোনালী চিকেন কারি কাট। শক্ত মাংস ও অতুলনীয় দেশি স্বাদের জন্য উপযুক্ত।",
    storage: "Refrigerate at 0°C to 4°C or freeze at -18°C.",
    prep: "Cook slowly on medium heat with traditional Bengali whole garam masala for rich, aromatic jhol or korma.",
    halalNote: "100% Hand-slaughtered Zabiha Halal.",
  },
  "chicken-drumsticks": {
    descriptionEn:
      "Plump, succulent fresh chicken drumsticks. Uniformly portioned from healthy birds for even cooking, crisp browning, and tender, juicy bite.",
    descriptionBn:
      "তাজা ও রসালো চিকেন ড্রামস্টিক। ফ্রাইড চিকেন, তন্দুরি বা গ্রিলের জন্য সেরা পছন্দ।",
    storage: "Keep chilled at 0°C to 4°C or freeze at -18°C.",
    prep: "Marinate with yogurt, ginger-garlic, and spices for 1 hour. Ideal for deep frying, BBQ skewers, or chicken biryani.",
    halalNote: "100% Hand-slaughtered Zabiha Halal.",
  },
  "chicken-liver": {
    descriptionEn:
      "Freshly harvested and thoroughly washed poultry liver, packed chilled. Extremely rich in dietary iron, vitamin A, and essential micronutrients.",
    descriptionBn:
      "সম্পূর্ণ পরিষ্কার ও তাজা মুরগির কলিজা। উচ্চমাত্রার আয়রন ও ভিটামিন সমৃদ্ধ, স্বাস্থ্যকর খাদ্য।",
    storage: "Highly perishable; keep below 2°C and cook within 24 hours or freeze immediately.",
    prep: "Boil briefly or sauté on high heat with fresh onions, turmeric, and green chilies for spicy liver bhuna.",
    halalNote: "100% Hand-slaughtered Zabiha Halal.",
  },
  "chicken-gizzard": {
    descriptionEn:
      "Cleaned, eviscerated, and split fresh chicken gizzards. Firm and naturally flavorful cut, popular in traditional spicy preparations.",
    descriptionBn: "পরিষ্কার ও প্রক্রিয়াজাত তাজা মুরগির গিলা।",
    storage: "Keep chilled at 0°C to 4°C or freeze at -18°C.",
    prep: "Slow cook or pressure cook with spices until tender.",
    halalNote: "100% Hand-slaughtered Zabiha Halal.",
  },
};

export function getProductKnowledge(slug: string, name?: string): ProductKnowledge {
  const normSlug = slug.toLowerCase().trim();
  if (KNOWLEDGE_BY_SLUG[normSlug]) return KNOWLEDGE_BY_SLUG[normSlug];

  // Fuzzy match on product name or slug keywords
  const combined = `${normSlug} ${(name ?? "").toLowerCase()}`;
  if (combined.includes("breast") || combined.includes("fillet")) {
    return KNOWLEDGE_BY_SLUG["fresh-chicken-breast-fillet"];
  }
  if (combined.includes("sonali")) {
    return KNOWLEDGE_BY_SLUG["sonali-chicken-cut-pieces"];
  }
  if (combined.includes("drumstick")) {
    return KNOWLEDGE_BY_SLUG["chicken-drumsticks"];
  }
  if (combined.includes("liver")) {
    return KNOWLEDGE_BY_SLUG["chicken-liver"];
  }
  if (combined.includes("gizzard")) {
    return KNOWLEDGE_BY_SLUG["chicken-gizzard"];
  }
  if (combined.includes("whole") || combined.includes("broiler")) {
    return KNOWLEDGE_BY_SLUG["whole-broiler-chicken"];
  }

  return DEFAULT_POULTRY_KNOWLEDGE;
}
