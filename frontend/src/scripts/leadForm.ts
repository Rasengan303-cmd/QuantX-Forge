import { apiUrl } from "../lib/api";
import type { LeadPayload } from "../types/product";

const BLOCKED_EMAIL_DOMAINS = new Set(["bufmail.com"]);

function isValidEmail(value: string): boolean {
  const email = value.trim().toLowerCase();
  const parts = email.split("@");
  if (
    parts.length !== 2 ||
    !parts[0] ||
    parts[0].startsWith(".") ||
    parts[0].endsWith(".") ||
    parts[0].includes("..")
  ) {
    return false;
  }
  const [localPart, domain] = parts;
  if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(localPart)) return false;
  if (!/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i.test(domain)) {
    return false;
  }
  return !BLOCKED_EMAIL_DOMAINS.has(domain);
}

function isValidPhoneDigits(value: string): boolean {
  return /^\d{6,15}$/.test(value.replace(/[\s().-]/g, ""));
}

export function initLeadForm(): void {
  const form = document.querySelector<HTMLFormElement>("#leadForm");
  const statusEl = document.querySelector<HTMLElement>("#formMessage");
  if (!form || !statusEl) return;

  const emailInput = form.querySelector<HTMLInputElement>('[name="contact"]');
  const emailError = document.getElementById("emailError");
  const phoneCountry = form.querySelector<HTMLSelectElement>('[name="phone_country"]');
  const phoneInput = form.querySelector<HTMLInputElement>('[name="phone_number"]');
  const phoneError = document.getElementById("phoneError");
  const consentBox = form.querySelector<HTMLInputElement>('[name="marketing_consent"]');
  const consentError = document.getElementById("consentError");
  const submitButton = form.querySelector<HTMLButtonElement>('[type="submit"]');

  if (!emailInput || !phoneCountry || !phoneInput || !consentBox) return;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    emailError?.classList.remove("visible");
    phoneError?.classList.remove("visible");
    consentError?.classList.remove("visible");

    let hasError = false;

    if (!isValidEmail(emailInput.value)) {
      emailError?.classList.add("visible");
      emailInput.setAttribute("aria-invalid", "true");
      hasError = true;
    } else {
      emailInput.removeAttribute("aria-invalid");
    }

    if (!isValidPhoneDigits(phoneInput.value)) {
      phoneError?.classList.add("visible");
      phoneInput.setAttribute("aria-invalid", "true");
      hasError = true;
    } else {
      phoneInput.removeAttribute("aria-invalid");
    }

    if (!consentBox.checked) {
      consentError?.classList.add("visible");
      hasError = true;
    }

    if (hasError) return;

    const formData = new FormData(form);
    const payload: LeadPayload = {
      name: String(formData.get("name") || "").trim(),
      email: emailInput.value.trim(),
      phone: `${phoneCountry.value}${phoneInput.value.replace(/[\s().-]/g, "")}`,
      marketing_consent: consentBox.checked,
    };

    statusEl.className = "form-message";
    statusEl.textContent = "Sending…";
    if (submitButton) submitButton.disabled = true;

    try {
      const response = await fetch(apiUrl("/api/lead"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { ok?: boolean; error?: string };

      if (!response.ok || !result.ok) {
        throw new Error(result.error || "Could not send the inquiry.");
      }

      statusEl.className = "form-message";
      statusEl.textContent = "Thanks! Your inquiry has been sent.";
      form.reset();
    } catch (err) {
      statusEl.className = "form-message error";
      statusEl.textContent =
        err instanceof Error ? err.message : "Could not send the inquiry. Please try again.";
    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  });

  emailInput.addEventListener("invalid", () => {
    emailError?.classList.add("visible");
    emailInput.setAttribute("aria-invalid", "true");
  });
  emailInput.addEventListener("input", () => {
    emailError?.classList.remove("visible");
    emailInput.removeAttribute("aria-invalid");
  });
  phoneInput.addEventListener("invalid", () => {
    phoneError?.classList.add("visible");
    phoneInput.setAttribute("aria-invalid", "true");
  });
  phoneInput.addEventListener("input", () => {
    phoneError?.classList.remove("visible");
    phoneInput.removeAttribute("aria-invalid");
  });
}

