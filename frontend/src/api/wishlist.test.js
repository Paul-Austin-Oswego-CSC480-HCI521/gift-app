import { beforeEach, expect, it, vi } from "vitest";
import { loadWishlist, saveWishlistItem } from "./wishlist.js";
import { apiFetch } from "./client.js";
import { getUserId } from "../auth/token-store.js";
vi.mock("./client.js", () => ({ apiFetch: vi.fn() }));
vi.mock("../auth/token-store.js", () => ({ getUserId: vi.fn() }));
beforeEach(() => { vi.resetAllMocks(); getUserId.mockReturnValue("42"); });
it("loads the signed-in user's list", async () => {
  apiFetch.mockResolvedValue([{ id: 1 }]);
  expect(await loadWishlist()).toEqual([{ id: 1, priority: "Medium", status: "Wanted" }]);
  expect(apiFetch).toHaveBeenCalledWith("/user/42/wished_items");
});
const sentBody = () => JSON.parse(apiFetch.mock.lastCall[1].body);

it("posts only backend-supported fields, with priority and status, and uses PUT for edits", async () => {
  const item = { giftName: "Game", value: "12.50", priority: "High", status: "Received", added: "2026-10-27" };
  const expected = { giftName: "Game", value: "12.50", priority: "High", status: { stage: "purchased" } };
  await saveWishlistItem(item);
  expect(apiFetch).toHaveBeenLastCalledWith("/user/42/wished_items", expect.objectContaining({ method: "POST" }));
  expect(sentBody()).toEqual(expected);
  await saveWishlistItem({ ...item, id: 9 });
  expect(apiFetch).toHaveBeenLastCalledWith("/user/42/wished_items/9", expect.objectContaining({ method: "PUT" }));
  expect(sentBody()).toEqual(expected);
});

it("never sends an empty priority", async () => {
  await saveWishlistItem({ giftName: "Game", value: "1", priority: "" });
  expect(sentBody().priority).toBe("Medium");
});

it("turns stored items and save responses into UI labels", async () => {
  apiFetch.mockResolvedValueOnce([{ id: 1, status: { stage: "purchased" }, priority: "Low" }, { id: 2 }]);
  expect(await loadWishlist()).toEqual([
    { id: 1, status: "Received", priority: "Low" },
    { id: 2, status: "Wanted", priority: "Medium" },
  ]);
  apiFetch.mockResolvedValueOnce({ id: 3, status: { stage: "updated" }, priority: "High" });
  expect(await saveWishlistItem({ giftName: "Game", value: "1" })).toEqual({ id: 3, status: "Wanted", priority: "High" });
});
it("does not request a hardcoded user when the session is missing or malformed", async () => {
  for (const value of [null, "bad-id", "../other"]) {
    getUserId.mockReturnValue(value);
    await expect(loadWishlist()).rejects.toThrow("log in again");
  }
  expect(apiFetch).not.toHaveBeenCalled();
});
