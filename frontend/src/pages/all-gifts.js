// All Gifts page: loads the signed-in user's people into <gift-all-gifts> as date rows.
import "../app/boot-authed.js";
import { apiFetch } from "../api/client.js";
import "../components/gift-all-gifts/gift-all-gifts.js";
import { buildDateRows } from "../components/gift-all-gifts/all-gifts-model.js";
import { getAccessToken, getUserId, clearAccessToken } from "../auth/token-store.js";

const page = document.querySelector("gift-all-gifts");

async function loadDates() {
  page.loading = true;
  page.error = "";

  try {
    const people = await apiFetch(`/user/${getUserId()}/person`, { token: getAccessToken() });
    page.dates = buildDateRows(people);
  } catch (error) {
    if (error.status === 401) {
      clearAccessToken();
      window.location.replace("/");
      return;
    }
    page.dates = [];
    page.error = error.message;
  } finally {
    page.loading = false;
  }
}

if (getAccessToken() && getUserId()) {
  loadDates();
}
