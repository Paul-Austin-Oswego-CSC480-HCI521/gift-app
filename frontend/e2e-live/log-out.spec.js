import { test, expect } from "@playwright/test";
import { loginWithLiveCredentials } from "./credentials.js";

test("logs the live test account out from the dashboard", async ({ page }) => {
  await loginWithLiveCredentials(page);
  await expect(page.getByTestId("dashboard-page")).toBeVisible();

  await expect(page.getByTestId("nav-header-logout-button")).toBeVisible();
  await page.getByTestId("nav-header-logout-button").click();
  await expect(page.getByTestId("login-form")).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});
