import { requireAuth } from "../_auth.js";

const CATEGORY_OPTIONS = ["Expert advisor", "Indicator", "Grid", "Martingale", "SMC", "Breakout", "Trend", "Moving average", "Range", "Mean reversion", "Retracement", "Price action", "Scalping", "Swing", "Hedging", "Fibonacci", "Liquidity sweep"];

function normalizeCategories(value) { return Array.isArray(value) ? [...new Set(value.map((item) => String(item).trim()).filter((item) => CATEGORY_OPTIONS.includes(item)))] : []; }
function getMinimumPrice(product) { if (Number(product.is_free) === 1) return 0; try { const pricing = JSON.parse(product.pricing_json || "{}"); const values = Object.values(pricing).map(Number).filter((value) => Number.isFinite(value) && value >= 0); return values.length ? Math.min(...values) : null; } catch { return null; } }
function matchesPrice(product, filter) { if (!filter) return true; const price = getMinimumPrice(product); if (filter === "free") return Number(product.is_free) === 1; if (price === null || Number(product.is_free) === 1) return false; if (filter === "lt100") return price < 100; if (filter === "lt200") return price < 200; if (filter === "lt500") return price < 500; if (filter === "lt1000") return price < 1000; if (filter === "gt1000") return price > 1000; return true; }
function readCategories(product) { try { return normalizeCategories(JSON.parse(product.categories_json || "[]")); } catch { return []; } }

export async function onRequestGet({ request, env }) {
  try {
    const url = new URL(request.url);
    const showAll = url.searchParams.get("all") === "true";
    const columns = "id, name, slug, image_url, summary, platform, version, images_json, ea_file_url, pricing_json, is_free, categories_json, status, created_at, updated_at";
    if (showAll) { const auth = await requireAuth(request, env); if (!auth) return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 }); const { results } = await env.DB.prepare(`SELECT ${columns} FROM products ORDER BY created_at DESC`).all(); return Response.json({ ok: true, products: results }); }

    const requestedPage = Number.parseInt(url.searchParams.get("page") || "1", 10);
    const requestedLimit = Number.parseInt(url.searchParams.get("limit") || "40", 10);
    const page = Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;
    const limit = Number.isFinite(requestedLimit) && requestedLimit > 0 ? Math.min(requestedLimit, 40) : 40;
    const search = (url.searchParams.get("q") || "").trim().toLowerCase();
    const priceFilter = url.searchParams.get("price") || "";
    const selectedCategories = normalizeCategories((url.searchParams.get("categories") || "").split(","));
    const { results: allProducts } = await env.DB.prepare(`SELECT ${columns} FROM products WHERE status = 'active' ORDER BY created_at DESC`).all();
    const filtered = allProducts.filter((product) => (!search || String(product.name).toLowerCase().includes(search)) && (!selectedCategories.length || selectedCategories.some((category) => readCategories(product).includes(category))) && matchesPrice(product, priceFilter));
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const offset = (safePage - 1) * limit;
    return Response.json({ ok: true, products: filtered.slice(offset, offset + limit), pagination: { page: safePage, limit, total, totalPages } });
  } catch { return Response.json({ ok: false, error: "Failed to fetch products." }, { status: 500 }); }
}

export async function onRequestPost({ request, env }) {
  try {
    const auth = await requireAuth(request, env); if (!auth) return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });
    const { name, slug, image_url, summary, blog_html, platform, version, images, ea_file_url, pricing, is_free, categories, status } = await request.json();
    const normalizedSlug = String(slug || "").trim().toLowerCase();
    const normalizedStatus = status === "draft" ? "draft" : "active";
    const normalizedPlatform = ["MT4", "MT5", "BOTH"].includes(platform) ? platform : "MT5";
    const imageList = Array.isArray(images) ? images.filter((item) => typeof item === "string" && item.trim()) : [image_url];
    const pricingData = pricing && typeof pricing === "object" ? pricing : {};
    const categoryList = normalizeCategories(categories);
    if (!name || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalizedSlug) || !imageList.length || !summary || !blog_html || !version) return Response.json({ ok: false, error: "All fields are required." }, { status: 400 });
    if (!categoryList.length) return Response.json({ ok: false, error: "Select at least one category." }, { status: 400 });
    const result = await env.DB.prepare("INSERT INTO products (name, slug, image_url, summary, blog_html, platform, version, images_json, ea_file_url, pricing_json, is_free, categories_json, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(String(name).trim(), normalizedSlug, imageList[0], String(summary).trim(), String(blog_html), normalizedPlatform, String(version).trim(), JSON.stringify(imageList), ea_file_url || null, JSON.stringify(pricingData), is_free ? 1 : 0, JSON.stringify(categoryList), normalizedStatus).run();
    return Response.json({ ok: true, product: { id: result.meta.last_row_id, name: String(name).trim(), slug: normalizedSlug, categories_json: JSON.stringify(categoryList) } }, { status: 201 });
  } catch (err) { if (err.message?.includes("UNIQUE")) return Response.json({ ok: false, error: "A product with this slug already exists." }, { status: 409 }); return Response.json({ ok: false, error: "Failed to create product." }, { status: 500 }); }
}
