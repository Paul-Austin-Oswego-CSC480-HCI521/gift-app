// Real login, then the login cookie is replaced with a value the backend cannot verify. The
// protected request reaches the real backend, which must return 401 before the app sends the user
// back to login.
import { test, expect } from "@playwright/test";
import { authCookie, loginWithLiveCredentials } from "./credentials.js";

async function loginAndInvalidateSession(page) {
  await loginWithLiveCredentials(page);
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByTestId("dashboard-page")).toBeVisible();
  // Page scripts cannot touch an HttpOnly cookie, but the browser context can.
  const cookie = await authCookie(page);
  expect(cookie, "login must set the cookie").toBeDefined();
  await page.context().addCookies([{ ...cookie, value: "invalid-live-test-token" }]);
}

for (const { name, path } of [
  { name: "Dashboard", path: "/dashboard" },
  { name: "People", path: "/people" },
  { name: "Upcoming Dates", path: "/upcoming-dates" },
  { name: "Full Preferences", path: "/full-preferences" },
]) {
  test(`${name} returns to login when the live backend rejects the session`, async ({ page }) => {
    await loginAndInvalidateSession(page);

    const unauthorizedResponse = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname.startsWith("/api/user/") &&
        response.status() === 401,
    );
    await page.goto(path);
    await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
    await unauthorizedResponse;
  });
}
