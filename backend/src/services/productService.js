const LIST_COLUMNS =
  "id, name, slug, image_url, summary, platform, version, images_json, ea_file_url, pricing_json, is_free, status, created_at, updated_at";

const PLATFORMS = ["MT4", "MT5", "BOTH"];
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function normalizeProductPayload(payload) {
  const p = payload && typeof payload === "object" ? payload : {};
  const name = String(p.name ?? "").trim();
  const slug = String(p.slug ?? "").trim().toLowerCase();
  const image_url = typeof p.image_url === "string" ? p.image_url : undefined;
  const summary = String(p.summary ?? "").trim();
  const blog_html = String(p.blog_html ?? "");
  const platform = PLATFORMS.includes(p.platform) ? p.platform : "MT5";
  const version = String(p.version ?? "").trim();
  const images = Array.isArray(p.images)
    ? p.images.filter((item) => typeof item === "string" && item.trim())
    : [image_url].filter((x) => typeof x === "string" && x.trim());
  const ea_file_url =
    typeof p.ea_file_url === "string" && p.ea_file_url ? p.ea_file_url : null;
  const pricing =
    p.pricing && typeof p.pricing === "object" && !Array.isArray(p.pricing)
      ? p.pricing
      : {};
  const is_free = p.is_free ? 1 : 0;
  const status = p.status === "draft" ? "draft" : "active";

  return {
    name,
    slug,
    image_url,
    summary,
    blog_html,
    platform,
    version,
    images,
    ea_file_url,
    pricing,
    is_free,
    status,
  };
}

export function isValidSlug(slug) {
  return SLUG_RE.test(slug);
}

export function createProductService(db) {
  return {
    async listAll() {
      const { results } = await db
        .prepare(`SELECT ${LIST_COLUMNS} FROM products ORDER BY created_at DESC`)
        .all();
      return results;
    },

    async listPublic({ page = 1, limit = 40 }) {
      const safePage = Number.isFinite(page) && page > 0 ? page : 1;
      const safeLimit = Number.isFinite(limit) && limit > 0 ? Math.min(limit, 40) : 40;
      const offset = (safePage - 1) * safeLimit;

      const totalRow = await db
        .prepare("SELECT COUNT(*) AS total FROM products WHERE status = 'active'")
        .first();
      const total = Number(totalRow?.total || 0);

      const { results } = await db
        .prepare(
          `SELECT ${LIST_COLUMNS} FROM products WHERE status = 'active' ORDER BY created_at DESC LIMIT ? OFFSET ?`,
        )
        .bind(safeLimit, offset)
        .all();

      return {
        products: results,
        pagination: {
          page: safePage,
          limit: safeLimit,
          total,
          totalPages: Math.ceil(total / safeLimit),
        },
      };
    },

    async findBySlug(slug, includeDrafts = false) {
      const query = includeDrafts
        ? "SELECT * FROM products WHERE slug = ?"
        : "SELECT * FROM products WHERE slug = ? AND status = 'active'";
      return db.prepare(query).bind(slug).first();
    },

    async create(data) {
      const result = await db
        .prepare(
          "INSERT INTO products (name, slug, image_url, summary, blog_html, platform, version, images_json, ea_file_url, pricing_json, is_free, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        )
        .bind(
          data.name,
          data.slug,
          data.images[0],
          data.summary,
          data.blog_html,
          data.platform,
          data.version,
          JSON.stringify(data.images),
          data.ea_file_url,
          JSON.stringify(data.pricing),
          data.is_free,
          data.status,
        )
        .run();

      return {
        id: result.meta.last_row_id,
        name: data.name,
        slug: data.slug,
        image_url: data.images[0],
        summary: data.summary,
        blog_html: data.blog_html,
        platform: data.platform,
        version: data.version,
        images_json: JSON.stringify(data.images),
        ea_file_url: data.ea_file_url,
        pricing_json: JSON.stringify(data.pricing),
        is_free: data.is_free,
        status: data.status,
      };
    },

    async update(slug, data) {
      const result = await db
        .prepare(
          "UPDATE products SET name = ?, image_url = ?, summary = ?, blog_html = ?, platform = ?, version = ?, images_json = ?, ea_file_url = ?, pricing_json = ?, is_free = ?, status = ?, updated_at = datetime('now') WHERE slug = ?",
        )
        .bind(
          data.name,
          data.images[0],
          data.summary,
          data.blog_html,
          data.platform,
          data.version,
          JSON.stringify(data.images),
          data.ea_file_url,
          JSON.stringify(data.pricing),
          data.is_free,
          data.status,
          slug,
        )
        .run();

      return result.meta.changes > 0;
    },

    async remove(slug) {
      const result = await db
        .prepare("DELETE FROM products WHERE slug = ?")
        .bind(slug)
        .run();

      return result.meta.changes > 0;
    },
  };
}

