import { apiUrl, assetUrl } from "../lib/api";
import { logout, requireSession } from "../lib/auth";
import { escapeHtml, parseProductImages } from "../lib/format";
import { safeSetHTML } from "../lib/sanitizeClient";
import type { AdminProductListResponse, Product, ProductResponse, ProductSummary } from "../types/product";

export async function initAdminDashboard(): Promise<void> {
  const authed = await requireSession();
  if (!authed) return;

  const logoutBtn = document.getElementById("logout");
  const productsTarget = document.getElementById("products");
  const detail = document.getElementById("detail");
  const notice = document.getElementById("notice");
  const confirmDialog = document.getElementById("deleteConfirmDialog") as HTMLDialogElement | null;

  if (!productsTarget || !detail || !notice) return;

  logoutBtn?.addEventListener("click", () => {
    void logout();
  });

  let products: ProductSummary[] = [];

  async function confirmDelete(): Promise<boolean> {
    if (!confirmDialog) {
      return window.confirm("Delete this product? This cannot be undone.");
    }
    return new Promise((resolve) => {
      const onClose = () => {
        const confirmed = confirmDialog.returnValue === "delete";
        confirmDialog.returnValue = "";
        confirmDialog.removeEventListener("close", onClose);
        resolve(confirmed);
      };
      confirmDialog.addEventListener("close", onClose);
      confirmDialog.showModal();
    });
  }

  async function loadProducts(): Promise<void> {
    const response = await fetch(apiUrl("/api/products?all=true"), {
      credentials: "include",
    });
    if (response.status === 401) {
      window.location.href = "/admin";
      return;
    }
    if (!response.ok) {
      throw new Error("Could not load products.");
    }

    const result = (await response.json()) as AdminProductListResponse;
    products = result.products || [];

    if (!products.length) {
      productsTarget!.innerHTML =
        '<div class="card empty">No products yet. Click “Add product” to create one.</div>';
      return;
    }

    productsTarget!.innerHTML = products
      .map(
        (p) => `
          <button class="admin-product-card" type="button" data-slug="${escapeHtml(p.slug)}">
            <img src="${escapeHtml(assetUrl(p.image_url))}" alt="">
            <span class="admin-product-card-body">
              <strong>${escapeHtml(p.name)}</strong>
              <small>${escapeHtml(p.platform || "MT5")} · v${escapeHtml(p.version || "1.0.0")}</small>
              <em class="status ${p.status === "draft" ? "draft" : ""}">${escapeHtml(p.status)}</em>
            </span>
          </button>
        `,
      )
      .join("");

    productsTarget!.querySelectorAll<HTMLButtonElement>("[data-slug]").forEach((card) => {
      card.addEventListener("click", () => {
        if (card.dataset.slug) void showDetail(card.dataset.slug);
      });
    });
  }

  async function showDetail(slug: string): Promise<void> {
    const summary = products.find((item) => item.slug === slug);
    if (!summary) return;

    let fullProduct: Product | ProductSummary = summary;
    try {
      const res = await fetch(apiUrl(`/api/products/${encodeURIComponent(slug)}`), {
        credentials: "include",
      });
      if (res.ok) {
        const data = (await res.json()) as ProductResponse;
        if (data.product) fullProduct = data.product;
      }
    } catch {
      // Keep summary details if full fetch fails
    }

    const images = parseProductImages(fullProduct);
    detail!.hidden = false;
    detail!.innerHTML = `
      <div class="detail-header">
        <div>
          <span class="eyebrow">PRODUCT DETAILS</span>
          <h2>${escapeHtml(fullProduct.name)}</h2>
          <p class="muted">${escapeHtml(fullProduct.platform || "MT5")} · Version ${escapeHtml(fullProduct.version || "1.0.0")}</p>
        </div>
        <div class="actions">
          <a class="button" href="/admin/editor?slug=${encodeURIComponent(fullProduct.slug)}">Edit</a>
          <button class="button danger" type="button" id="deleteProduct">Delete</button>
        </div>
      </div>
      <div class="detail-meta">
        <span>${images.length} image${images.length === 1 ? "" : "s"}</span>
        <span>${fullProduct.is_free ? "Free" : "Paid product"}</span>
        <span>${escapeHtml(fullProduct.status)}</span>
      </div>
      <div class="blog-preview" id="blogPreview"></div>
      <p class="muted">Summary: ${escapeHtml(fullProduct.summary)}</p>
      ${
        fullProduct.ea_file_url
          ? `<p><a class="product-link" href="${escapeHtml(assetUrl(fullProduct.ea_file_url))}" target="_blank" rel="noopener noreferrer">Download EA ZIP</a></p>`
          : ""
      }
    `;

    const blogPreview = detail!.querySelector("#blogPreview");
    if (blogPreview) {
      const blogHtml = "blog_html" in fullProduct && fullProduct.blog_html
        ? fullProduct.blog_html
        : "<p>No blog content.</p>";
      await safeSetHTML(blogPreview, blogHtml);
    }

    detail!.querySelector<HTMLButtonElement>("#deleteProduct")?.addEventListener("click", async () => {
      const ok = await confirmDelete();
      if (!ok) return;
      const response = await fetch(apiUrl(`/api/products/${encodeURIComponent(fullProduct.slug)}`), {
        method: "DELETE",
        credentials: "include",
      });
      if (response.ok) {
        detail!.hidden = true;
        notice!.textContent = "";
        await loadProducts();
      } else {
        notice!.textContent = "Could not delete the product.";
      }
    });

    detail!.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  try {
    await loadProducts();
  } catch {
    notice.textContent = "Could not load products.";
  }
}

