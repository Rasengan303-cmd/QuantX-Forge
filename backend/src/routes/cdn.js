import { Router } from "express";
import { createCdnController } from "../controllers/cdnController.js";

export function createCdnRouter({ r2 }) {
  const router = Router();
  const controller = createCdnController(r2);

  // Express 5 wildcard: matches the rest of the path after /cdn.
  router.get("/{*key}", controller.serveAsset);

  return router;
}

