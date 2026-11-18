import { Router } from "express";
import multer from "multer";
import { mkdir } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import { createUploadController } from "../controllers/uploadController.js";
import { requireAuth } from "../middleware/authMiddleware.js";

export function createUploadRouter(cfg, { r2 }) {
  const storage = multer.diskStorage({
    destination: async (_req, _file, cb) => {
      try {
        await mkdir(cfg.TMP_DIR, { recursive: true });
        cb(null, cfg.TMP_DIR);
      } catch (err) {
        cb(err, cfg.TMP_DIR);
      }
    },
    filename: (_req, file, cb) => {
      const safe = file.originalname.replace(/[^a-zA-Z0-9.\-_]/g, "_");
      cb(null, `${Date.now()}-${randomBytes(4).toString("hex")}-${safe}`);
    },
  });

  // Hard ceiling slightly above MAX_EA_BYTES so our validator returns the exact error message.
  const upload = multer({
    storage,
    limits: { fileSize: cfg.MAX_EA_BYTES + 1024 },
  });

  const router = Router();
  const controller = createUploadController(cfg, r2);

  router.post(
    "/",
    requireAuth(cfg.JWT_SECRET),
    upload.fields([
      { name: "image", maxCount: 1 },
      { name: "ea_file", maxCount: 1 },
    ]),
    controller.uploadFile,
  );

  return router;
}

