import { test, expect } from "@playwright/test";
import { loginWithLiveCredentials } from "./credentials.js";

test("shows upcoming dates from the live account", async ({ page }) => {
  await loginWithLiveCredentials(page);
  await page.goto("/upcoming-dates");

  await expect(page.getByTestId("upcoming-dates-heading")).toBeVisible();
  await expect(page.getByTestId("upcoming-dates-soon-metric")).toBeVisible();
  await expect(page.getByTestId("upcoming-dates-to-buy-metric")).toBeVisible();
  await expect(page.getByTestId("upcoming-dates-unplanned-metric")).toBeVisible();

  const rows = page.locator('[data-testid^="dates-row-"]');
  // count() does not wait, so first wait until the table shows a row or the empty banner.
  const emptyBanner = page.getByTestId("upcoming-dates-empty-banner");
  await rows.first().or(emptyBanner).waitFor();
  if (await rows.count()) {
    await expect(rows.first()).toBeVisible();
  } else {
    await expect(page.getByTestId("upcoming-dates-empty-banner")).toBeVisible();
  }
});
