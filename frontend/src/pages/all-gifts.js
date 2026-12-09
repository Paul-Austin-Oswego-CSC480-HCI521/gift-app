// All Gifts page: loads the signed-in user's people into <gift-all-gifts> as date rows, and saves
// edits made in <gift-edit-gift-modal>.
import "../app/boot-authed.js";
import { apiFetch } from "../api/client.js";
import "../components/gift-all-gifts/gift-all-gifts.js";
import "../components/gift-edit-gift-modal/gift-edit-gift-modal.js";
import {
  buildDateRows,
  buildGiftUpdate,
  findGift,
  giftUpdatedMessage,
  statusChoice,
} from "../components/gift-all-gifts/all-gifts-model.js";
import { getUserId, clearAccessToken } from "../auth/token-store.js";

const page = document.querySelector("gift-all-gifts");
const editModal = document.querySelector("gift-edit-gift-modal");

let people = [];
let editing = null; // { rowId, gift }: the stored gift behind the open dialog
let saving = false;

function signOutOn401(error) {
  if (error.status !== 401) return false;
  clearAccessToken();
  window.location.replace("/");
  return true;
}

async function loadDates() {
  page.loading = true;
  page.error = "";

  try {
    people = await apiFetch(`/user/${encodeURIComponent(getUserId())}/person`);
    page.dates = buildDateRows(people);
  } catch (error) {
    if (signOutOn401(error)) return;
    page.dates = [];
    page.error = error.message;
  } finally {
    page.loading = false;
  }
}

function openEditor(event) {
  const rowId = event.detail.id;
  const found = findGift(people, rowId);
  if (!found) return;

  editing = { rowId, gift: found.gift };
  editModal.gift = found.gift;
  editModal.personName = found.person.fullName;
  editModal.error = "";
  // Cleared here so that saving the same gift twice is announced both times.
  page.success = "";
  editModal.open = true;
}

// On failure the dialog stays open with the reason; on success it closes, the list reloads, focus
// returns to the row's pencil and the page announces the update.
async function saveGift(event) {
  if (saving || !editing) return;
  const { rowId, gift } = editing;
  saving = true;
  editModal.saving = true;
  editModal.error = "";

  const update = buildGiftUpdate(gift, event.detail);
  try {
    await apiFetch(`/user/${encodeURIComponent(getUserId())}/gift/${encodeURIComponent(gift.id)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(update),
    });
  } catch (error) {
    if (signOutOn401(error)) return;
    editModal.error = `Could not save changes: ${error.message}`;
    return;
  } finally {
    saving = false;
    editModal.saving = false;
  }

  editModal.open = false;
  await loadDates();
  await page.focusEdit(rowId);
  const markedPurchased = statusChoice(gift) !== "purchased" && statusChoice(update) === "purchased";
  page.success = giftUpdatedMessage(update.name, editModal.personName, markedPurchased);
}

page.addEventListener("date-edit", openEditor);
editModal.addEventListener("gift-edit-submit", saveGift);
editModal.addEventListener("modal-closed", () => page.focusEdit(editing.rowId));

if (getUserId()) {
  loadDates();
}
