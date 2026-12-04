import { test, expect } from "@playwright/test";
import { loginWithLiveCredentials } from "./credentials.js";

test.describe("live dashboard", () => {
  test("shows dashboard cards with the account's live data", async ({ page }) => {
    await loginWithLiveCredentials(page);
    await expect(page).toHaveURL(/\/dashboard$/);

    await expect(page.getByTestId("dashboard-page")).toBeVisible();
    await expect(page.getByTestId("dashboard-people-card")).toBeVisible();
    await expect(page.getByTestId("dashboard-gifts-card")).toBeVisible();
    await expect(page.getByTestId("dashboard-all-gifts-card")).toBeVisible();
  });

  test("sends a signed-out visitor to the login page", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId("login-form")).toBeVisible();
  });

  test("opens the add-gift modal", async ({ page }) => {
    await loginWithLiveCredentials(page);
    await expect(page.getByTestId("dashboard-page")).toBeVisible();
    // The Add button is disabled while the dashboard loads from the (slow) live backend.
    // Playwright does not see that on a Carbon host element, so wait for loading to finish.
    await expect(page.getByTestId("dashboard-loading").locator("cds-inline-loading")).toHaveCount(0);
    await page.getByTestId("dashboard-gifts-add-button").click();

    await expect(page.getByTestId("gift-modal-name-input")).toBeVisible();
  });

  // Read-only: the dialogs are opened and closed, never submitted.
  test("closes the add-gift modal without saving", async ({ page }) => {
    await loginWithLiveCredentials(page);
    await expect(page.getByTestId("dashboard-loading").locator("cds-inline-loading")).toHaveCount(0);
    await page.getByTestId("dashboard-gifts-add-button").click();
    await page.getByTestId("gift-modal-close-button").click();

    await expect(page.getByTestId("gift-modal-dialog")).toHaveCount(0);
  });

  test("opens Add Person on the dashboard and cancels it", async ({ page }) => {
    await loginWithLiveCredentials(page);
    await expect(page.getByTestId("dashboard-loading").locator("cds-inline-loading")).toHaveCount(0);
    await page.getByTestId("dashboard-people-add-button").click();

    await expect(page.getByTestId("people-first-name-input")).toBeVisible();
    await expect(page).toHaveURL(/\/dashboard$/);
    await page.getByTestId("people-cancel-button").click();
    await expect(page.getByTestId("people-add-modal")).toHaveCount(0);
  });
});
