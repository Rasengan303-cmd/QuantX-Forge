import { apiUrl } from "./api";

export async function checkSession(): Promise<boolean> {
  try {
    const response = await fetch(apiUrl("/api/auth/me"), {
      credentials: "include",
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function requireSession(): Promise<boolean> {
  const ok = await checkSession();
  if (!ok) {
    window.location.href = "/admin";
  }
  return ok;
}

export async function logout(): Promise<void> {
  await fetch(apiUrl("/api/auth/logout"), {
    method: "POST",
    credentials: "include",
  });
  window.location.href = "/admin";
}

