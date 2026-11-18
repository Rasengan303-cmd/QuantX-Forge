import { apiUrl } from "../lib/api";
import { checkSession } from "../lib/auth";

export async function initAdminLogin(): Promise<void> {
  if (await checkSession()) {
    window.location.href = "/admin/dashboard";
    return;
  }

  const form = document.getElementById("loginForm") as HTMLFormElement | null;
  const errorEl = document.getElementById("error");
  if (!form || !errorEl) return;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector<HTMLButtonElement>("button[type='submit']");
    if (button) button.disabled = true;
    errorEl.textContent = "";

    try {
      const payload = Object.fromEntries(new FormData(form).entries());
      const response = await fetch(apiUrl("/api/auth/login"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok) {
        throw new Error(result.error || "Unable to sign in.");
      }
      window.location.href = "/admin/dashboard";
    } catch (err) {
      errorEl.textContent = err instanceof Error ? err.message : "Unable to sign in.";
    } finally {
      if (button) button.disabled = false;
    }
  });
}

