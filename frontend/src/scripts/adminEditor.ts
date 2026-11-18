import { apiUrl, assetUrl } from "../lib/api";
import { logout, requireSession } from "../lib/auth";
import { escapeHtml, parseJson, parseProductImages, slugify } from "../lib/format";
import type { Platform, ProductPayload, ProductResponse, UploadResult } from "../types/product";

interface QuillInstance {
  root: HTMLElement;
  getText(): string;
  getSelection(): { index: number } | null;
  insertEmbed(index: number, type: string, value: string): void;
  getModule(name: string): { addHandler(name: string, fn: () => void): void };
}

declare global {
  interface Window {
    Quill?: new (selector: string, options: Record<string, unknown>) => QuillInstance;
  }
}

interface EditorState {
  slug: string;
  images: string[];
  eaFileUrl: string;
  pricing: Record<string, string | number>;
  isFree: boolean;
}

export async function initAdminEditor(): Promise<void> {
  const authed = await requireSession();
  if (!authed) return;

  document.getElementById("logout")?.addEventListener("click", () => {
    void logout();
  });

  const editingSlug = new URLSearchParams(window.location.search).get("slug");
  const form = document.getElementById("productForm") as HTMLFormElement | null;
  const notice = document.getElementById("notice");
  const nameInput = document.getElementById("name") as HTMLInputElement | null;
  const summaryInput = document.getElementById("summary") as HTMLTextAreaElement | null;
  const versionInput = document.getElementById("version") as HTMLInputElement | null;
  const imagePreview = document.getElementById("imagePreview");
  const imageStatus = document.getElementById("imageStatus");
  const eaStatus = document.getElementById("eaStatus");
  const isFreeCheckbox = document.getElementById("isFree") as HTMLInputElement | null;
  const paidPricing = document.getElementById("paidPricing");
  const priceFields = document.getElementById("priceFields");
  const reviewEl = document.getElementById("review");
  const progressBar = document.getElementById("progress");
  const headingEl = document.getElementById("heading");

  if (!form || !notice || !nameInput || !summaryInput || !versionInput || !window.Quill) {
    return;
  }

  const state: EditorState = {
    slug: editingSlug || "",
    images: [],
    eaFileUrl: "",
    pricing: {},
    isFree: false,
  };

  const quill = new window.Quill("#editor", {
    theme: "snow",
    modules: {
      toolbar: [
        ["bold", "italic", "underline", "strike"],
        [{ header: [2, 3, false] }],
        [{ list: "ordered" }, { list: "bullet" }],
        ["link", "image"],
      ],
    },
  });

  const panels = [...document.querySelectorAll<HTMLElement>("[data-panel]")];
  const stepButtons = [...document.querySelectorAll<HTMLButtonElement>(".wizard-step")];
  let currentStep = 0;

  const selectedPlatform = (): Platform => {
    const checked = document.querySelector<HTMLInputElement>('input[name="platform"]:checked');
    const val = checked?.value;
    if (val === "MT4" || val === "MT5" || val === "BOTH") return val;
    return "MT5";
  };

  const setNotice = (message = "") => {
    notice.textContent = message;
  };

  const updateImageStatus = () => {
    if (imageStatus) {
      imageStatus.textContent = `${state.images.length} image${state.images.length === 1 ? "" : "s"} uploaded.`;
    }
  };

  const renderImagePreviews = () => {
    if (!imagePreview) return;
    imagePreview.innerHTML = state.images
      .map(
        (url, index) => `
          <div class="image-preview-item">
            <img src="${escapeHtml(assetUrl(url))}" alt="Product image ${index + 1}">
            <span>Image ${index + 1}${index === 0 ? " · Primary" : ""}</span>
            <button type="button" data-remove-image="${index}" aria-label="Remove image ${index + 1}">×</button>
          </div>
        `,
      )
      .join("");

    imagePreview.querySelectorAll<HTMLButtonElement>("[data-remove-image]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.images.splice(Number(btn.dataset.removeImage), 1);
        renderImagePreviews();
        updateImageStatus();
      });
    });
  };

  const renderPriceFields = () => {
    if (!priceFields) return;
    priceFields.innerHTML = Object.keys(state.pricing)
      .map(
        (plan) => `
          <div class="field price-field">
            <label>${plan.charAt(0).toUpperCase() + plan.slice(1)} Price (USD) <span class="required">*</span></label>
            <input type="number" min="0" value="${escapeHtml(state.pricing[plan])}" data-price="${escapeHtml(plan)}">
          </div>
        `,
      )
      .join("");

    priceFields.querySelectorAll<HTMLInputElement>("[data-price]").forEach((input) => {
      input.addEventListener("input", () => {
        const plan = input.dataset.price;
        if (plan) state.pricing[plan] = input.value;
      });
    });
  };

  const renderReview = () => {
    if (!reviewEl) return;
    const plans = state.isFree
      ? "Free"
      : Object.entries(state.pricing)
          .map(([key, value]) => `${key.charAt(0).toUpperCase() + key.slice(1)}: ${value} USD`)
          .join(" · ");

    reviewEl.innerHTML = `
      <div class="review-item"><span>Title</span><strong>${escapeHtml(nameInput.value)}</strong></div>
      <div class="review-item"><span>Platform</span><strong>${escapeHtml(selectedPlatform())}</strong></div>
      <div class="review-item"><span>Version</span><strong>${escapeHtml(versionInput.value)}</strong></div>
      <div class="review-item"><span>EA file</span><strong>1 ZIP file attached</strong></div>
      <div class="review-item"><span>Product images</span><strong>${state.images.length} image${state.images.length === 1 ? "" : "s"} attached</strong></div>
      <div class="review-item"><span>Pricing</span><strong>${escapeHtml(plans)}</strong></div>
    `;
  };

  const setStep = (step: number) => {
    currentStep = step;
    panels.forEach((panel, index) => {
      panel.hidden = index !== step;
    });
    stepButtons.forEach((button, index) => {
      button.classList.toggle("active", index === step);
    });
    if (progressBar) {
      progressBar.style.width = `${((step + 1) / panels.length) * 100}%`;
    }
    if (step === 3) renderReview();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  async function uploadFile(file: File, kind: "image" | "ea"): Promise<string> {
    const data = new FormData();
    data.append(kind === "ea" ? "ea_file" : "image", file);
    if (kind === "ea") data.append("kind", "ea");

    const response = await fetch(apiUrl("/api/upload"), {
      method: "POST",
      credentials: "include",
      body: data,
    });
    const result = (await response.json()) as Partial<UploadResult> & { error?: string };
    if (!response.ok || !result.url) {
      throw new Error(result.error || "Upload failed.");
    }
    return result.url;
  }

  nameInput.addEventListener("input", () => {
    if (!editingSlug) state.slug = slugify(nameInput.value);
  });

  const eaFileInput = document.getElementById("eaFile") as HTMLInputElement | null;
  eaFileInput?.addEventListener("change", async () => {
    const file = eaFileInput.files?.[0];
    if (!file || !eaStatus) return;
    eaStatus.textContent = "Uploading EA ZIP…";
    try {
      state.eaFileUrl = await uploadFile(file, "ea");
      eaStatus.textContent = `EA ZIP uploaded: ${file.name}`;
    } catch (err) {
      eaStatus.textContent = err instanceof Error ? err.message : "Upload failed.";
      eaFileInput.value = "";
    }
  });

  const productImagesInput = document.getElementById("productImages") as HTMLInputElement | null;
  productImagesInput?.addEventListener("change", async () => {
    const files = [...(productImagesInput.files ?? [])];
    if (!files.length || !imageStatus) return;
    imageStatus.textContent = `Uploading ${files.length} image${files.length === 1 ? "" : "s"}…`;
    try {
      for (const file of files) {
        const url = await uploadFile(file, "image");
        state.images.push(url);
        renderImagePreviews();
      }
      updateImageStatus();
    } catch (err) {
      imageStatus.textContent = err instanceof Error ? err.message : "Upload failed.";
    }
    productImagesInput.value = "";
  });

  const toolbar = quill.getModule("toolbar");
  toolbar.addHandler("image", () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.addEventListener("change", async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        const url = await uploadFile(file, "image");
        quill.insertEmbed(quill.getSelection()?.index || 0, "image", assetUrl(url));
      } catch (err) {
        setNotice(err instanceof Error ? err.message : "Upload failed.");
      }
    });
    input.click();
  });

  isFreeCheckbox?.addEventListener("change", () => {
    state.isFree = isFreeCheckbox.checked;
    paidPricing?.classList.toggle("disabled", state.isFree);
  });

  document.querySelectorAll<HTMLInputElement>("[data-plan]").forEach((checkbox) => {
    checkbox.addEventListener("change", () => {
      const plan = checkbox.dataset.plan;
      if (!plan) return;
      if (checkbox.checked) {
        state.pricing[plan] = state.pricing[plan] || "100";
      } else {
        delete state.pricing[plan];
      }
      renderPriceFields();
    });
  });

  function validateStep(): string {
    if (
      currentStep === 0 &&
      (nameInput!.value.trim().length < 1 ||
        summaryInput!.value.trim().length < 1 ||
        quill.getText().trim().length < 1 ||
        !versionInput!.value.trim())
    ) {
      return "Complete the title, summary, description, platform, and version.";
    }
    if (currentStep === 1 && (!state.eaFileUrl || !state.images.length)) {
      return "Upload one EA ZIP file and at least one product image.";
    }
    if (currentStep === 2 && !state.isFree && !Object.keys(state.pricing).length) {
      return "Select at least one access plan, or offer the EA for free.";
    }
    return "";
  }

  document.querySelectorAll<HTMLButtonElement>("[data-next]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const error = validateStep();
      if (error) {
        setNotice(error);
        return;
      }
      setNotice("");
      setStep(currentStep + 1);
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-prev]").forEach((btn) => {
    btn.addEventListener("click", () => {
      setNotice("");
      setStep(currentStep - 1);
    });
  });

  stepButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = Number(btn.dataset.step);
      if (target < currentStep) setStep(target);
    });
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const error = validateStep();
    if (error) {
      setNotice(error);
      return;
    }

    const payload: ProductPayload = {
      name: nameInput.value.trim(),
      slug: state.slug || slugify(nameInput.value),
      image_url: state.images[0],
      images: state.images,
      summary: summaryInput.value.trim(),
      blog_html: quill.root.innerHTML,
      platform: selectedPlatform(),
      version: versionInput.value.trim(),
      ea_file_url: state.eaFileUrl,
      pricing: state.pricing,
      is_free: state.isFree,
      status: "active",
    };

    const publishBtn = document.getElementById("publish") as HTMLButtonElement | null;
    if (publishBtn) {
      publishBtn.disabled = true;
      publishBtn.textContent = "Publishing…";
    }

    try {
      const endpoint = editingSlug
        ? apiUrl(`/api/products/${encodeURIComponent(editingSlug)}`)
        : apiUrl("/api/products");
      const response = await fetch(endpoint, {
        method: editingSlug ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok) {
        throw new Error(result.error || "Could not publish product.");
      }
      window.location.href = "/admin/dashboard";
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Could not publish product.");
      if (publishBtn) {
        publishBtn.disabled = false;
        publishBtn.textContent = "Submit & Publish";
      }
    }
  });

  async function loadExisting(): Promise<void> {
    if (!editingSlug) return;
    if (headingEl) headingEl.textContent = "Edit Expert Advisor";

    const response = await fetch(apiUrl(`/api/products/${encodeURIComponent(editingSlug)}`), {
      credentials: "include",
    });
    if (!response.ok) return;

    const { product } = (await response.json()) as ProductResponse;
    nameInput!.value = product.name;
    state.slug = product.slug;
    summaryInput!.value = product.summary || "";
    versionInput!.value = product.version || "1.0.0";

    const platformRadio = document.querySelector<HTMLInputElement>(
      `input[name="platform"][value="${product.platform || "MT5"}"]`,
    );
    if (platformRadio) platformRadio.checked = true;

    quill.root.innerHTML = product.blog_html || "";
    state.images = parseProductImages(product);
    state.eaFileUrl = product.ea_file_url || "";
    state.pricing = parseJson<Record<string, string | number>>(product.pricing_json, {});
    state.isFree = Boolean(product.is_free);

    if (isFreeCheckbox) isFreeCheckbox.checked = state.isFree;
    paidPricing?.classList.toggle("disabled", state.isFree);

    Object.keys(state.pricing).forEach((plan) => {
      const checkbox = document.querySelector<HTMLInputElement>(`[data-plan="${plan}"]`);
      if (checkbox) checkbox.checked = true;
    });

    renderPriceFields();
    renderImagePreviews();
    updateImageStatus();
    if (eaStatus) {
      eaStatus.textContent = state.eaFileUrl ? "EA ZIP uploaded." : "No EA file uploaded.";
    }
  }

  setStep(0);
  await loadExisting();
}

