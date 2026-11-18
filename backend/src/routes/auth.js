import { Router } from "express";
import { createAuthController } from "../controllers/authController.js";
import { optionalAuth } from "../middleware/authMiddleware.js";

export function createAuthRouter(cfg) {
  const router = Router();
  const controller = createAuthController(cfg);

  router.post("/login", controller.login);
  router.post("/logout", controller.logout);
  router.get("/me", optionalAuth(cfg.JWT_SECRET), controller.me);

  return router;
}

