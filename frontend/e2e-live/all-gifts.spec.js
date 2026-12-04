import { test, expect } from "@playwright/test";
import { loginWithLiveCredentials } from "./credentials.js";

test("shows all gifts from the live account", async ({ page }) => {
  await loginWithLiveCredentials(page);
  await page.goto("/all-gifts");

  await expect(page.getByTestId("all-gifts-heading")).toBeVisible();
  await expect(page.getByTestId("all-gifts-soon-metric")).toBeVisible();
  await expect(page.getByTestId("all-gifts-to-buy-metric")).toBeVisible();
  await expect(page.getByTestId("all-gifts-unplanned-metric")).toBeVisible();

  const rows = page.locator('[data-testid^="dates-row-"]');
  // count() does not wait, so first wait until the table shows a row or the empty banner.
  const emptyBanner = page.getByTestId("all-gifts-empty-banner");
  await rows.first().or(emptyBanner).waitFor();
  if (await rows.count()) {
    await expect(rows.first()).toBeVisible();
  } else {
    await expect(page.getByTestId("all-gifts-empty-banner")).toBeVisible();
  }
});
