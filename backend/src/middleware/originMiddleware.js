/**
 * CSRF defense for credential-bearing cross-origin requests.
 * Allows same-origin (no Origin header) and allowlisted origins on mutating
 * methods; GET/HEAD/OPTIONS always pass.
 */
export function originMiddleware(allowed) {
  const set = new Set(allowed.map((s) => s.replace(/\/$/, "")));
  return (req, res, next) => {
    if (req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS") {
      next();
      return;
    }
    if (set.size === 0) {
      next();
      return;
    }
    const origin = req.headers.origin;
    if (!origin || set.has(origin.replace(/\/$/, ""))) {
      next();
      return;
    }
    res.status(403).json({ ok: false, error: "Forbidden origin." });
  };
}

