// Local SQLite + disk storage adapter used ONLY when DEV_LOCAL_STORAGE=true.
// Mirrors the exact Cloudflare D1 (prepare/bind/first/all/run) and R2 (put/get) interfaces.

import { createReadStream, existsSync, mkdirSync, readFileSync } from "node:fs";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const backendRoot = fileURLToPath(new URL("../../", import.meta.url));

class LocalStatement {
  constructor(db, sql, params = []) {
    this.db = db;
    this.sql = sql;
    this.params = params;
  }

  bind(...params) {
    return new LocalStatement(this.db, this.sql, params);
  }

  async first() {
    return this.db.prepare(this.sql).get(...this.params) ?? null;
  }

  async all() {
    const results = this.db.prepare(this.sql).all(...this.params);
    return { results, meta: {} };
  }

  async run() {
    const info = this.db.prepare(this.sql).run(...this.params);
    return {
      results: [],
      meta: { changes: info.changes, last_row_id: Number(info.lastInsertRowid) },
    };
  }
}

export async function createLocalDevDb() {
  const { default: Database } = await import("better-sqlite3");
  const dataDir = join(backendRoot, "data");
  mkdirSync(dataDir, { recursive: true });
  const dbPath = join(dataDir, "dev.db");
  const db = new Database(dbPath);
  const schemaPath = join(backendRoot, "schema.sql");
  if (existsSync(schemaPath)) {
    db.exec(readFileSync(schemaPath, "utf8"));
  }
  return {
    prepare: (sql) => new LocalStatement(db, sql),
  };
}

function streamToBuffer(stream) {
  const chunks = [];
  return new Promise((resolve, reject) => {
    stream.on("data", (c) => chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c)));
    stream.on("end", () => resolve(Buffer.concat(chunks)));
    stream.on("error", reject);
  });
}

export function createLocalDevR2() {
  const rootDir = join(backendRoot, "data/r2");
  mkdirSync(rootDir, { recursive: true });

  return {
    async put(key, body, opts = {}) {
      const filePath = join(rootDir, key);
      await mkdir(dirname(filePath), { recursive: true });
      const buf = Buffer.isBuffer(body) ? body : await streamToBuffer(body);
      await writeFile(filePath, buf);
      await writeFile(
        `${filePath}.meta.json`,
        JSON.stringify({ contentType: opts.contentType || "application/octet-stream" }),
      );
    },

    async get(key) {
      const filePath = join(rootDir, key);
      try {
        const info = await stat(filePath);
        let contentType = "application/octet-stream";
        try {
          const meta = JSON.parse(await readFile(`${filePath}.meta.json`, "utf8"));
          contentType = meta.contentType || contentType;
        } catch {
          // Use default content type
        }
        return {
          body: createReadStream(filePath),
          contentType,
          size: info.size,
        };
      } catch {
        return null;
      }
    },
  };
}

