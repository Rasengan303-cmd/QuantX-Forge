import {
  createProductService,
  isValidSlug,
  normalizeProductPayload,
} from "../services/productService.js";

export function createProductController(db) {
  const productService = createProductService(db);

  return {
    async listProducts(req, res) {
      try {
        const url = new URL(req.originalUrl, "http://localhost");
        const showAll = url.searchParams.get("all") === "true";

        if (showAll) {
          if (!req.user) {
            return res.status(401).json({ ok: false, error: "Unauthorized." });
          }
          const products = await productService.listAll();
          return res.status(200).json({ ok: true, products });
        }

        const page = Number.parseInt(url.searchParams.get("page") || "1", 10);
        const limit = Number.parseInt(url.searchParams.get("limit") || "40", 10);
        const { products, pagination } = await productService.listPublic({ page, limit });
        return res.status(200).json({ ok: true, products, pagination });
      } catch {
        return res.status(500).json({ ok: false, error: "Failed to fetch products." });
      }
    },

    async getProductBySlug(req, res) {
      try {
        const product = await productService.findBySlug(req.params.slug, Boolean(req.user));
        if (!product) {
          return res.status(404).json({ ok: false, error: "Product not found." });
        }
        return res.status(200).json({ ok: true, product });
      } catch {
        return res.status(500).json({ ok: false, error: "Failed to fetch product." });
      }
    },

    async createProduct(req, res) {
      try {
        const data = normalizeProductPayload(req.body);
        if (
          !data.name ||
          !isValidSlug(data.slug) ||
          !data.images.length ||
          !data.summary ||
          !data.blog_html ||
          !data.version
        ) {
          return res.status(400).json({ ok: false, error: "All fields are required." });
        }

        const product = await productService.create(data);
        return res.status(201).json({ ok: true, product });
      } catch (err) {
        if (String(err?.message ?? "").includes("UNIQUE")) {
          return res
            .status(409)
            .json({ ok: false, error: "A product with this slug already exists." });
        }
        return res.status(500).json({ ok: false, error: "Failed to create product." });
      }
    },

    async updateProduct(req, res) {
      try {
        const data = normalizeProductPayload(req.body);
        if (
          !data.name ||
          !data.images.length ||
          !data.summary ||
          !data.blog_html ||
          !data.version
        ) {
          return res.status(400).json({ ok: false, error: "All fields are required." });
        }

        const updated = await productService.update(req.params.slug, data);
        if (!updated) {
          return res.status(404).json({ ok: false, error: "Product not found." });
        }
        return res.status(200).json({ ok: true });
      } catch {
        return res.status(500).json({ ok: false, error: "Failed to update product." });
      }
    },

    async deleteProduct(req, res) {
      try {
        const deleted = await productService.remove(req.params.slug);
        if (!deleted) {
          return res.status(404).json({ ok: false, error: "Product not found." });
        }
        return res.status(200).json({ ok: true });
      } catch {
        return res.status(500).json({ ok: false, error: "Failed to delete product." });
      }
    },

    methodNotAllowed(_req, res) {
      return res.status(405).json({ ok: false, error: "Method Not Allowed." });
    },
  };
}

