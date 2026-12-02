import "../app/boot-authed.js";
import { apiFetch } from "../api/client.js";
import "../components/gift-dashboard/gift-dashboard.js";
import "../components/shared/gift-modal/gift-modal.js";
import { getAccessToken, getUserId, clearAccessToken } from "../auth/token-store.js";
import { routes } from "../config/routes.js";

const dashboard = document.querySelector("gift-dashboard");
const addGiftModal = document.getElementById("add-gift-modal");

async function loadData() {
  dashboard.loading = true;
  dashboard.error = "";

  try {
    const userData = await apiFetch(`/user/${getUserId()}`, { token: getAccessToken() });
    dashboard.user = userData;

    addGiftModal.people = userData.people ?? [];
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
// and reverts if it fails; nothing is reported as saved until the server says so.
async function toggleGift(event) {
  const { gift, checked } = event.detail;
  const id = gift?.id;

  if (id == null) {
    dashboard.toggleError = "This gift has no id, so its status could not be saved.";
    return;
  }
  if (dashboard.pendingGiftIds.includes(id)) return;

  dashboard.toggleError = "";
  dashboard.pendingGiftIds = [...dashboard.pendingGiftIds, id];

  try {
    await apiFetch(
      `/user/${encodeURIComponent(getUserId())}/gift/${encodeURIComponent(id)}/status`,
      {
        method: "PUT",
        token: getAccessToken(),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage: checked ? "purchased" : "updated" }),
      }
    );
    await loadData();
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
}

dashboard.addEventListener("gift-toggle", toggleGift);
dashboard.addEventListener("add-gift", () => {
  addGiftModal.open = true;
});
dashboard.addEventListener("add-person", () => {
  window.location.assign(routes.people.path);
});
dashboard.addEventListener("add-date", () => {
  window.location.assign(routes.gifts.path);
});
dashboard.addEventListener("dashboard-reload", loadData);
addGiftModal.addEventListener("gift-added", loadData);

if (getAccessToken() && getUserId()) {
  loadData();
}