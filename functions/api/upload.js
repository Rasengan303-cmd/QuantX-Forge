import { requireAuth } from "./_auth.js";

export async function onRequestPost({ request, env }) {
  try {
    const auth = await requireAuth(request, env);
    if (!auth) return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });

    const formData = await request.formData();
    const file = formData.get("image");
    if (!file || !(file instanceof File)) {
      return Response.json({ ok: false, error: "No image provided." }, { status: 400 });
    }

    const allowed = ["image/jpeg", "image/png", "image/webp", "image/svg+xml"];
    if (!allowed.includes(file.type)) {
      return Response.json({ ok: false, error: "Invalid file type. Use JPEG, PNG, WebP, or SVG." }, { status: 400 });
    }
    if (file.size > 5 * 1024 * 1024) {
      return Response.json({ ok: false, error: "File too large. Maximum 5MB." }, { status: 400 });
    }

    const ext = file.name.split(".").pop() || "png";
    const filename = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    await env.BUCKET.put(filename, file.stream(), {
      httpMetadata: { contentType: file.type }
    });

    const url = `/cdn/${filename}`;
    return Response.json({ ok: true, url });
  } catch {
    return Response.json({ ok: false, error: "Upload failed." }, { status: 500 });
  }
}
