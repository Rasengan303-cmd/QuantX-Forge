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
  leadForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const submitButton = leadForm.querySelector('[type="submit"]');
    const emailInput = leadForm.querySelector('[name="contact"]');
    const consentBox = leadForm.querySelector('[name="marketing_consent"]');
    const emailError = document.getElementById("emailError");
    const consentError = document.getElementById("consentError");

    // Reset errors
    emailError.classList.remove("visible");
    consentError.classList.remove("visible");

    // Email regex — requires standard format (user@domain.tld)
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    let hasError = false;

    if (!emailRegex.test(emailInput.value.trim())) {
      emailError.classList.add("visible");
      hasError = true;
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
}