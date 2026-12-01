import { apiFetch } from "../api/client.js";
import { clearAccessToken, getUserId } from "./token-store.js";

const LOGIN_URL = "/";

const userId = getUserId();

if (!userId) {
  window.location.replace(LOGIN_URL);
} else {
  // The backend validates the HttpOnly cookie on this protected request.
  void apiFetch(`/user/${encodeURIComponent(userId)}/person`).catch((error) => {
    if (error.status === 401 || error.status === 403) {
      clearAccessToken();
      window.location.replace(LOGIN_URL);
    }
  });
}
