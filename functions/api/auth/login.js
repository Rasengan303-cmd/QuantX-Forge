import { hashPassword, createJWT } from "../_auth.js";

export async function onRequestPost({ request, env }) {
  try {
    const { username, password } = await request.json();
    if (!username || !password) {
      return Response.json({ ok: false, error: "Credentials required." }, { status: 400 });
    }

    const passwordHash = await hashPassword(password);
    if (username !== env.ADMIN_USERNAME || passwordHash !== env.ADMIN_PASSWORD_HASH) {
      return Response.json({ ok: false, error: "Invalid credentials." }, { status: 401 });
    }

    const token = await createJWT({
      sub: "admin",
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 86400
    }, env.JWT_SECRET);

    return new Response(JSON.stringify({ ok: true }), {
      headers: {
        "Content-Type": "application/json",
        "Set-Cookie": `qxf_token=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=86400`
      }
    });
  } catch {
    return Response.json({ ok: false, error: "Server error." }, { status: 500 });
  }
}
