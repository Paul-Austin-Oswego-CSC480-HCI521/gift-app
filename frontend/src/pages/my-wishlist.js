import "../app/boot-authed.js";
import "../components/gift-my-wishlist/gift-my-wishlist.js";
import { loadWishlist, saveWishlistItem } from "../api/wishlist.js";
import { loadPreferences } from "../api/preferences.js";
import { clearAccessToken } from "../auth/token-store.js";

const table = document.querySelector("gift-my-wishlist");
// The backend does not store the added date yet, so it lasts only for this page session.
const metadata = new Map();
const decorate = items => items.map(item => ({ ...item, ...metadata.get(item.id) }));

async function load() {
  table.loading = true;
  try { table.items = decorate(await loadWishlist()); table.error = ""; }
  catch { table.error = "Check your connection and reload the page. You may need to log in again."; }
  finally { table.loading = false; }
}

// Loaded apart from the list, so one failing does not blank the other.
async function showPreferences() {
  table.preferencesLoading = true;
  try { table.preferences = await loadPreferences(); table.preferencesError = ""; }
  catch (error) {
    if (error.status === 401) { clearAccessToken(); window.location.replace("/"); return; }
    table.preferencesError = "Check your connection and reload the page.";
  }
  finally { table.preferencesLoading = false; }
}

table.addEventListener("wishlist-save", async event => {
  if (table.saving) return;
  table.saving = true; table.saveError = ""; table.saveSuccess = "";
  const item = event.detail;
  let id;
  try {
    const saved = await saveWishlistItem(item);
    id = item.id ?? saved?.id;
    if (id != null) {
      metadata.set(id, { added: item.added });
      const updated = { ...item, ...saved, id };
      table.items = item.id != null ? table.items.map(row => row.id === id ? updated : row) : [...table.items, updated];
    }
  } catch {
    // The editor stays open so the user can retry.
    table.saveError = "Your item was not saved. Check your connection and try again.";
    table.saving = false;
    return;
  }
  // closeEditor() ignores calls while saving, so clear the flag first and wait for it to reach the table.
  table.saving = false;
  await table.closeEditor();
  table.saveSuccess = `"${item.giftName}" was saved with ${item.priority} priority.`;
  if (id == null) await load();
});
load();
showPreferences();
