import { test, expect } from "@playwright/test";
import { loginWithLiveCredentials } from "./credentials.js";

test("logs the live test account out from the dashboard", async ({ page }) => {
  await loginWithLiveCredentials(page);
  await expect(page.getByTestId("dashboard-page")).toBeVisible();

  await expect(page.getByRole("button", { name: "Log out" })).toBeVisible();
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});
