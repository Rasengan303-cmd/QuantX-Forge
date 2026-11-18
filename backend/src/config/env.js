import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
    DEV_LOCAL_STORAGE: z.enum(["true", "false"]).default("false"),
    PORT: z.coerce.number().int().positive().default(8787),
    TRUST_PROXY: z.coerce.number().int().min(0).default(1),

    CF_ACCOUNT_ID: z.string().default(""),
    CF_D1_DATABASE_ID: z.string().default(""),
    CF_API_TOKEN: z.string().default(""),
    CF_API_BASE: z.string().url().default("https://api.cloudflare.com/client/v4"),

    R2_BUCKET: z.string().default(""),
    R2_ACCESS_KEY_ID: z.string().default(""),
    R2_SECRET_ACCESS_KEY: z.string().default(""),

    JWT_SECRET: z.string().min(16),
    ADMIN_USERNAME: z.string().min(1),
    ADMIN_PASSWORD_HASH: z.string().min(1),

    TELEGRAM_BOT_TOKEN: z.string().default(""),
    TELEGRAM_CHAT_ID: z.string().default(""),

    ALLOWED_ORIGINS: z.string().default(""),
    COOKIE_DOMAIN: z.string().default(""),

    TMP_DIR: z.string().default("./tmp/uploads"),
    MAX_IMAGE_BYTES: z.coerce.number().int().positive().default(5 * 1024 * 1024),
    MAX_EA_BYTES: z.coerce.number().int().positive().default(100 * 1024 * 1024),
  })
  .superRefine((data, ctx) => {
    if (data.DEV_LOCAL_STORAGE === "true") return;
    const required = [
      "CF_ACCOUNT_ID",
      "CF_D1_DATABASE_ID",
      "CF_API_TOKEN",
      "R2_BUCKET",
      "R2_ACCESS_KEY_ID",
      "R2_SECRET_ACCESS_KEY",
      "TELEGRAM_BOT_TOKEN",
      "TELEGRAM_CHAT_ID",
    ];
    for (const key of required) {
      if (!data[key]) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [key],
          message: "Required when DEV_LOCAL_STORAGE is not true",
        });
      }
    }
  });

export function loadConfig(source = process.env) {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${details}`);
  }
  return parsed.data;
}

export function getAllowedOrigins(cfg) {
  return cfg.ALLOWED_ORIGINS.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

