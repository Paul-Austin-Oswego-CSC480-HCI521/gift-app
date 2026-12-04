import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

function mockFetchOnce(response) {
  global.fetch = vi.fn().mockResolvedValue(response);
  return global.fetch;
}

describe("apiFetch", () => {
  let apiFetch;

  beforeEach(async () => {
    vi.stubEnv("VITE_API_BASE_URL", "http://localhost:9080/gift-app/api");
    vi.resetModules();
    ({ apiFetch } = await import("./client.js"));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    delete global.fetch;
  });

  it("returns parsed JSON on a successful response", async () => {
    const fetchMock = mockFetchOnce({
      ok: true,
      status: 200,
      json: async () => ({ id: 1, name: "Alex" }),
    });

    const result = await apiFetch("/user/1");

    expect(result).toEqual({ id: 1, name: "Alex" });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/user/1",
      expect.objectContaining({ headers: expect.any(Headers) }),
    );
  });

  it("returns an empty parsed body when the response has no content", async () => {
    mockFetchOnce({
      ok: true,
      status: 204,
      json: async () => null,
    });

    const result = await apiFetch("/user");

    expect(result).toBeNull();
  });

  it("throws with the path and status when the response is not ok", async () => {
    mockFetchOnce({
      ok: false,
      status: 404,
      json: async () => ({ error: "not found" }),
    });

    await expect(apiFetch("/user/missing")).rejects.toThrow(
      "API request to /user/missing failed: 404",
    );
  });

  it("uses same-origin cookie credentials without adding a bearer header", async () => {
    const fetchMock = mockFetchOnce({ ok: true, status: 200, json: async () => ({}) });

    await apiFetch("/ping");

    const [, options] = fetchMock.mock.calls[0];
    expect(options.credentials).toBe("same-origin");
    expect(options.headers.get("Accept")).toBe("application/json");
    expect(options.headers.get("Authorization")).toBeNull();
  });

  it("does not turn a legacy token option into an Authorization header", async () => {
    const fetchMock = mockFetchOnce({ ok: true, status: 200, json: async () => ({}) });

    await apiFetch("/user", { token: "abc123" });

    const [, options] = fetchMock.mock.calls[0];
    expect(options.headers.get("Authorization")).toBeNull();
  });

  it("attaches the HTTP status to the thrown error", async () => {
    mockFetchOnce({ ok: false, status: 401, json: async () => ({}) });

    await expect(apiFetch("/auth/login")).rejects.toMatchObject({ status: 401 });
  });

  it("forwards method and body options to fetch", async () => {
    const fetchMock = mockFetchOnce({ ok: true, status: 201, json: async () => ({ id: 2 }) });

    await apiFetch("/user", { method: "POST", body: JSON.stringify({ name: "Sam" }) });

    const [, options] = fetchMock.mock.calls[0];
    expect(options.method).toBe("POST");
    expect(options.body).toBe(JSON.stringify({ name: "Sam" }));
  });
});
