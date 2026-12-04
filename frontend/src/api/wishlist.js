import { apiFetch } from "./client.js";
import { getUserId } from "../auth/token-store.js";

function wishlistPath() {
  const userId = getUserId();
  if (!/^\d+$/.test(userId ?? "")) {
    throw new Error("Please log in again to use your wish list.");
  }
  return `/user/${encodeURIComponent(userId)}/wished_items`;
}

export async function loadWishlist() {
  return (await apiFetch(wishlistPath())) ?? [];
}

export async function saveWishlistItem(item) {
  const path = wishlistPath();
  const editing = item.id != null;
  return apiFetch(editing ? `${path}/${encodeURIComponent(item.id)}` : path, {
    method: editing ? "PUT" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ giftName: item.giftName, value: item.value }),
  });
}
