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

// Scroll-controlled particle hero. Three.js is loaded only on the homepage canvas.
const particleCanvas = document.getElementById("particleCanvas");
const particleHero = particleCanvas?.closest(".premium-hero");

if (particleCanvas && particleHero) {
  const threeReady = window.THREE
    ? Promise.resolve(window.THREE)
    : import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js");

  threeReady
    .then((THREE) => {
      const { Scene, OrthographicCamera, WebGLRenderer, BufferGeometry, BufferAttribute, PointsMaterial, Points, Color, AdditiveBlending } = THREE;
      const scene = new Scene();
      const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 10);
      camera.position.z = 2;

      const renderer = new WebGLRenderer({ canvas: particleCanvas, alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setClearColor(0x000000, 0);

      const particleCount = 6500;
      const positions = new Float32Array(particleCount * 3);
      const targets = new Float32Array(particleCount * 3);
      const colors = new Float32Array(particleCount * 3);
      const color = new Color();
      const random = (min, max) => min + Math.random() * (max - min);

      for (let i = 0; i < particleCount; i += 1) {
        const index = i * 3;
        positions[index] = random(-1.8, 1.8);
        positions[index + 1] = random(-1.05, 1.05);
        positions[index + 2] = random(-.18, .18);
        targets[index] = positions[index];
        targets[index + 1] = positions[index + 1];
        targets[index + 2] = positions[index + 2];
        color.setHSL(random(.56, .62), random(.45, .85), random(.45, .8));
        colors[index] = color.r;
        colors[index + 1] = color.g;
        colors[index + 2] = color.b;
      }

      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new BufferAttribute(positions, 3));
      geometry.setAttribute("color", new BufferAttribute(colors, 3));
      const material = new PointsMaterial({ size: .009, vertexColors: true, transparent: true, opacity: .95, blending: AdditiveBlending, depthWrite: false });
      const particles = new Points(geometry, material);
      scene.add(particles);

      const sourceImage = new Image();
      sourceImage.src = "assets/particle-trading.svg";
      sourceImage.onload = () => {
        const sampleCanvas = document.createElement("canvas");
        const sampleSize = 150;
        sampleCanvas.width = sampleSize;
        sampleCanvas.height = sampleSize;
        const context = sampleCanvas.getContext("2d", { willReadFrequently: true });
        context.drawImage(sourceImage, 0, 0, sampleSize, sampleSize);
        const pixels = context.getImageData(0, 0, sampleSize, sampleSize).data;
        const imageTargets = [];

        for (let y = 0; y < sampleSize; y += 1) {
          for (let x = 0; x < sampleSize; x += 1) {
            const pixel = (y * sampleSize + x) * 4;
            if (pixels[pixel + 3] > 40 && (pixels[pixel] + pixels[pixel + 1] + pixels[pixel + 2]) > 80) imageTargets.push({ x, y });
          }
        }

        for (let i = 0; i < particleCount; i += 1) {
          const point = imageTargets[i % imageTargets.length];
          const index = i * 3;
          targets[index] = (point.x / sampleSize - .5) * 2.65;
          targets[index + 1] = -((point.y / sampleSize - .5) * 1.7);
          targets[index + 2] = random(-.06, .06);
          color.setRGB(pixels[(point.y * sampleSize + point.x) * 4] / 255, pixels[(point.y * sampleSize + point.x) * 4 + 1] / 255, pixels[(point.y * sampleSize + point.x) * 4 + 2] / 255);
          colors[index] = Math.max(color.r, .18);
          colors[index + 1] = Math.max(color.g, .35);
          colors[index + 2] = Math.max(color.b, .65);
        }
        geometry.attributes.color.needsUpdate = true;
      };

      const resize = () => {
        const width = particleCanvas.clientWidth || window.innerWidth;
        const height = particleCanvas.clientHeight || window.innerHeight;
        renderer.setSize(width, height, false);
        const responsiveScale = Math.max(.85, Math.min(1.2, width / 1200));
        const targetPixelSize = 4.6 * responsiveScale;
        material.size = (targetPixelSize * 2) / height;
        camera.left = -width / height;
        camera.right = width / height;
        camera.top = 1;
        camera.bottom = -1;
        camera.updateProjectionMatrix();
      };

      let progress = 0;
      const updateProgress = () => {
        const rect = particleHero.getBoundingClientRect();
        const travel = Math.max(particleHero.offsetHeight - window.innerHeight, 1);
        const nextProgress = Math.max(0, Math.min(1, -rect.top / travel));
        progress += (nextProgress - progress) * .08;
      };

      const animate = () => {
        requestAnimationFrame(animate);
        updateProgress();
        const eased = progress * progress * (3 - 2 * progress);
        const positionAttribute = geometry.attributes.position;
        for (let i = 0; i < particleCount; i += 1) {
          const index = i * 3;
          const scatterX = Math.sin(i * 12.9898) * .05;
          const scatterY = Math.cos(i * 78.233) * .05;
          positionAttribute.array[index] += (targets[index] + scatterX * (1 - eased) - positionAttribute.array[index]) * .075;
          positionAttribute.array[index + 1] += (targets[index + 1] + scatterY * (1 - eased) - positionAttribute.array[index + 1]) * .075;
          positionAttribute.array[index + 2] += (targets[index + 2] - positionAttribute.array[index + 2]) * .075;
        }
        positionAttribute.needsUpdate = true;
        particles.rotation.y = (1 - eased) * .05;
        renderer.render(scene, camera);
      };

      resize();
      window.addEventListener("resize", resize, { passive: true });
      animate();
    })
    .catch(() => {
      particleCanvas.classList.add("particle-fallback");
    });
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
