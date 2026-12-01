// Shared helpers for page-script tests: the page's I/O modules are mocked so the real component and
// the real page handler run together without a network or a login.
import { vi } from "vitest";

export function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

export function httpError(status) {
  const error = new Error(`API request failed: ${status}`);
  error.status = status;
  return error;
}

// Re-importing a page re-evaluates its components too, and a custom element name can only be
// registered once per document, so later registrations of an existing name are skipped.
const nativeDefine = customElements.define.bind(customElements);
customElements.define = (name, ...rest) => {
  if (!customElements.get(name)) nativeDefine(name, ...rest);
};

// Mocks boot-authed, the API client and the token store, then imports the page script fresh.
export async function loadPage(script, { apiFetch, bodyHtml }) {
  vi.resetModules();
  vi.doMock("../app/boot-authed.js", () => ({}));
  vi.doMock("../api/client.js", () => ({ apiFetch }));
  const clearAccessToken = vi.fn();
  vi.doMock("../auth/token-store.js", () => ({
    getAccessToken: () => "token",
    getUserId: () => "1",
    clearAccessToken,
  }));
  document.body.innerHTML = bodyHtml;
  await import(/* @vite-ignore */ script);
  return { clearAccessToken };
}

export const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
