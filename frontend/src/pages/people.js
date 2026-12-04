// People page: loads the signed-in user's people into <gift-people> and saves new ones.
import "../app/boot-authed.js";
import { apiFetch } from "../api/client.js";
import { createPerson } from "../api/people.js";
import "../components/gift-people/gift-people.js";
import {
  getUserId,
  clearAccessToken,
} from "../auth/token-store.js";

const peoplePage = document.querySelector("gift-people");
let saveInFlight = false;

async function loadPeople() {
  peoplePage.loading = true;
  peoplePage.error = "";
  peoplePage.loadFailed = false;

  try {
    const data = await apiFetch(`/user/${encodeURIComponent(getUserId())}/person`);

    peoplePage.people = data;
  } catch (error) {
    if (error.status === 401) {
      clearAccessToken();
      window.location.replace("/");
      return;
    }

    peoplePage.error = `Could not load your people: ${error.message}`;
    peoplePage.loadFailed = true;
  } finally {
    peoplePage.loading = false;
  }
}

async function addPerson(event) {
  const { firstName, lastName, email } = event.detail;

  // The component sets saving before dispatching; this guards against a second event in flight.
  if (saveInFlight) return;
  saveInFlight = true;
  peoplePage.saving = true;
  peoplePage.saveError = "";
  peoplePage.success = "";

  let saved = false;
  try {
    await createPerson({ firstName, lastName, email });
    saved = true;
  } catch (error) {
    if (error.status === 401) {
      clearAccessToken();
      window.location.replace("/");
      return;
    }

    // Keep the dialog open (and the existing cards) so the user can retry.
    peoplePage.saveError = `Could not add ${firstName} ${lastName}: ${error.message}`;
  } finally {
    saveInFlight = false;
    peoplePage.saving = false;
  }

  if (saved) {
    peoplePage.closeForm();
    peoplePage.success = `${firstName} ${lastName} was added.`;
    await loadPeople();
  }
}

peoplePage.addEventListener("person-submit", addPerson);
peoplePage.addEventListener("people-reload", loadPeople);

if (getUserId()) {
  loadPeople();
}
