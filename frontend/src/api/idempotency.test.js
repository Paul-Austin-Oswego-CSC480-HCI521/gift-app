import { beforeEach, expect, it, vi } from "vitest";
import { postOnce } from "./idempotency.js";
import { apiFetch } from "./client.js";

vi.mock("./client.js", () => ({ apiFetch: vi.fn() }));
beforeEach(() => vi.resetAllMocks());

const keys = () => apiFetch.mock.calls.map(([, options]) => options.headers["Idempotency-Key"]);

it("posts JSON with a key and returns the response", async () => {
  apiFetch.mockResolvedValue({ id: 1 });
  expect(await postOnce("/things", { name: "a" })).toEqual({ id: 1 });
  expect(apiFetch).toHaveBeenCalledWith("/things", expect.objectContaining({ method: "POST", body: '{"name":"a"}' }));
  expect(keys()[0]).toBeTruthy();
});

it("reuses the key when the same request is retried after a failure", async () => {
  apiFetch.mockRejectedValueOnce(new Error("network")).mockResolvedValue(null);
  await expect(postOnce("/retry", { name: "a" })).rejects.toThrow("network");
  await postOnce("/retry", { name: "a" });
  expect(keys()[1]).toBe(keys()[0]);
});

it("uses a new key for a changed request, another path, or a second save after success", async () => {
  apiFetch.mockRejectedValueOnce(new Error("network")).mockResolvedValue(null);
  await expect(postOnce("/edit", { name: "a" })).rejects.toThrow();
  await postOnce("/edit", { name: "b" });
  await postOnce("/other", { name: "a" });
  await postOnce("/edit", { name: "b" });
  expect(new Set(keys()).size).toBe(4);
});
