// Real login followed by an invalid client-held token. The protected request then reaches the
// real backend, which must return 401 before the app sends the user back to login.
import { test, expect } from "@playwright/test";
import { loginWithLiveCredentials } from "./credentials.js";

async function loginAndInvalidateSession(page) {
  await loginWithLiveCredentials(page);
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByTestId("dashboard-page")).toBeVisible();
  await page.evaluate(() => sessionStorage.setItem("accessToken", "invalid-live-test-token"));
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
        response.url().includes("/gift-app/api/") &&
        new URL(response.url()).pathname.includes("/user/") &&
        response.status() === 401,
    );
    await page.goto(path);
    await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
    await unauthorizedResponse;
  });
}
