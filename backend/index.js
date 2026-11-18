import pino from "pino";
import { loadConfig } from "./src/config/env.js";
import { createD1Client } from "./src/config/d1.js";
import { createR2Client } from "./src/config/r2.js";
import { createLocalDevDb, createLocalDevR2 } from "./src/config/localStore.js";
import { createApp } from "./app.js";

const config = loadConfig();
const logger = pino({
  level: config.NODE_ENV === "development" ? "debug" : "info",
});

const useLocalDev = config.DEV_LOCAL_STORAGE === "true";
const db = useLocalDev ? await createLocalDevDb() : createD1Client(config);
const r2 = useLocalDev ? createLocalDevR2() : createR2Client(config);
const app = createApp({ config, db, r2, logger });

const server = app.listen(config.PORT, () => {
  logger.info(
    {
      port: config.PORT,
      env: config.NODE_ENV,
      storage: useLocalDev ? "local-dev (SQLite + disk)" : "cloudflare (D1 + R2)",
    },
    "QuantX Forge backend listening",
  );
});

function shutdown(signal) {
  logger.info({ signal }, "shutting down");
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

