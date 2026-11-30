export const taka = (n: number) => `৳${n.toLocaleString("en-BD")}`;

export const lowestPrice = (options: { price: number }[]) => Math.min(...options.map((o) => o.price));

/**
 * Human-friendly category display formatting.
 * Eliminates internal database slugs like "raw_meat" from user-facing screens.
 */
export function formatCategoryName(nameOrSlug?: string | null): string {
  if (!nameOrSlug) return "";
  const s = nameOrSlug.trim();
  const lower = s.toLowerCase();
  if (lower === "raw_meat" || lower === "raw-meat") return "Fresh Poultry & Chicken";
  if (lower === "processed_meat" || lower === "processed") return "Processed Products";
  if (lower === "whole-chicken" || lower === "cat-whole") return "Whole Chicken";
  if (lower === "chicken-cuts" || lower === "cat-cuts") return "Chicken Cuts";
  if (lower === "other-meat" || lower === "other") return "Other Meats";
  return s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
