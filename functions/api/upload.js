import { requireAuth } from "./_auth.js";

export async function onRequestPost({ request, env }) {
  try {
    const auth = await requireAuth(request, env);
    if (!auth) return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });

    const formData = await request.formData();
    const kind = formData.get("kind") === "ea" ? "ea" : "image";
    const file = formData.get(kind === "ea" ? "ea_file" : "image");
    if (!file || !(file instanceof File)) {
      return Response.json({ ok: false, error: "No file provided." }, { status: 400 });
    }

    const allowed = ["image/jpeg", "image/png", "image/webp", "image/svg+xml"];
    const isZip = file.name.toLowerCase().endsWith(".zip");
    if ((kind === "image" && !allowed.includes(file.type)) || (kind === "ea" && !isZip)) {
      if (kind === "ea") return Response.json({ ok: false, error: "Only ZIP files are allowed for EA files." }, { status: 400 });
      return Response.json({ ok: false, error: "Invalid file type. Use JPEG, PNG, WebP, or SVG." }, { status: 400 });
    }
    if (file.size > (kind === "ea" ? 100 : 5) * 1024 * 1024) {
      return Response.json({ ok: false, error: `File too large. Maximum ${kind === "ea" ? "100MB" : "5MB"}.` }, { status: 400 });
    }

    const ext = kind === "ea" ? "zip" : (file.name.split(".").pop() || "png").toLowerCase();
    const filename = `products/${kind === "ea" ? "files" : "images"}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    await env.BUCKET.put(filename, file.stream(), {
      httpMetadata: { contentType: file.type }
    });

    const url = `/cdn/${filename}`;
    return Response.json({ ok: true, url, kind });
  } catch {
    return Response.json({ ok: false, error: "Upload failed." }, { status: 500 });
  }
}
