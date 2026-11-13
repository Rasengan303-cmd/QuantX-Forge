// Mobile menu toggle
const menuToggle = document.getElementById("menuToggle");
const navigation = document.getElementById("navigation");

if (menuToggle && navigation) {
  menuToggle.addEventListener("click", () => {
    const isOpen = navigation.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", isOpen);
  });

  // Close menu when a nav link is tapped
  navigation.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navigation.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
    });
  });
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
