// Mobile menu toggle
const menuToggle = document.getElementById("menuToggle");
const navigation = document.getElementById("navigation");

if (menuToggle && navigation) {
  menuToggle.addEventListener("click", () => {
    const isOpen = navigation.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", isOpen);
    if (!isOpen) navigation.querySelector(".nav-dropdown")?.removeAttribute("open");
  });

  // Close menu when a nav link is tapped
  navigation.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navigation.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
      navigation.querySelector(".nav-dropdown")?.removeAttribute("open");
    });
  });

  const servicesDropdown = navigation.querySelector(".nav-dropdown");
  if (servicesDropdown) {
    const desktopPointer = window.matchMedia("(min-width: 701px) and (hover: hover)");
    let dropdownCloseTimer;
    servicesDropdown.addEventListener("pointerenter", () => {
      window.clearTimeout(dropdownCloseTimer);
      if (desktopPointer.matches) servicesDropdown.open = true;
    });
    servicesDropdown.addEventListener("pointerleave", () => {
      if (!desktopPointer.matches || servicesDropdown.contains(document.activeElement)) return;
      window.clearTimeout(dropdownCloseTimer);
      dropdownCloseTimer = window.setTimeout(() => {
        if (!servicesDropdown.matches(":hover") && !servicesDropdown.contains(document.activeElement)) servicesDropdown.open = false;
      }, 320);
    });
    servicesDropdown.addEventListener("focusin", () => { servicesDropdown.open = true; });
    servicesDropdown.addEventListener("focusout", (event) => {
      if (!servicesDropdown.contains(event.relatedTarget)) servicesDropdown.open = false;
    });
    servicesDropdown.querySelector("summary")?.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        servicesDropdown.open = false;
        servicesDropdown.querySelector("summary")?.focus();
      }
    });
    document.addEventListener("pointerdown", (event) => {
      if (!servicesDropdown.contains(event.target)) servicesDropdown.open = false;
    });
  }
}

// Reveal homepage sections as they enter the viewport without adding a framework.
const revealItems = document.querySelectorAll(".reveal-on-scroll");
if (revealItems.length && "IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.14 });

  revealItems.forEach((item) => revealObserver.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

// Build the hero image as a diagonal wave of flipping tiles.
const waveBackground = document.querySelector(".image-wave-background");
const tileLayer = waveBackground?.querySelector(".image-tile-layer");
const waveHero = waveBackground?.closest(".premium-hero");

if (tileLayer && waveHero) {
  const buildImageWave = () => {
    const width = tileLayer.clientWidth || window.innerWidth;
    const height = tileLayer.clientHeight || window.innerHeight;
    const columns = Math.max(24, Math.ceil(width / 42));
    const rows = Math.max(14, Math.ceil(height / 42));
    const maxDistance = columns + rows - 2;
    const fragment = document.createDocumentFragment();

    tileLayer.replaceChildren();
    tileLayer.style.setProperty("--tile-columns", columns);
    tileLayer.style.setProperty("--tile-rows", rows);

    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < columns; x += 1) {
        const tile = document.createElement("span");
        const distance = x + (rows - 1 - y);
        const waveOffset = Math.sin(x * .7) * .018 + Math.sin(y * .45) * .012;
        tile.className = "image-wave-tile";
        tile.style.setProperty("--tile-x", x);
        tile.style.setProperty("--tile-y", y);
        tile.style.setProperty("--tile-delay", `${Math.max(0, distance / maxDistance * 1.8 + waveOffset)}s`);
        tile.style.backgroundSize = `${columns * 100}% ${rows * 100}%`;
        tile.style.backgroundPosition = `${columns === 1 ? 0 : x / (columns - 1) * 100}% ${rows === 1 ? 0 : y / (rows - 1) * 100}%`;
        fragment.appendChild(tile);
      }
    }

    tileLayer.appendChild(fragment);
    window.setTimeout(() => waveHero.classList.add("hero-animation-ready"), 2550);
  };

  buildImageWave();
  let resizeTimer;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(buildImageWave, 180);
  }, { passive: true });
}

// Use recognizable brand marks inside the support contact cards.
const telegramIcon = document.querySelector(".telegram-icon");
const whatsappIcon = document.querySelector(".whatsapp-icon");
if (telegramIcon) {
  telegramIcon.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.6 3.4 18.2 20c-.25 1.17-.9 1.45-1.83.9l-5.05-3.72-2.44 2.35c-.27.27-.5.5-1.02.5l.37-5.15 9.38-8.48c.41-.37-.09-.57-.64-.2L5.37 13.2.38 11.64c-1.09-.34-1.11-1.1.23-1.6L20.1 2.56c.9-.33 1.68.2 1.5.84Z" /></svg>';
}
if (whatsappIcon) {
  whatsappIcon.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.52 3.48A11.87 11.87 0 0 0 12.07 0C5.52 0 .2 5.32.2 11.87c0 2.09.55 4.13 1.59 5.92L.1 24l6.36-1.67a11.85 11.85 0 0 0 5.6 1.42h.01c6.54 0 11.86-5.32 11.86-11.87 0-3.17-1.24-6.15-3.41-8.4Zm-8.45 18.2h-.01a9.83 9.83 0 0 1-5.02-1.38l-.36-.22-3.77.99 1.01-3.67-.23-.38a9.84 9.84 0 0 1-1.51-5.15C2.18 6.45 6.61 2.02 12.07 2.02c2.64 0 5.12 1.03 6.98 2.9a9.83 9.83 0 0 1 2.89 6.98c0 5.46-4.43 9.88-9.87 9.88Zm5.42-7.4c-.3-.15-1.78-.88-2.06-.98-.28-.1-.48-.15-.68.15-.2.3-.78.98-.96 1.18-.18.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.47-.89-.8-1.49-1.78-1.66-2.08-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.53.15-.18.2-.3.3-.5.1-.2.05-.38-.02-.53-.08-.15-.68-1.64-.93-2.25-.25-.6-.5-.52-.68-.53h-.58c-.2 0-.53.07-.81.38-.28.3-1.06 1.03-1.06 2.51s1.09 2.91 1.24 3.11c.15.2 2.14 3.27 5.19 4.59.73.32 1.3.51 1.74.65.73.23 1.39.2 1.92.12.59-.09 1.78-.73 2.03-1.44.25-.7.25-1.31.18-1.44-.07-.13-.28-.2-.58-.35Z" /></svg>';
}

// Layout-aware workflow sequence: the beam and each step use the same measured timeline.
const workflow = document.querySelector(".workflow");
const workflowTrack = workflow?.querySelector(".workflow-track");
const workflowBeam = workflow?.querySelector(".workflow-beam");
const workflowSteps = workflow ? [...workflow.querySelectorAll(".workflow-step")] : [];

if (workflow && workflowTrack && workflowBeam && workflowSteps.length) {
  const workflowObserver = new IntersectionObserver((entries, observer) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();

    const trackRect = workflowTrack.getBoundingClientRect();
    const isVertical = window.matchMedia("(max-width: 700px)").matches;
    const lineStart = isVertical ? trackRect.top : trackRect.left;
    const lineSize = isVertical ? trackRect.height : trackRect.width;
    const triggerPoints = workflowSteps.map((step) => {
      const number = step.querySelector(".workflow-number").getBoundingClientRect();
      const center = isVertical ? number.top + number.height / 2 : number.left + number.width / 2;
      return Math.max(0, Math.min(1, (center - lineStart) / lineSize));
    });
    const duration = 7600;
    const startedAt = performance.now();

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      workflowBeam.style.setProperty("--beam-progress", "100%");
      workflowSteps.forEach((step) => step.classList.add("workflow-step-active"));
      return;
    }

    const advanceWorkflow = (now) => {
      const progress = Math.max(0, Math.min(1, (now - startedAt) / duration));
      workflowBeam.style.setProperty("--beam-progress", `${progress * 100}%`);

      workflowSteps.forEach((step, index) => {
        if (progress >= triggerPoints[index]) step.classList.add("workflow-step-active");
      });

      if (progress < 1) requestAnimationFrame(advanceWorkflow);
    };

    requestAnimationFrame(advanceWorkflow);
  }, { threshold: 0.2 });

  workflowObserver.observe(workflow);
}

const leadForm = document.querySelector("#leadForm");
const formStatus = document.querySelector("#formMessage");

if (leadForm && formStatus) {
  const emailInput = leadForm.querySelector('[name="contact"]');
  const emailError = document.getElementById("emailError");
  const phoneCountry = leadForm.querySelector('[name="phone_country"]');
  const phoneInput = leadForm.querySelector('[name="phone_number"]');
  const phoneError = document.getElementById("phoneError");

  leadForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const submitButton = leadForm.querySelector('[type="submit"]');
    const consentBox = leadForm.querySelector('[name="marketing_consent"]');
    const consentError = document.getElementById("consentError");

    const invalidEmailDomains = new Set(["bufmail.com"]);
    const isValidEmail = (value) => {
      const email = value.trim().toLowerCase();
      const parts = email.split("@");
      if (parts.length !== 2 || !parts[0] || parts[0].startsWith(".") || parts[0].endsWith(".") || parts[0].includes("..")) return false;
      const [localPart, domain] = parts;
      if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(localPart)) return false;
      if (!/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i.test(domain)) return false;
      return !invalidEmailDomains.has(domain);
    };
    const isValidPhone = (value) => /^\d{6,15}$/.test(value.replace(/[\s().-]/g, ""));

    // Reset errors
    emailError.classList.remove("visible");
    consentError.classList.remove("visible");

    // Email regex — requires standard format (user@domain.tld)
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    let hasError = false;

    if (!isValidEmail(emailInput.value)) {
      emailError.classList.add("visible");
      emailInput.setAttribute("aria-invalid", "true");
      hasError = true;
    } else {
      emailInput.removeAttribute("aria-invalid");
    }

    if (!isValidPhone(phoneInput.value)) {
      phoneError.classList.add("visible");
      phoneInput.setAttribute("aria-invalid", "true");
      hasError = true;
    } else {
      phoneInput.removeAttribute("aria-invalid");
    }

    if (!consentBox.checked) {
      consentError.classList.add("visible");
      hasError = true;
    }

    if (hasError) return;

    const formData = new FormData(leadForm);
    const data = Object.fromEntries(formData.entries());

    // Match the backend's expected email field.
    data.email = data.contact;

    // FormData returns checkbox values as "on" when checked.
    data.marketing_consent = formData.has("marketing_consent");
    data.phone = `${data.phone_country}${data.phone_number.replace(/[\s().-]/g, "")}`;
    delete data.phone_country;
    delete data.phone_number;

    formStatus.textContent = "Sending…";
    if (submitButton) submitButton.disabled = true;

    try {
      const response = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });

      const result = await response.json();

      if (!response.ok || !result.ok) {
        throw new Error(result.error || "Could not send the inquiry.");
      }

      formStatus.className = "form-message";
      formStatus.textContent = "Thanks! Your inquiry has been sent.";
      leadForm.reset();
    } catch (error) {
      formStatus.className = "form-message error";
      formStatus.textContent =
        error.message || "Could not send the inquiry. Please try again.";
    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  });

  emailInput.addEventListener("invalid", () => {
    emailError.classList.add("visible");
    emailInput.setAttribute("aria-invalid", "true");
  });
  emailInput.addEventListener("input", () => {
    emailError.classList.remove("visible");
    emailInput.removeAttribute("aria-invalid");
  });
  phoneInput.addEventListener("invalid", () => {
    phoneError.classList.add("visible");
    phoneInput.setAttribute("aria-invalid", "true");
  });
  phoneInput.addEventListener("input", () => {
    phoneError.classList.remove("visible");
    phoneInput.removeAttribute("aria-invalid");
  });
}

// Public product catalogue. The static cards remain as a graceful fallback
// until the API responds, then are replaced with managed products.
const productGrid = document.getElementById("productGrid");

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[character]);
}

if (productGrid) {
  fetch("/api/products?limit=12")
    .then((response) => {
      if (!response.ok) throw new Error("Product request failed");
      return response.json();
    })
    .then(({ products = [] }) => {
      if (!products.length) {
        productGrid.innerHTML = '<p class="product-note">New systems are coming soon. Check back for product announcements.</p>';
        return;
      }

      productGrid.innerHTML = products.map((product, index) => {
        const image = product.image_url
          ? `<img class="product-managed-image" src="${escapeHtml(product.image_url)}" alt="${escapeHtml(product.name)}" loading="lazy">`
          : `<div class="product-art-symbol">${escapeHtml(product.name.slice(0, 2).toUpperCase())}</div>`;
        return `<article class="product-card">
          <a class="product-managed-art" href="product.html?slug=${encodeURIComponent(product.slug)}">${image}</a>
          <div class="product-content">
            <div class="product-meta"><span class="product-tag">Trading system</span><span class="product-status">Product ${String(index + 1).padStart(2, "0")}</span></div>
            <h3>${escapeHtml(product.name)}</h3>
            <p>${escapeHtml(product.summary)}</p>
            <a href="product.html?slug=${encodeURIComponent(product.slug)}" class="product-link">Read product details <span>→</span></a>
          </div>
        </article>`;
      }).join("");
    })
    .catch(() => {
      // Keep the existing static cards visible if the API is unavailable.
    });
}
