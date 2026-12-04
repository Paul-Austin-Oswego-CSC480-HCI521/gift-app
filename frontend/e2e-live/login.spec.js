import { test, expect } from "@playwright/test";
import { loginWithLiveCredentials } from "./credentials.js";

test.describe("live login", () => {
  test("logs in with the shared account and reaches the live dashboard", async ({ page }) => {
    await loginWithLiveCredentials(page);

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByTestId("dashboard-page")).toBeVisible();
    await expect(page.getByTestId("dashboard-people-card")).toBeVisible();
  });

  test("shows an error for credentials that do not belong to an account", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("login-email-input").locator("input").fill(
      `live-e2e-${Date.now()}@example.invalid`,
    );
    await page.getByTestId("login-password-input").locator("input").fill("invalid-live-e2e-password");
    await page.getByTestId("login-submit-button").click();

    await expect(page.getByTestId("login-error-banner")).toContainText(
      "Incorrect email or password.",
    );
    await expect(page).toHaveURL(/\/$/);
  });

  test("keeps the user on login and flags empty fields", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("login-submit-button").click();

    await expect(page.getByTestId("login-email-input")).toHaveAttribute("invalid", "");
    await expect(page.getByTestId("login-password-input")).toHaveAttribute("invalid", "");
  });
});
