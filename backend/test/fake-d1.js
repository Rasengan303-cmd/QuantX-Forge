import Database from "better-sqlite3";
import { readFileSync } from "node:fs";

class FakeStatement {
  constructor(db, sql, params = []) {
    this.db = db;
    this.sql = sql;
    this.params = params;
  }

  bind(...params) {
    return new FakeStatement(this.db, this.sql, params);
  }

  async first() {
    const row = this.db.prepare(this.sql).get(...this.params);
    return row ?? null;
  }

  async all() {
    const results = this.db.prepare(this.sql).all(...this.params);
    return { results, meta: {} };
  }

  async run() {
    const info = this.db.prepare(this.sql).run(...this.params);
    return {
      results: [],
      meta: {
        changes: info.changes,
        last_row_id: Number(info.lastInsertRowid),
      },
    };
  }
}

/** In-memory better-sqlite3 fake mirroring the Cloudflare D1 client interface. */
export function createFakeDb(schemaPath) {
  const db = new Database(":memory:");
  db.exec(readFileSync(schemaPath, "utf8"));
  return {
    prepare: (sql) => new FakeStatement(db, sql),
  };
}

