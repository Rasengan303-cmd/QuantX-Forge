import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { createApp } from "../app.js";
import { createFakeDb } from "./fake-d1.js";
import { createFakeR2 } from "./fake-r2.js";
import { sha256Hex } from "../src/services/authService.js";

const backendRoot = fileURLToPath(new URL("../", import.meta.url));
const tmpUploadsDir = join(backendRoot, "tmp/test-uploads");

const testConfig = {
  NODE_ENV: "test",
  PORT: 0,
  TRUST_PROXY: 0,
  CF_ACCOUNT_ID: "test",
  CF_D1_DATABASE_ID: "test",
  CF_API_TOKEN: "test",
  CF_API_BASE: "https://example.invalid",
  R2_BUCKET: "test",
  R2_ACCESS_KEY_ID: "test",
  R2_SECRET_ACCESS_KEY: "test",
  JWT_SECRET: "test-secret-key-1234567890abcdef",
  ADMIN_USERNAME: "admin",
  ADMIN_PASSWORD_HASH: sha256Hex("test-password"),
  TELEGRAM_BOT_TOKEN: "test",
  TELEGRAM_CHAT_ID: "test",
  ALLOWED_ORIGINS: "https://example.com",
  COOKIE_DOMAIN: "",
  TMP_DIR: tmpUploadsDir,
  MAX_IMAGE_BYTES: 5 * 1024 * 1024,
  MAX_EA_BYTES: 100 * 1024 * 1024,
};

const PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);

const db = createFakeDb(join(backendRoot, "schema.sql"));
const r2 = createFakeR2();
const app = createApp({ config: testConfig, db, r2 });
const agent = request.agent(app);

before(async () => {
  await db
    .prepare(
      "INSERT INTO products (name, slug, image_url, summary, blog_html, platform, version, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(
      "Active Product",
      "active-product",
      "/cdn/products/images/active.png",
      "An active product",
      "<p>active</p>",
      "MT5",
      "1.0.0",
      "active",
    )
    .run();

  await db
    .prepare(
      "INSERT INTO products (name, slug, image_url, summary, blog_html, platform, version, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(
      "Draft Product",
      "draft-product",
      "/cdn/products/images/draft.png",
      "A draft product",
      "<p>draft</p>",
      "MT4",
      "0.9.0",
      "draft",
    )
    .run();
});

after(async () => {
  await rm(tmpUploadsDir, { recursive: true, force: true });
});

describe("health", () => {
  test("GET /healthz returns ok", async () => {
    const res = await request(app).get("/healthz");
    assert.equal(res.status, 200);
    assert.equal(res.body.ok, true);
  });

  test("GET /readyz queries D1 and returns ok", async () => {
    const res = await request(app).get("/readyz");
    assert.equal(res.status, 200);
    assert.equal(res.body.ok, true);
  });
});

describe("auth", () => {
  test("wrong credentials -> 401", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ username: "admin", password: "nope" });
    assert.equal(res.status, 401);
    assert.equal(res.body.ok, false);
  });

  test("missing fields -> 400", async () => {
    const res = await request(app).post("/api/auth/login").send({ username: "" });
    assert.equal(res.status, 400);
  });

  test("correct credentials -> 200 + cookie", async () => {
    const res = await agent
      .post("/api/auth/login")
      .send({ username: "admin", password: "test-password" });
    assert.equal(res.status, 200);
    assert.equal(res.body.ok, true);
    assert.match(res.headers["set-cookie"]?.[0] ?? "", /qxf_token=/);
  });

  test("GET /api/auth/me with cookie -> 200", async () => {
    const res = await agent.get("/api/auth/me");
    assert.equal(res.status, 200);
    assert.equal(res.body.user.username, "admin");
  });

  test("GET /api/auth/me without cookie -> 401", async () => {
    const res = await request(app).get("/api/auth/me");
    assert.equal(res.status, 401);
  });

  test("disallowed origin on POST -> 403", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .set("Origin", "https://evil.com")
      .send({ username: "admin", password: "test-password" });
    assert.equal(res.status, 403);
  });
});

describe("products list", () => {
  test("public list is paginated and excludes drafts", async () => {
    const res = await request(app).get("/api/products?page=1&limit=40");
    assert.equal(res.status, 200);
    assert.equal(res.body.ok, true);
    assert.equal(res.body.products.length, 1);
    assert.equal(res.body.products[0].slug, "active-product");
    assert.equal(res.body.products[0].blog_html, undefined);
    assert.equal(res.body.pagination.total, 1);
  });

  test("admin list without cookie -> 401", async () => {
    const res = await request(app).get("/api/products?all=true");
    assert.equal(res.status, 401);
  });

  test("admin list with cookie includes drafts", async () => {
    const res = await agent.get("/api/products?all=true");
    assert.equal(res.status, 200);
    assert.equal(res.body.products.length, 2);
    assert.ok(res.body.products.some((p) => p.slug === "draft-product"));
  });
});

describe("product by slug", () => {
  test("public sees active only", async () => {
    const res = await request(app).get("/api/products/active-product");
    assert.equal(res.status, 200);
    assert.equal(res.body.product.slug, "active-product");
    assert.ok(res.body.product.blog_html.length > 0);
  });

  test("public cannot see drafts -> 404", async () => {
    const res = await request(app).get("/api/products/draft-product");
    assert.equal(res.status, 404);
  });

  test("admin sees drafts", async () => {
    const res = await agent.get("/api/products/draft-product");
    assert.equal(res.status, 200);
    assert.equal(res.body.product.status, "draft");
  });

  test("missing slug -> 404", async () => {
    const res = await request(app).get("/api/products/does-not-exist");
    assert.equal(res.status, 404);
  });
});

describe("product create/update/delete", () => {
  const newProduct = {
    name: "New EA",
    slug: "new-ea",
    image_url: "/cdn/products/images/new.png",
    images: ["/cdn/products/images/new.png"],
    summary: "Brand new",
    blog_html: "<p>new</p>",
    platform: "MT5",
    version: "2.0.0",
    pricing: { lifetime: 199 },
    is_free: false,
    status: "active",
  };

  test("create without auth -> 401", async () => {
    const res = await request(app).post("/api/products").send(newProduct);
    assert.equal(res.status, 401);
  });

  test("create with auth -> 201 and returns id", async () => {
    const res = await agent.post("/api/products").send(newProduct);
    assert.equal(res.status, 201);
    assert.equal(res.body.ok, true);
    assert.equal(res.body.product.slug, "new-ea");
    assert.equal(typeof res.body.product.id, "number");
  });

  test("duplicate slug -> 409", async () => {
    const res = await agent.post("/api/products").send(newProduct);
    assert.equal(res.status, 409);
  });

  test("missing required fields -> 400", async () => {
    const res = await agent.post("/api/products").send({ name: "X", slug: "x" });
    assert.equal(res.status, 400);
  });

  test("update existing -> 200", async () => {
    const res = await agent
      .put("/api/products/new-ea")
      .send({ ...newProduct, name: "Renamed EA" });
    assert.equal(res.status, 200);
    assert.equal(res.body.ok, true);
  });

  test("update missing -> 404", async () => {
    const res = await agent
      .put("/api/products/nope")
      .send({ ...newProduct, name: "X" });
    assert.equal(res.status, 404);
  });

  test("delete existing -> 200", async () => {
    const res = await agent.delete("/api/products/new-ea");
    assert.equal(res.status, 200);
  });

  test("delete missing -> 404", async () => {
    const res = await agent.delete("/api/products/new-ea");
    assert.equal(res.status, 404);
  });
});

describe("upload + cdn", () => {
  test("upload without auth -> 401", async () => {
    const res = await request(app).post("/api/upload").attach("image", PNG, "x.png");
    assert.equal(res.status, 401);
  });

  test("upload image -> 200 + /cdn url", async () => {
    const res = await agent.post("/api/upload").attach("image", PNG, "photo.png");
    assert.equal(res.status, 200);
    assert.equal(res.body.ok, true);
    assert.match(res.body.url, /^\/cdn\/products\/images\//);
    assert.equal(res.body.kind, "image");
  });

  test("cdn serves the uploaded object with stored content type", async () => {
    const up = await agent.post("/api/upload").attach("image", PNG, "photo.png");
    const res = await request(app).get(up.body.url);
    assert.equal(res.status, 200);
    assert.equal(res.headers["content-type"], "image/png");
    assert.match(res.headers["cache-control"] ?? "", /immutable/);
  });

  test("cdn missing object -> 404 plain text", async () => {
    const res = await request(app).get("/cdn/products/images/missing.png");
    assert.equal(res.status, 404);
    assert.equal(res.headers["content-type"], "text/plain; charset=utf-8");
  });

  test("wrong image type -> 400", async () => {
    const res = await agent
      .post("/api/upload")
      .attach("image", Buffer.from("hello"), "notes.txt");
    assert.equal(res.status, 400);
    assert.match(res.body.error, /Invalid file type/);
  });

  test("no file -> 400", async () => {
    const res = await agent.post("/api/upload");
    assert.equal(res.status, 400);
    assert.match(res.body.error, /No file provided/);
  });
});

describe("lead", () => {
  const originalFetch = globalThis.fetch;

  after(() => {
    globalThis.fetch = originalFetch;
  });

  test("invalid input -> 400", async () => {
    const res = await request(app)
      .post("/api/lead")
      .send({ name: "", email: "bad", phone: "123", marketing_consent: true });
    assert.equal(res.status, 400);
  });

  test("valid input -> 200 (telegram stubbed)", async () => {
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });

    const res = await request(app)
      .post("/api/lead")
      .send({
        name: "Jane",
        email: "jane@example.com",
        phone: "+919999999999",
        marketing_consent: true,
      });
    assert.equal(res.status, 200);
    assert.equal(res.body.ok, true);

    globalThis.fetch = originalFetch;
  });

  test("telegram failure -> 502", async () => {
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ ok: false }), { status: 503 });

    const res = await request(app)
      .post("/api/lead")
      .send({
        name: "Jane",
        email: "jane@example.com",
        phone: "+919999999999",
        marketing_consent: false,
      });
    assert.equal(res.status, 502);

    globalThis.fetch = originalFetch;
  });
});

