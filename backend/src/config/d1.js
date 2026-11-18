// Cloudflare D1 REST API client mirroring the D1 prepare/bind/first/all/run surface.
// Endpoint: POST /accounts/{account_id}/d1/database/{database_id}/query

export class D1Error extends Error {
  constructor(message, code, status) {
    super(message);
    this.name = "D1Error";
    this.code = code;
    this.status = status;
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function backoff(attempt) {
  const base = 100 * Math.pow(2, attempt);
  return base + Math.floor(Math.random() * 100);
}

class D1Statement {
  constructor(db, sql, params = []) {
    this.db = db;
    this.sql = sql;
    this.params = params;
  }

  bind(...params) {
    return new D1Statement(this.db, this.sql, params);
  }

  async first() {
    const result = await this.db.query(this.sql, this.params);
    return result.results[0] ?? null;
  }

  async all() {
    const result = await this.db.query(this.sql, this.params);
    return { results: result.results, meta: result.meta };
  }

  async run() {
    const result = await this.db.query(this.sql, this.params);
    return { results: result.results, meta: result.meta };
  }
}

export class D1Client {
  constructor({ accountId, databaseId, token, baseUrl }) {
    this.accountId = accountId;
    this.databaseId = databaseId;
    this.token = token;
    this.baseUrl = baseUrl;
  }

  prepare(sql) {
    return new D1Statement(this, sql, []);
  }

  async query(sql, params = []) {
    const url = `${this.baseUrl}/accounts/${this.accountId}/d1/database/${this.databaseId}/query`;
    const isSelect = /^\s*select/i.test(sql);
    let attempt = 0;

    // Only retry reads on transient 429/5xx errors; never blindly retry writes.
    while (true) {
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${this.token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ sql, params }),
          signal: AbortSignal.timeout(10_000),
        });

        const body = await res.json().catch(() => null);

        if (res.ok && body?.success && Array.isArray(body.result) && body.result[0]) {
          const row = body.result[0];
          return {
            results: row.results ?? [],
            success: row.success ?? true,
            meta: row.meta ?? {},
          };
        }

        const message =
          body?.errors?.map((e) => e.message).join("; ") ||
          body?.messages?.[0]?.message ||
          `D1 HTTP ${res.status}`;
        const code = body?.errors?.[0]?.code;

        if (
          isSelect &&
          (res.status === 429 || res.status === 502 || res.status === 503 || res.status === 504) &&
          attempt < 3
        ) {
          await sleep(backoff(attempt++));
          continue;
        }
        throw new D1Error(message, code, res.status);
      } catch (err) {
        if (err instanceof D1Error) throw err;
        if (isSelect && attempt < 3) {
          await sleep(backoff(attempt++));
          continue;
        }
        throw new D1Error(err?.message ?? "D1 request failed");
      }
    }
  }
}

export function createD1Client(cfg) {
  return new D1Client({
    accountId: cfg.CF_ACCOUNT_ID,
    databaseId: cfg.CF_D1_DATABASE_ID,
    token: cfg.CF_API_TOKEN,
    baseUrl: cfg.CF_API_BASE,
  });
}

