import { createReadStream } from "node:fs";
import { rm } from "node:fs/promises";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/svg+xml"];

function getExtension(filename) {
  const parts = filename.split(".");
  return (parts.length > 1 ? parts[parts.length - 1] : "png").toLowerCase();
}

export function createUploadService(cfg, r2) {
  return {
    validateFile(file, kind) {
      if (!file) {
        return { valid: false, error: "No file provided." };
      }

      const isZip = file.originalname.toLowerCase().endsWith(".zip");
      if (kind === "ea" && !isZip) {
        return { valid: false, error: "Only ZIP files are allowed for EA files." };
      }
      if (kind === "image" && !ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
        return { valid: false, error: "Invalid file type. Use JPEG, PNG, WebP, or SVG." };
      }

      const maxBytes = kind === "ea" ? cfg.MAX_EA_BYTES : cfg.MAX_IMAGE_BYTES;
      if (file.size > maxBytes) {
        return {
          valid: false,
          error: `File too large. Maximum ${kind === "ea" ? "100MB" : "5MB"}.`,
        };
      }

      return { valid: true };
    },

    async storeFile(file, kind) {
      const ext = kind === "ea" ? "zip" : getExtension(file.originalname);
      const key = `products/${kind === "ea" ? "files" : "images"}/${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}.${ext}`;

      try {
        await r2.put(key, createReadStream(file.path), {
          contentType: file.mimetype,
          contentLength: file.size,
        });
        return { url: `/cdn/${key}`, kind };
      } finally {
        await rm(file.path, { force: true }).catch(() => {});
      }
    },

    async cleanupTempFile(file) {
      if (file?.path) {
        await rm(file.path, { force: true }).catch(() => {});
      }
    },
  };
}

