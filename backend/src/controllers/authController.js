import {
  TOKEN_TTL_SECONDS,
  authenticateAdmin,
  buildAuthCookie,
} from "../services/authService.js";

export function createAuthController(cfg) {
  return {
    login(req, res) {
      const { username, password } = req.body ?? {};
      if (!username || !password) {
        return res.status(400).json({ ok: false, error: "Credentials required." });
      }

      const token = authenticateAdmin(cfg, username, password);
      if (!token) {
        return res.status(401).json({ ok: false, error: "Invalid credentials." });
      }

      res.setHeader("Set-Cookie", buildAuthCookie(cfg, token, TOKEN_TTL_SECONDS));
      return res.status(200).json({ ok: true });
    },

    logout(_req, res) {
      res.setHeader("Set-Cookie", buildAuthCookie(cfg, "", 0));
      return res.status(200).json({ ok: true });
    },

    me(req, res) {
      if (!req.user) {
        return res.status(401).json({ ok: false });
      }
      return res.status(200).json({
        ok: true,
        user: { username: req.user.sub ?? "admin" },
      });
    },
  };
}

