import { getCookie, verifyJwt } from "../services/authService.js";

/** Reject requests without a valid qxf_token cookie. */
export function requireAuth(secret) {
  return (req, res, next) => {
    const token = getCookie(req.headers.cookie, "qxf_token");
    const payload = token ? verifyJwt(token, secret) : null;
    if (!payload) {
      res.status(401).json({ ok: false, error: "Unauthorized." });
      return;
    }
    req.user = payload;
    next();
  };
}

/** Attach req.user when a valid cookie is present, otherwise continue as guest. */
export function optionalAuth(secret) {
  return (req, _res, next) => {
    const token = getCookie(req.headers.cookie, "qxf_token");
    req.user = token ? verifyJwt(token, secret) : null;
    next();
  };
}

