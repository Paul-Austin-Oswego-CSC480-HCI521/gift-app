// Signed-in state. The login token is an HttpOnly cookie that page scripts cannot read; the app only
// keeps the userId in sessionStorage (src/auth/token-store.js). The mocked API accepts every request,
// so tests that are not about logging in can skip the login page by seeding that one key. To act
// signed in with an expired or rejected cookie, override an endpoint with { status: 401 }.
import { TEST_USER_ID } from "./api.js";

export async function signIn(page) {
  // Seed only once per tab. An init script runs on every navigation, so without the marker it would
  // sign the user back in right after the app logged them out.
  await page.addInitScript((userId) => {
    if (window.name === "e2e-signed-in") return;
    window.name = "e2e-signed-in";
    sessionStorage.setItem("userId", String(userId));
  }, TEST_USER_ID);
}
