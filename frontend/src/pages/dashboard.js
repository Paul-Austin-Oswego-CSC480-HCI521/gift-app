import "../app/boot-authed.js";
import { apiFetch } from "../api/client.js";
import "../components/gift-dashboard/gift-dashboard.js";
import "../components/gift-add-gift-modal/gift-add-gift-modal.js";
import "../components/shared/gift-add-person-modal/gift-add-person-modal.js";
import { createPerson } from "../api/people.js";
import { postOnce } from "../api/idempotency.js";
import { getUserId, clearAccessToken } from "../auth/token-store.js";
import { routes } from "../config/routes.js";
import "../components/gift-wishlist-table/gift-wishlist-table.js";
import { giftUpdatedMessage } from "../components/gift-all-gifts/all-gifts-model.js";
import { loadWishlist, saveWishlistItem } from "../api/wishlist.js";

const dashboard = document.querySelector("gift-dashboard");
const addGiftModal = document.getElementById("add-gift-modal");
const addItemModal = document.getElementById("add-item-modal");
const addPersonModal = document.getElementById("add-person-modal");

async function loadData() {
  dashboard.loading = true;
  dashboard.error = "";

  try {
    const userData = await apiFetch(`/user/${encodeURIComponent(getUserId())}`);
    dashboard.user = userData;

    addGiftModal.people = userData.people ?? [];
    await refreshWishlist();
  } catch (error) {
    if (error.status === 401) {
      clearAccessToken();
      window.location.replace("/");
      return;
    }
    dashboard.user = null;
    dashboard.error = error.message;
  } finally {
    dashboard.loading = false;
  }
}

// Saves a gift's purchased state through the existing status endpoint, then reloads so the list
// shows what the server stored. The checkbox stays checked and disabled while the PUT is pending
// and reverts if it fails; nothing is reported as saved until the server says so. Once it has, the
// page announces the update.
async function toggleGift(event) {
  const { gift, checked } = event.detail;
  const id = gift?.id;

  if (id == null) {
    dashboard.toggleError = "This gift has no id, so its status could not be saved.";
    return;
  }
  if (dashboard.pendingGiftIds.includes(id)) return;

  // Read before the reload, which replaces the people.
  const person = dashboard.user?.people?.find((p) => p.gifts?.some((g) => g.id === id));
  dashboard.toggleError = "";
  dashboard.success = "";
  dashboard.pendingGiftIds = [...dashboard.pendingGiftIds, id];

  try {
    await apiFetch(
      `/user/${encodeURIComponent(getUserId())}/gift/${encodeURIComponent(id)}/status`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage: checked ? "purchased" : "updated" }),
      }
    );
    await loadData();
    dashboard.successCard = "gifts";
    dashboard.success = giftUpdatedMessage(gift.name, person?.fullName, checked);
  } catch (error) {
    if (error.status === 401) {
      clearAccessToken();
      window.location.replace("/");
      return;
    }
    dashboard.toggleError = `Could not update "${gift.name}": ${error.message}`;
  } finally {
    dashboard.pendingGiftIds = dashboard.pendingGiftIds.filter((pending) => pending !== id);
  }

  // The disabled checkbox drops focus, and its row is gone once saved. Only restore focus if the
  // user has not moved it elsewhere, and not to another checkbox, where a key press would buy it.
  await dashboard.updateComplete;
  if (document.activeElement === document.body) await dashboard.focusAddButton("gifts");
}

// Saves from one of the Add dialogs. On failure the dialog stays open with the reason, so the user
// can retry; on success it closes, the dashboard reloads and focus returns to the button that
// opened it. Resolves true when saved.
const savingModals = new Set();

async function saveFromModal(modal, card, save, failure) {
  // The dialog sets saving before dispatching; this guards against a second event in flight.
  if (savingModals.has(modal)) return false;
  savingModals.add(modal);
  modal.saving = true;
  modal.error = "";

  try {
    await save();
  } catch (error) {
    if (error.status === 401) {
      clearAccessToken();
      window.location.replace("/");
      return false;
    }
    modal.error = `${failure}: ${error.message}`;
    return false;
  } finally {
    savingModals.delete(modal);
    modal.saving = false;
  }

  modal.open = false;
  await loadData();
  dashboard.focusAddButton(card);
  return true;
}

async function refreshWishlist() {
  try {
    dashboard.wishlist = await loadWishlist();
    dashboard.wishlistError = "";
  } catch (error) {
    if (error.status === 401) {
      clearAccessToken();
      window.location.replace("/");
      return;
    }
    dashboard.wishlist = [];
    dashboard.wishlistError = "Check your connection and reload the page.";
  }
}

async function addGift(event) {
  const { personId, gift } = event.detail;
  await saveFromModal(
    addGiftModal,
    "gifts",
    () => postOnce(`/user/${encodeURIComponent(getUserId())}/gift/person/${encodeURIComponent(personId)}`, gift),
    "Could not add gift"
  );
}

async function addPerson(event) {
  const { firstName, lastName } = event.detail;
  dashboard.success = "";
  const saved = await saveFromModal(
    addPersonModal,
    "people",
    () => createPerson(event.detail),
    `Could not add ${firstName} ${lastName}`
  );
  if (saved) {
    dashboard.successCard = "people";
    dashboard.success = `${firstName} ${lastName} was added.`;
  }
}

function openModal(modal) {
  modal.error = "";
  modal.open = true;
}

dashboard.addEventListener("gift-toggle", toggleGift);
dashboard.addEventListener("add-gift", () => openModal(addGiftModal));
dashboard.addEventListener("add-person", () => openModal(addPersonModal));
dashboard.addEventListener("person-select", (event) => {
  const personid = event.detail.person.id;
  window.location.assign(routes["people-profile"].path + '?personId=' + encodeURIComponent(personid));
});
dashboard.addEventListener("wishlist-select", () => {
  window.location.assign(routes.wishlist.path);
});
dashboard.addEventListener("add-item", () => addItemModal.openEditor());
addItemModal.addEventListener("editor-closed", () => dashboard.focusAddButton("wishlist"));
addItemModal.addEventListener("wishlist-save", async event => {
  if (addItemModal.saving) return;
  addItemModal.saving = true;
  addItemModal.saveError = "";
  try {
    await saveWishlistItem(event.detail);
  } catch (error) {
    if (error.status === 401) {
      clearAccessToken();
      window.location.replace("/");
    } else {
      addItemModal.saveError = "Could not add item: " + error.message;
    }
    return;
  } finally {
    addItemModal.saving = false;
  }
  addItemModal.closeEditor();
  await refreshWishlist();
});
dashboard.addEventListener("dashboard-reload", loadData);
addGiftModal.addEventListener("gift-submit", addGift);
addGiftModal.addEventListener("modal-closed", () => dashboard.focusAddButton("gifts"));
addPersonModal.addEventListener("person-submit", addPerson);
addPersonModal.addEventListener("modal-closed", () => dashboard.focusAddButton("people"));

if (getUserId()) {
  loadData();
}
