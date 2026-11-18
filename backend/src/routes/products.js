import { Router } from "express";
import { createProductController } from "../controllers/productController.js";
import { optionalAuth, requireAuth } from "../middleware/authMiddleware.js";

export function createProductsRouter(cfg, { db }) {
  const router = Router();
  const controller = createProductController(db);

  router.get("/", optionalAuth(cfg.JWT_SECRET), controller.listProducts);
  router.post("/", requireAuth(cfg.JWT_SECRET), controller.createProduct);
  router.all("/", controller.methodNotAllowed);

  router.get("/:slug", optionalAuth(cfg.JWT_SECRET), controller.getProductBySlug);
  router.put("/:slug", requireAuth(cfg.JWT_SECRET), controller.updateProduct);
  router.delete("/:slug", requireAuth(cfg.JWT_SECRET), controller.deleteProduct);
  router.all("/:slug", controller.methodNotAllowed);

  return router;
}

