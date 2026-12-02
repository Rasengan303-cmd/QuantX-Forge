const PRODUCT_CATEGORIES = ["Expert advisor", "Indicator", "Grid", "Martingale", "SMC", "Breakout", "Trend", "Moving average", "Range", "Mean reversion", "Retracement", "Price action", "Scalping", "Swing", "Hedging", "Fibonacci", "Liquidity sweep"];
const catalogueGrid = document.getElementById("allProductGrid");
const cataloguePagination = document.getElementById("pagination");

if (catalogueGrid && cataloguePagination) {
  const controls = document.createElement("section");
  controls.className = "catalogue-controls";
  controls.setAttribute("aria-label", "Product search and filters");
  controls.innerHTML = `<label class="catalogue-search"><span class="sr-only">Search products by name</span><input id="productSearch" type="search" placeholder="Search products by name..." autocomplete="off"></label><details class="catalogue-filter"><summary>Filters</summary><div class="filter-panel"><fieldset><legend>Buy price</legend><label><input type="radio" name="priceFilter" value="" checked> All prices</label><label><input type="radio" name="priceFilter" value="free"> Free</label><label><input type="radio" name="priceFilter" value="lt100"> &lt; 100 USD</label><label><input type="radio" name="priceFilter" value="lt200"> &lt; 200 USD</label><label><input type="radio" name="priceFilter" value="lt500"> &lt; 500 USD</label><label><input type="radio" name="priceFilter" value="lt1000"> &lt; 1000 USD</label><label><input type="radio" name="priceFilter" value="gt1000"> &gt; 1000 USD</label></fieldset><fieldset><legend>Category</legend><div id="categoryFilters"></div></fieldset><button type="button" class="button secondary" id="clearFilters">Clear filters</button></div></details><button type="button" class="catalogue-clear" id="clearFiltersOutside" hidden>Clear filters</button></section>`;
  catalogueGrid.parentElement.insertBefore(controls, catalogueGrid);
  const searchInput = document.getElementById("productSearch");
  const categoryFilters = document.getElementById("categoryFilters");
  const filterDetails = controls.querySelector(".catalogue-filter");
  const clearFiltersOutside = document.getElementById("clearFiltersOutside");
  categoryFilters.innerHTML = PRODUCT_CATEGORIES.map((category) => `<label><input type="checkbox" value="${category}"> ${category}</label>`).join("");
  const params = new URLSearchParams(location.search);
  searchInput.value = params.get("q") || "";
  const activePrice = params.get("price") || "";
  const priceInput = document.querySelector(`input[name="priceFilter"][value="${activePrice}"]`);
  if (priceInput) priceInput.checked = true;
  const activeCategories = (params.get("categories") || "").split(",").filter(Boolean);
  categoryFilters.querySelectorAll("input").forEach((input) => { input.checked = activeCategories.includes(input.value); });

  const catalogueEsc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[c]);
  const readCategories = (product) => { try { const parsed = JSON.parse(product.categories_json || "[]"); return Array.isArray(parsed) ? parsed : []; } catch { return []; } };
  const renderProducts = (products) => { if (!products.length) { catalogueGrid.innerHTML = '<p class="products-page-empty">No products match your search or filters.</p>'; return; } catalogueGrid.innerHTML = products.map((product, index) => { const image = product.image_url ? `<img class="product-managed-image" src="${catalogueEsc(product.image_url)}" alt="${catalogueEsc(product.name)}" loading="lazy">` : `<div class="product-art-symbol">${catalogueEsc(product.name.slice(0, 2).toUpperCase())}</div>`; const categories = readCategories(product).slice(0, 2).map((category) => `<span class="product-filter-tag">${catalogueEsc(category)}</span>`).join(""); return `<article class="product-card"><a class="product-managed-art" href="product.html?slug=${encodeURIComponent(product.slug)}">${image}</a><div class="product-content"><div class="product-meta"><span class="product-tag">Trading system</span><span class="product-status">Product ${String(index + 1).padStart(2, "0")}</span></div><h3>${catalogueEsc(product.name)}</h3><p>${catalogueEsc(product.summary)}</p>${categories ? `<div class="product-filter-tags">${categories}</div>` : ""}<a href="product.html?slug=${encodeURIComponent(product.slug)}" class="product-link">Read product details <span>â†’</span></a></div></article>`; }).join(""); };
  const renderPagination = (meta) => { if (!meta || meta.totalPages <= 1) { cataloguePagination.innerHTML = ""; return; } const items = []; const add = (number, label = number, active = false) => items.push(`<button class="page-button${active ? " active" : ""}" type="button" data-page="${number}">${label}</button>`); if (meta.page > 1) add(meta.page - 1, "â€¹"); const pages = new Set([1, meta.totalPages, meta.page - 1, meta.page, meta.page + 1].filter((number) => number > 0 && number <= meta.totalPages)); let previous = 0; [...pages].sort((a, b) => a - b).forEach((number) => { if (previous && number - previous > 1) items.push('<span class="page-ellipsis">â€¦</span>'); add(number, number, number === meta.page); previous = number; }); if (meta.page < meta.totalPages) add(meta.page + 1, "â€º"); cataloguePagination.innerHTML = items.join(""); cataloguePagination.querySelectorAll("[data-page]").forEach((button) => button.onclick = () => load(Number(button.dataset.page))); };
  const currentFilters = () => ({ q: searchInput.value.trim(), price: document.querySelector('input[name="priceFilter"]:checked')?.value || "", categories: [...categoryFilters.querySelectorAll("input:checked")].map((input) => input.value) });
  const syncFilterControls = () => {
    const filters = currentFilters();
    const hasActiveFilters = Boolean(filters.price || filters.categories.length);
    clearFiltersOutside.hidden = !hasActiveFilters;
    filterDetails.querySelector("summary").textContent = hasActiveFilters ? "Filters applied" : "Filters";
  };
  const load = (page = 1) => { const filters = currentFilters(); const query = new URLSearchParams({ page: String(page), limit: "40" }); if (filters.q) query.set("q", filters.q); if (filters.price) query.set("price", filters.price); if (filters.categories.length) query.set("categories", filters.categories.join(",")); history.replaceState(null, "", `products.html?${query}`); catalogueGrid.innerHTML = '<p class="products-page-empty">Loading productsâ€¦</p>'; fetch(`/api/products?${query}`).then((response) => { if (!response.ok) throw new Error(); return response.json(); }).then((result) => { renderProducts(result.products || []); renderPagination(result.pagination); }).catch(() => { catalogueGrid.innerHTML = '<p class="products-page-empty">Products could not be loaded. Please try again later.</p>'; }); };
  let searchTimer;
  searchInput.addEventListener("input", () => { clearTimeout(searchTimer); searchTimer = setTimeout(() => load(1), 260); });
  controls.querySelectorAll("input[name=priceFilter], #categoryFilters input").forEach((input) => input.addEventListener("change", () => { syncFilterControls(); load(1); }));
  const clearAllFilters = () => { searchInput.value = ""; controls.querySelectorAll("input[type=checkbox]").forEach((input) => { input.checked = false; }); controls.querySelector('input[name="priceFilter"][value=""]').checked = true; filterDetails.removeAttribute("open"); syncFilterControls(); load(1); };
  document.getElementById("clearFilters").onclick = clearAllFilters;
  clearFiltersOutside.onclick = clearAllFilters;
  document.addEventListener("click", (event) => { if (!filterDetails.contains(event.target)) filterDetails.removeAttribute("open"); });
  syncFilterControls();
  load(Number.parseInt(params.get("page") || "1", 10) || 1);
}
