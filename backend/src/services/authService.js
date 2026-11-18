import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const TOKEN_TTL_SECONDS = 86_400;

function b64url(input) {
  const buf = typeof input === "string" ? Buffer.from(input, "utf8") : input;
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function b64urlDecode(str) {
  let s = str.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  return Buffer.from(s, "base64");
}

export function sha256Hex(input) {
  return createHash("sha256").update(input, "utf8").digest("hex");
}

export function verifyPasswordHash(password, expectedHash) {
  const actual = Buffer.from(sha256Hex(password), "utf8");
  const expected = Buffer.from(expectedHash, "utf8");
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

export function signJwt(payload, secret) {
  const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = b64url(JSON.stringify(payload));
  const data = `${header}.${body}`;
  const sig = createHmac("sha256", secret).update(data).digest();
  return `${data}.${b64url(sig)}`;
}

export function verifyJwt(token, secret) {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [headerB64, bodyB64, sigB64] = parts;

  let header;
  try {
    header = JSON.parse(b64urlDecode(headerB64).toString("utf8"));
  } catch {
    return null;
  }
  if (header.alg !== "HS256") return null;

  const expected = createHmac("sha256", secret).update(`${headerB64}.${bodyB64}`).digest();
  const given = b64urlDecode(sigB64);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;

  let payload;
  try {
    payload = JSON.parse(b64urlDecode(bodyB64).toString("utf8"));
  } catch {
    return null;
  }

  if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
  return payload;
}

export function getCookie(headerValue, name) {
  if (!headerValue) return null;
  const match = headerValue.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return match ? match[1] : null;
}

export function buildAuthCookie(cfg, token, maxAge) {
  const parts = [
    maxAge === 0 ? "qxf_token=" : `qxf_token=${token}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAge}`,
  ];
  if (cfg.NODE_ENV === "production") parts.push("Secure");
  if (cfg.COOKIE_DOMAIN) parts.push(`Domain=${cfg.COOKIE_DOMAIN}`);
  return parts.join("; ");
}

export function authenticateAdmin(cfg, username, password) {
  const valid =
    username === cfg.ADMIN_USERNAME &&
    verifyPasswordHash(password, cfg.ADMIN_PASSWORD_HASH);
  if (!valid) return null;

  const now = Math.floor(Date.now() / 1000);
  return signJwt(
    { sub: "admin", iat: now, exp: now + TOKEN_TTL_SECONDS },
    cfg.JWT_SECRET,
  );
}

