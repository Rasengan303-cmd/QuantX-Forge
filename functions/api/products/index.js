import { requireAuth } from "../_auth.js";

export async function onRequestGet({ request, env }) {
  try {
    const url = new URL(request.url);
    const showAll = url.searchParams.get("all") === "true";

    let query;
    if (showAll) {
      const auth = await requireAuth(request, env);
      if (!auth) return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });
      query = "SELECT id, name, slug, image_url, summary, platform, version, images_json, ea_file_url, pricing_json, is_free, status, created_at, updated_at FROM products ORDER BY created_at DESC";
    } else {
      const requestedPage = Number.parseInt(url.searchParams.get("page") || "1", 10);
      const requestedLimit = Number.parseInt(url.searchParams.get("limit") || "40", 10);
      const page = Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;
      const limit = Number.isFinite(requestedLimit) && requestedLimit > 0 ? Math.min(requestedLimit, 40) : 40;
      const offset = (page - 1) * limit;
      const totalRow = await env.DB.prepare("SELECT COUNT(*) AS total FROM products WHERE status = 'active'").first();
      const total = Number(totalRow?.total || 0);
      query = "SELECT id, name, slug, image_url, summary, platform, version, images_json, ea_file_url, pricing_json, is_free, status, created_at, updated_at FROM products WHERE status = 'active' ORDER BY created_at DESC LIMIT ? OFFSET ?";
      const { results } = await env.DB.prepare(query).bind(limit, offset).all();
      return Response.json({ ok: true, products: results, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
    }

    const { results } = await env.DB.prepare(query).all();
    return Response.json({ ok: true, products: results });
  } catch {
    return Response.json({ ok: false, error: "Failed to fetch products." }, { status: 500 });
  }
}

export async function onRequestPost({ request, env }) {
  try {
    const auth = await requireAuth(request, env);
    if (!auth) return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });

    const { name, slug, image_url, summary, blog_html, platform, version, images, ea_file_url, pricing, is_free, status } = await request.json();
    const normalizedSlug = String(slug || "").trim().toLowerCase();
    const normalizedStatus = status === "draft" ? "draft" : "active";
    const normalizedPlatform = ["MT4", "MT5", "BOTH"].includes(platform) ? platform : "MT5";
    const imageList = Array.isArray(images) ? images.filter((item) => typeof item === "string" && item.trim()) : [image_url];
    const pricingData = pricing && typeof pricing === "object" ? pricing : {};
    if (!name || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalizedSlug) || !imageList.length || !summary || !blog_html || !version) {
      return Response.json({ ok: false, error: "All fields are required." }, { status: 400 });
    }

    const result = await env.DB.prepare(
      "INSERT INTO products (name, slug, image_url, summary, blog_html, platform, version, images_json, ea_file_url, pricing_json, is_free, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    ).bind(String(name).trim(), normalizedSlug, imageList[0], String(summary).trim(), String(blog_html), normalizedPlatform, String(version).trim(), JSON.stringify(imageList), ea_file_url || null, JSON.stringify(pricingData), is_free ? 1 : 0, normalizedStatus).run();

    return Response.json({
      ok: true,
      product: { id: result.meta.last_row_id, name: String(name).trim(), slug: normalizedSlug, image_url: imageList[0], summary, blog_html, platform: normalizedPlatform, version, images_json: JSON.stringify(imageList), ea_file_url: ea_file_url || null, pricing_json: JSON.stringify(pricingData), is_free: is_free ? 1 : 0, status: normalizedStatus }
    }, { status: 201 });
  } catch (err) {
    if (err.message?.includes("UNIQUE")) {
      return Response.json({ ok: false, error: "A product with this slug already exists." }, { status: 409 });
    }
    return Response.json({ ok: false, error: "Failed to create product." }, { status: 500 });
  }
}
