const leadForm = document.querySelector("#lead-form");
const formStatus = document.querySelector("#form-status");

if (leadForm && formStatus) {
  leadForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const submitButton = leadForm.querySelector('[type="submit"]');
    const formData = new FormData(leadForm);
    const data = Object.fromEntries(formData.entries());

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

      formStatus.textContent = "Thanks! Your inquiry has been sent.";
      leadForm.reset();
    } catch (error) {
      formStatus.textContent =
        error.message || "Could not send the inquiry. Please try again.";
    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  });
}