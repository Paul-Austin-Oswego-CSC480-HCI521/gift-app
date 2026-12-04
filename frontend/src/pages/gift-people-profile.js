
import "../app/boot-authed.js";
import "../components/gift-people-profile/gift-people-profile.js";
import { apiFetch } from "../api/client.js";
import { toGiftStatus } from "../api/gift-status.js";
import { postOnce } from "../api/idempotency.js";
import {
  getUserId,
  clearAccessToken,
} from "../auth/token-store.js";

const profile = document.querySelector("gift-people-profile");

const personId = new URLSearchParams(
  window.location.search
).get("personId");

async function handleGiftSave(event) {
  // The table is inside the profile's shadow root, so the event is retargeted to the profile
  // host; the host forwards saving/saveError to the table and delegates closeEditor().
  const table = profile;
  const gift = event.detail;

  if (!personId || !/^\d+$/.test(personId)) {
    table.saveError = "No valid person was selected.";
    return;
  }

  if (table.saving) return;

  table.saving = true;
  table.saveError = "";
  table.saveSuccess = "";

  try {
    await postOnce(
      `/user/${encodeURIComponent(getUserId())}/gift/person/${encodeURIComponent(personId)}`,
      {
        name: gift.giftName,
        type: "gift",
        link: "",
        quantity: 1,
        price: Number(gift.value),
        status: toGiftStatus(gift.status),
      }
    );
  } catch (error) {
    // The editor stays open so the user can retry.
    table.saveError =
      `Could not add gift: ${error.message}`;
    table.saving = false;
    return;
  }

  // closeEditor() ignores calls while saving, so clear the flag first.
  table.saving = false;
  await table.closeEditor();
  table.saveSuccess = `"${gift.giftName}" was added to the list.`;
  await loadProfile();
}

async function handlePersonDelete() {
  if (profile.deleting) return;

  profile.deleting = true;
  profile.deleteError = "";

  try {
    await apiFetch(
      `/user/${encodeURIComponent(getUserId())}/person/${encodeURIComponent(personId)}`,
      { method: "DELETE" }
    );
  } catch (error) {
    if (error.status === 401) {
      clearAccessToken();
      window.location.replace("/");
      return;
    }
    // A 404 means the person is already gone, which is what was asked for.
    if (error.status !== 404) {
      profile.deleteError = `Could not delete this person: ${error.message}`;
      profile.deleting = false;
      return;
    }
  }

  window.location.assign("/people");
}
async function loadProfile() {
  if (!personId || !/^\d+$/.test(personId)) {
    profile.loading = false;
    profile.error =
      "No valid person was selected. Please return to People.";
    return;
  }

  try {
    const userId = getUserId();
    if (!userId) return;

    profile.person = await apiFetch(
      `/user/${encodeURIComponent(userId)}/person/${encodeURIComponent(personId)}`
    );

    profile.error = "";
  } catch (error) {
    if (error.status === 401) {
      clearAccessToken();
      window.location.replace("/");
      return;
    }

    profile.error =
      error.status === 404
        ? "This person was not found."
        : "Could not load this person's profile. Please try again.";
  } finally {
    profile.loading = false;
  }
}

profile.addEventListener("wishlist-save", handleGiftSave);
profile.addEventListener("person-delete", handlePersonDelete);

loadProfile();
