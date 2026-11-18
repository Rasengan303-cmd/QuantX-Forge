import type {
  AuthUserResponse,
  Product,
  ProductListResponse,
  ProductResponse,
} from "../types/product";

/** Public API base URL for browser calls (empty = same-origin / reverse-proxied). */
export function getPublicApiBase(): string {
  return (import.meta.env.PUBLIC_API_URL || "").replace(/\/$/, "");
}

/** Internal API base URL used by Astro SSR on the server. */
export function getServerApiBase(): string {
  const nodeEnv = (
    globalThis as { process?: { env?: Record<string, string | undefined> } }
  ).process?.env;
  const internal = nodeEnv?.API_INTERNAL_URL || import.meta.env.API_INTERNAL_URL;
  return (internal || getPublicApiBase() || "http://127.0.0.1:8787").replace(/\/$/, "");
}

/** Resolve a `/cdn/...` URL against the public API base when configured. */
export function assetUrl(stored: string | null | undefined, base = getPublicApiBase()): string {
  if (!stored) return "";
  if (/^https?:\/\//i.test(stored)) return stored;
  if (stored.startsWith("/cdn/") && base) {
    return `${base}${stored}`;
  }
  return stored;
}

/** Build a browser-side API endpoint URL. */
export function apiUrl(path: string): string {
  const base = getPublicApiBase();
  return base ? `${base}${path}` : path;
}

/** Server-side fetch: public paginated product list. Returns null if backend is unreachable. */
export async function fetchPublicProductsServer(
  page = 1,
  limit = 40,
): Promise<ProductListResponse | null> {
  try {
    const res = await fetch(
      `${getServerApiBase()}/api/products?page=${page}&limit=${limit}`,
      { signal: AbortSignal.timeout(5000) },
    );
    if (!res.ok) return null;
    return (await res.json()) as ProductListResponse;
  } catch {
    return null;
  }
}

/** Server-side fetch: single product by slug (optionally forwarding admin session cookie). */
export async function fetchProductBySlugServer(
  slug: string,
  cookieHeader?: string | null,
): Promise<{ product: Product | null; status: number }> {
  try {
    const headers: Record<string, string> = {};
    if (cookieHeader) headers.Cookie = cookieHeader;

    const res = await fetch(
      `${getServerApiBase()}/api/products/${encodeURIComponent(slug)}`,
      { headers, signal: AbortSignal.timeout(5000) },
    );
    if (!res.ok) return { product: null, status: res.status };
    const data = (await res.json()) as ProductResponse;
    return { product: data.product ?? null, status: 200 };
  } catch {
    return { product: null, status: 503 };
  }
}

/** Server-side check: verify admin session cookie against the backend. */
export async function verifyAdminSessionServer(
  cookieHeader: string | null,
): Promise<AuthUserResponse["user"] | null> {
  if (!cookieHeader) return null;
  try {
    const res = await fetch(`${getServerApiBase()}/api/auth/me`, {
      headers: { Cookie: cookieHeader },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as AuthUserResponse;
    return data.user ?? null;
  } catch {
    return null;
  }
}

