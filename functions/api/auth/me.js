import { requireAuth } from "../_auth.js";

export async function onRequestGet({ request, env }) {
  const auth = await requireAuth(request, env);
  if (!auth) return Response.json({ ok: false }, { status: 401 });
  return Response.json({ ok: true, user: { username: auth.sub } });
}
