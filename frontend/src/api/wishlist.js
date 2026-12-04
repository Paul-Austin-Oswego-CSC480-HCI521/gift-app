import { apiFetch } from "./client.js";
import { getUserId } from "../auth/token-store.js";
import { toGiftStatus, toStatusLabel } from "./gift-status.js";
import { postOnce } from "./idempotency.js";

// Wished items as the UI uses them: priority always set, status as a label.
const fromApi = (item) => ({ ...item, priority: item.priority || "Medium", status: toStatusLabel(item.status) });

function wishlistPath() {
  const userId = getUserId();
  if (!/^\d+$/.test(userId ?? "")) {
    throw new Error("Please log in again to use your wish list.");
  }
  return `/user/${encodeURIComponent(userId)}/wished_items`;
}

export async function loadWishlist() {
  return ((await apiFetch(wishlistPath())) ?? []).map(fromApi);
}

export async function saveWishlistItem(item) {
  const path = wishlistPath();
  const editing = item.id != null;
  const payload = {
    giftName: item.giftName,
    value: item.value,
    priority: item.priority || "Medium",
    status: toGiftStatus(item.status),
  };
  // PUT replaces the item, so priority and status must be sent every time.
  const saved = editing
    ? await apiFetch(`${path}/${encodeURIComponent(item.id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
    : await postOnce(path, payload);
  // A PUT answers with no body.
  return saved ? fromApi(saved) : saved;
}
