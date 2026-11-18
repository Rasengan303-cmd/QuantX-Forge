import { createUploadService } from "../services/uploadService.js";

export function createUploadController(cfg, r2) {
  const uploadService = createUploadService(cfg, r2);

  return {
    async uploadFile(req, res) {
      const files = req.files ?? {};
      const kind = req.body?.kind === "ea" ? "ea" : "image";
      const file = (files[kind === "ea" ? "ea_file" : "image"] ?? [])[0];

      const check = uploadService.validateFile(file, kind);
      if (!check.valid) {
        await uploadService.cleanupTempFile(file);
        return res.status(400).json({ ok: false, error: check.error });
      }

      try {
        const result = await uploadService.storeFile(file, kind);
        return res.status(200).json({ ok: true, ...result });
      } catch {
        return res.status(500).json({ ok: false, error: "Upload failed." });
      }
    },
  };
}

