export async function checkSession() { const response = await fetch("/api/auth/me", { credentials: "same-origin" }); return response.ok; }
export function requireSession() { return checkSession().then((ok) => { if (!ok) location.href = "/admin/"; return ok; }); }
export async function logout() { await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" }); location.href = "/admin/"; }
