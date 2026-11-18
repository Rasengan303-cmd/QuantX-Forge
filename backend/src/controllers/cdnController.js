import { createCdnService } from "../services/cdnService.js";

export function createCdnController(r2) {
  const cdnService = createCdnService(r2);

  return {
    async serveAsset(req, res) {
      const raw = req.params.key;
      const key = Array.isArray(raw) ? raw.join("/") : (raw ?? "");
      if (!key) {
        return res.status(404).type("text/plain").send("Not found");
      }

      let obj;
      try {
        obj = await cdnService.getAsset(key);
      } catch {
        return res.status(500).type("text/plain").send("Not found");
      }

      if (!obj) {
        return res.status(404).type("text/plain").send("Not found");
      }

      res.setHeader("Content-Type", obj.contentType || "application/octet-stream");
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      if (obj.etag) res.setHeader("ETag", obj.etag);
      if (typeof obj.size === "number") res.setHeader("Content-Length", obj.size);

      if (Buffer.isBuffer(obj.body)) {
        return res.status(200).end(obj.body);
      }
      obj.body.pipe(res);
    },
  };
}

