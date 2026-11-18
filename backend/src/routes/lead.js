import { Router } from "express";
import { createLeadController } from "../controllers/leadController.js";

export function createLeadRouter(cfg) {
  const router = Router();
  const controller = createLeadController(cfg);

  router.post("/", controller.submitLead);

  return router;
}

