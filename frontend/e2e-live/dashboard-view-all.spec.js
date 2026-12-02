import { test, expect } from "@playwright/test";
import { loginWithLiveCredentials } from "./credentials.js";

test("dashboard View all links open the live People and Upcoming Dates pages", async ({ page }) => {
  await loginWithLiveCredentials(page);
  await expect(page.getByTestId("dashboard-page")).toBeVisible();

  await expect(page.getByRole("link", { name: "View all People" })).toBeVisible();
  await page.getByRole("link", { name: "View all People" }).click();
  await expect(page.getByTestId("people-heading")).toBeVisible();

  await page.getByRole("link", { name: "Dashboard" }).click();
  await expect(page.getByTestId("dashboard-page")).toBeVisible();
  await expect(page.getByRole("link", { name: "View all Upcoming Dates" })).toBeVisible();
  await page.getByRole("link", { name: "View all Upcoming Dates" }).click();
  await expect(page.getByTestId("upcoming-dates-heading")).toBeVisible();
});
