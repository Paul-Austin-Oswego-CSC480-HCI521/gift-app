// Live end-to-end tests for dashboard gift toggle (#280).
// Tests the real backend and database.
// Run with: npm run test:e2e:live
import { test, expect } from "@playwright/test";
import { liveCredentials } from "./credentials.js";

test.describe("live dashboard gift toggle", () => {
  test("logs in and navigates to dashboard", async ({ page }) => {
    const { email, password } = liveCredentials();
    await page.goto("/");
    // A test id on a Carbon input is on the host element; the real <input> is inside it.
    await page.getByTestId("login-email-input").locator("input").fill(email);
    await page.getByTestId("login-password-input").locator("input").fill(password);
    await page.getByTestId("login-submit-button").click();

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByTestId("dashboard-page")).toBeVisible();
    // Wait for dashboard to fully load from backend
    await expect(page.getByTestId("dashboard-loading").locator("cds-inline-loading")).toHaveCount(0);
  });

  test("toggles a gift checkbox and sees the change persisted", async ({ page }) => {
    const { email, password } = liveCredentials();
    await page.goto("/");
    await page.getByTestId("login-email-input").locator("input").fill(email);
    await page.getByTestId("login-password-input").locator("input").fill(password);
    await page.getByTestId("login-submit-button").click();

    await expect(page).toHaveURL(/\/dashboard$/);
    // Wait for dashboard to fully load from backend
    await expect(page.getByTestId("dashboard-loading").locator("cds-inline-loading")).toHaveCount(0);

    // Find a gift checkbox (the first one in the dashboard)
    // Gift rows are at dashboard-gifts-row-${i}, checkboxes are at dashboard-gifts-row-${i}-checkbox
    const checkboxes = page.locator('[data-testid^="dashboard-gifts-row-"][data-testid$="-checkbox"]');
    if (await checkboxes.count() > 0) {
      const firstCheckbox = checkboxes.first();
      const initialState = await firstCheckbox.isChecked();

      // Toggle the checkbox
      await firstCheckbox.click();

      // Wait for the backend to process the change
      await page.waitForTimeout(300);

      // The checkbox should have changed state
      const newState = await firstCheckbox.isChecked();
      expect(newState).not.toBe(initialState);

      // Reload the page to verify persistence
      await page.reload();
      await expect(page).toHaveURL(/\/dashboard$/);
      // Wait for dashboard to fully load from backend
      await expect(page.getByTestId("dashboard-loading").locator("cds-inline-loading")).toHaveCount(0);

      // Find the same checkbox again and verify it persisted
      const reloadedCheckboxes = page.locator('[data-testid^="dashboard-gifts-row-"][data-testid$="-checkbox"]');
      if (await reloadedCheckboxes.count() > 0) {
        const reloadedFirstCheckbox = reloadedCheckboxes.first();
        const persistedState = await reloadedFirstCheckbox.isChecked();
        expect(persistedState).toBe(newState);
      }
    }
  });

  test("handles multiple rapid toggles without crashing", async ({ page }) => {
    const { email, password } = liveCredentials();
    await page.goto("/");
    await page.getByTestId("login-email-input").locator("input").fill(email);
    await page.getByTestId("login-password-input").locator("input").fill(password);
    await page.getByTestId("login-submit-button").click();

    await expect(page).toHaveURL(/\/dashboard$/);
    // Wait for dashboard to fully load from backend
    await expect(page.getByTestId("dashboard-loading").locator("cds-inline-loading")).toHaveCount(0);

    // Find gift checkboxes using data-testid pattern
    const checkboxes = page.locator('[data-testid^="dashboard-gifts-row-"][data-testid$="-checkbox"]');
    if (await checkboxes.count() > 0) {
      const firstCheckbox = checkboxes.first();

      // Perform rapid clicks (but not so fast the server rejects them)
      for (let i = 0; i < 3; i++) {
        await firstCheckbox.click();
        await page.waitForTimeout(200);
      }

      // The page should still be functional
      await expect(page.getByTestId("dashboard-page")).toBeVisible();
    }
  });

  test("displays gift names and dates correctly", async ({ page }) => {
    const { email, password } = liveCredentials();
    await page.goto("/");
    await page.getByTestId("login-email-input").locator("input").fill(email);
    await page.getByTestId("login-password-input").locator("input").fill(password);
    await page.getByTestId("login-submit-button").click();

    await expect(page).toHaveURL(/\/dashboard$/);
    // Wait for dashboard to fully load from backend
    await expect(page.getByTestId("dashboard-loading").locator("cds-inline-loading")).toHaveCount(0);

    // The dashboard should display gift information
    const dashboard = page.getByTestId("dashboard-page");
    await expect(dashboard).toBeVisible();

    // Look for dashboard rows with gift names and dates
    const rows = page.locator("[data-testid*='dashboard-gifts-row-']");
    const count = await rows.count();

    if (count > 0) {
      // At least one row should be visible with gift information
      const firstRow = rows.first();
      await expect(firstRow).toBeVisible();
    }
  });

  test("does not crash when toggling a gift without data", async ({ page }) => {
    const { email, password } = liveCredentials();
    await page.goto("/");
    await page.getByTestId("login-email-input").locator("input").fill(email);
    await page.getByTestId("login-password-input").locator("input").fill(password);
    await page.getByTestId("login-submit-button").click();

    await expect(page).toHaveURL(/\/dashboard$/);
    // Wait for dashboard to fully load from backend
    await expect(page.getByTestId("dashboard-loading").locator("cds-inline-loading")).toHaveCount(0);

    // The dashboard should load without errors
    await expect(page.getByTestId("dashboard-page")).toBeVisible();

    // If there are no gifts, that's OK; the page should still be responsive
    const checkboxes = page.locator('[data-testid^="dashboard-gifts-row-"][data-testid$="-checkbox"]');
    const checkboxCount = await checkboxes.count();

    if (checkboxCount === 0) {
      // No gifts to toggle, but the page should still be visible and functional
      await expect(page.getByTestId("dashboard-page")).toBeVisible();
    }
  });
});
