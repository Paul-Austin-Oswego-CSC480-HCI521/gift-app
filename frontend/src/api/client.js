const API_BASE_URL = "/api";

export async function apiFetch(path, options = {}) {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: "same-origin",
  });
  if (!response.ok) {
    const error = new Error(`API request to ${path} failed: ${response.status}`);
    error.status = response.status;
    throw error;
  }
  if (typeof response.text === "function") {
      const text = await response.text();
      return text ? JSON.parse(text) : null;
    }

    return typeof response.json === "function" ? response.json() : null;
}
