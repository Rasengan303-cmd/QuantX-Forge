import { requireAuth } from "../_auth.js";

export async function onRequestGet({ request, params, env }) {
  try {
    const isAdmin = await requireAuth(request, env);
    const query = isAdmin
      ? "SELECT * FROM products WHERE slug = ?"
      : "SELECT * FROM products WHERE slug = ? AND status = 'active'";
    const product = await env.DB.prepare(query).bind(params.slug).first();
    if (!product) return Response.json({ ok: false, error: "Product not found." }, { status: 404 });
    return Response.json({ ok: true, product });
  } catch {
    return Response.json({ ok: false, error: "Failed to fetch product." }, { status: 500 });
  }
}

export async function onRequestPut({ request, params, env }) {
  try {
    const auth = await requireAuth(request, env);
    if (!auth) return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });

    const { name, image_url, summary, blog_html, status } = await request.json();
    const normalizedStatus = status === "draft" ? "draft" : "active";
    if (!name || !image_url || !summary || !blog_html) {
      return Response.json({ ok: false, error: "All fields are required." }, { status: 400 });
    }

    const result = await env.DB.prepare(
      "UPDATE products SET name = ?, image_url = ?, summary = ?, blog_html = ?, status = ?, updated_at = datetime('now') WHERE slug = ?"
    ).bind(String(name).trim(), String(image_url), String(summary).trim(), String(blog_html), normalizedStatus, params.slug).run();

    if (result.meta.changes === 0) {
      return Response.json({ ok: false, error: "Product not found." }, { status: 404 });
    }
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false, error: "Failed to update product." }, { status: 500 });
  }
}

export async function onRequestDelete({ request, params, env }) {
  try {
    const auth = await requireAuth(request, env);
    if (!auth) return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });

    const result = await env.DB.prepare("DELETE FROM products WHERE slug = ?").bind(params.slug).run();
    if (result.meta.changes === 0) {
      return Response.json({ ok: false, error: "Product not found." }, { status: 404 });
    }
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false, error: "Failed to delete product." }, { status: 500 });
  }
}
