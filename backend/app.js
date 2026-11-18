import express from "express";
import helmet from "helmet";
import compression from "compression";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { pinoHttp } from "pino-http";
import { getAllowedOrigins } from "./src/config/env.js";
import { requestIdMiddleware } from "./src/middleware/requestIdMiddleware.js";
import { originMiddleware } from "./src/middleware/originMiddleware.js";
import { errorMiddleware } from "./src/middleware/errorMiddleware.js";
import { createAuthRouter } from "./src/routes/auth.js";
import { createProductsRouter } from "./src/routes/products.js";
import { createUploadRouter } from "./src/routes/upload.js";
import { createLeadRouter } from "./src/routes/lead.js";
import { createCdnRouter } from "./src/routes/cdn.js";

export function createApp({ config, db, r2, logger }) {
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", config.TRUST_PROXY);

  if (logger) app.use(pinoHttp({ logger }));
  app.use(requestIdMiddleware());
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
  );
  app.use(compression());

  const origins = getAllowedOrigins(config);
  app.use(
    cors({
      origin: origins.length ? origins : true,
      credentials: true,
      methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type"],
    }),
  );
  app.use(originMiddleware(origins));
  app.use(express.json({ limit: "256kb" }));

  const loginLimiter = rateLimit({
    windowMs: 60_000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: { ok: false, error: "Too many attempts. Try again later." },
  });
  const leadLimiter = rateLimit({
    windowMs: 60_000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { ok: false, error: "Too many requests. Try again later." },
  });

  // Health & readiness probes
  app.get("/healthz", (_req, res) => res.json({ ok: true }));
  app.get("/readyz", async (_req, res) => {
    try {
      await db.prepare("SELECT 1").first();
      res.json({ ok: true });
    } catch {
      res.status(503).json({ ok: false });
    }
  });

  // Rate limits
  app.use("/api/auth/login", loginLimiter);
  app.use("/api/lead", leadLimiter);

  // API & CDN routes
  app.use("/api/auth", createAuthRouter(config));
  app.use("/api/products", createProductsRouter(config, { db }));
  app.use("/api/upload", createUploadRouter(config, { r2 }));
  app.use("/api/lead", createLeadRouter(config));
  app.use("/cdn", createCdnRouter({ r2 }));

  // 404 + global error handler (must be last)
  app.use((_req, res) => res.status(404).json({ ok: false, error: "Not found." }));
  app.use(errorMiddleware(logger));

  return app;
}

