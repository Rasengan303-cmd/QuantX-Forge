import type { Platform, ProductSummary } from "../types/product";

export function parseJson<T>(value: string | null | undefined, fallback: T): T {
  try {
    if (!value) return fallback;
    const parsed = JSON.parse(value) as T | null;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function parseProductImages(product: Pick<ProductSummary, "images_json" | "image_url">): string[] {
  const fallback = product.image_url ? [product.image_url] : [];
  const parsed = parseJson<unknown>(product.images_json, fallback);
  if (Array.isArray(parsed)) {
    const valid = parsed.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
    if (valid.length > 0) return valid;
  }
  return fallback;
}

export function formatPlatform(platform: Platform | string | undefined): string {
  if (platform === "BOTH") return "MT4 + MT5";
  return platform || "MT5";
}

export function formatPricing(product: Pick<ProductSummary, "is_free" | "pricing_json">): string {
  if (product.is_free) return "Free";
  const pricing = parseJson<Record<string, string | number>>(product.pricing_json, {});
  const plans = Object.entries(pricing).map(
    ([key, value]) => `${key.charAt(0).toUpperCase() + key.slice(1)}: ${value} USD`,
  );
  return plans.length ? plans.join(" · ") : "Contact us";
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function escapeHtml(value: unknown): string {
  const map: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  };
  return String(value ?? "").replace(/[&<>"']/g, (ch) => map[ch] ?? ch);
}

