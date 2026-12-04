import { test, expect } from "@playwright/test";
import { loginWithLiveCredentials } from "./credentials.js";

test("dashboard View all links open the live People and All Gifts pages", async ({ page }) => {
  await loginWithLiveCredentials(page);
  await expect(page.getByTestId("dashboard-page")).toBeVisible();

  await expect(page.getByTestId("dashboard-people-view-all-link")).toBeVisible();
  await page.getByTestId("dashboard-people-view-all-link").click();
  await expect(page.getByTestId("people-heading")).toBeVisible();

  await page.getByTestId("side-nav-dashboard-link").click();
  await expect(page.getByTestId("dashboard-page")).toBeVisible();
  await expect(page.getByTestId("dashboard-all-gifts-view-all-link")).toBeVisible();
  await page.getByTestId("dashboard-all-gifts-view-all-link").click();
  await expect(page.getByTestId("all-gifts-heading")).toBeVisible();
});
