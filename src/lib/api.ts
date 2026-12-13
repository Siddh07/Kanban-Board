// ── API Abstraction Layer ─────────────────────────────────────
// Set VITE_API_URL in frontend/.env to your deployed GAS Web App URL.
// Deploy from: script.google.com → Deploy → New deployment → Web App
// Execute as: Me | Access: Anyone
// ─────────────────────────────────────────────────────────────

const API_URL = import.meta.env.VITE_API_URL;

export async function api(
  action: string,
  payload: Record<string, unknown> = {}
): Promise<Record<string, unknown>> {
  if (!API_URL) {
    throw new Error("API endpoint is not configured.");
  }

  const res = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain" }, // prevents CORS preflight with GAS
    body: JSON.stringify({ action, ...payload }),
    redirect: "follow", // required for GAS redirects
  });

  if (!res.ok) {
    throw new Error(`Request failed: HTTP ${res.status}`);
  }

  const data = await res.json();
  return data as Record<string, unknown>;
}
