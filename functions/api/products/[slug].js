import { requireAuth } from "../_auth.js";

const CATEGORY_OPTIONS = ["Expert advisor", "Indicator", "Grid", "Martingale", "SMC", "Breakout", "Trend", "Moving average", "Range", "Mean reversion", "Retracement", "Price action", "Scalping", "Swing", "Hedging", "Fibonacci", "Liquidity sweep"];
const normalizeCategories = (value) => Array.isArray(value) ? [...new Set(value.map((item) => String(item).trim()).filter((item) => CATEGORY_OPTIONS.includes(item)))] : [];

export async function onRequestGet({ request, params, env }) {
  try { const isAdmin = await requireAuth(request, env); const query = isAdmin ? "SELECT * FROM products WHERE slug = ?" : "SELECT * FROM products WHERE slug = ? AND status = 'active'"; const product = await env.DB.prepare(query).bind(params.slug).first(); if (!product) return Response.json({ ok: false, error: "Product not found." }, { status: 404 }); return Response.json({ ok: true, product }); } catch { return Response.json({ ok: false, error: "Failed to fetch product." }, { status: 500 }); }
}

export async function onRequestPut({ request, params, env }) {
  try {
    const auth = await requireAuth(request, env); if (!auth) return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });
    const { name, image_url, summary, blog_html, platform, version, images, ea_file_url, pricing, is_free, categories, status } = await request.json();
    const normalizedStatus = status === "draft" ? "draft" : "active";
    const normalizedPlatform = ["MT4", "MT5", "BOTH"].includes(platform) ? platform : "MT5";
    const imageList = Array.isArray(images) ? images.filter((item) => typeof item === "string" && item.trim()) : [image_url];
    const pricingData = pricing && typeof pricing === "object" ? pricing : {};
    const categoryList = normalizeCategories(categories);
    if (!name || !imageList.length || !summary || !blog_html || !version) return Response.json({ ok: false, error: "All fields are required." }, { status: 400 });
    if (!categoryList.length) return Response.json({ ok: false, error: "Select at least one category." }, { status: 400 });
    const result = await env.DB.prepare("UPDATE products SET name = ?, image_url = ?, summary = ?, blog_html = ?, platform = ?, version = ?, images_json = ?, ea_file_url = ?, pricing_json = ?, is_free = ?, categories_json = ?, status = ?, updated_at = datetime('now') WHERE slug = ?").bind(String(name).trim(), imageList[0], String(summary).trim(), String(blog_html), normalizedPlatform, String(version).trim(), JSON.stringify(imageList), ea_file_url || null, JSON.stringify(pricingData), is_free ? 1 : 0, JSON.stringify(categoryList), normalizedStatus, params.slug).run();
    if (result.meta.changes === 0) return Response.json({ ok: false, error: "Product not found." }, { status: 404 });
    return Response.json({ ok: true });
  } catch { return Response.json({ ok: false, error: "Failed to update product." }, { status: 500 }); }
}

export async function onRequestDelete({ request, params, env }) {
  try { const auth = await requireAuth(request, env); if (!auth) return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 }); const result = await env.DB.prepare("DELETE FROM products WHERE slug = ?").bind(params.slug).run(); if (result.meta.changes === 0) return Response.json({ ok: false, error: "Product not found." }, { status: 404 }); return Response.json({ ok: true }); } catch { return Response.json({ ok: false, error: "Failed to delete product." }, { status: 500 }); }
}
