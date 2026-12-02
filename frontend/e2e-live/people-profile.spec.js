import { test, expect } from "@playwright/test";
import { loginWithLiveCredentials } from "./credentials.js";

test("opens and filters a live person's gift list", async ({ page }) => {
  await loginWithLiveCredentials(page);
  await page.goto("/people");

  const people = page.locator('gift-tile[data-testid^="people-tile-"]');
  if (!(await people.count())) {
    test.skip(true, "The shared live account needs at least one person to test a profile.");
  }

  const person = people.first();
  const personName = (await person.innerText()).trim();
  await person.click();
  
  // Wait for profile to fully load
  await expect(page.getByTestId("people-profile-heading")).toBeVisible();
  await expect(page.getByTestId("people-profile-heading")).toHaveText(personName);
  await expect(page.getByTestId("people-profile-wishlist")).toBeVisible();

  const search = page.getByTestId("wishlist-search-input").locator("input");
  const rows = page.locator('[data-testid^="wishlist-row-"]');
  if (await rows.count()) {
    const firstItem = (await rows.first().innerText()).trim();
    await search.fill(firstItem);
    await expect(rows.first()).toBeVisible();
    await search.fill("");
  } else {
    await search.fill("live-e2e-no-matching-gift");
    await expect(page.getByTestId("wishlist-empty-message")).toContainText(
      "No matching items.",
    );
    await search.fill("");
  }

  const filter = page.getByTestId("wishlist-filter-toggle-button");
  await filter.click();
  await expect(filter).toHaveAttribute("aria-expanded", "true");
  await page.getByTestId("wishlist-filter-status-wanted-checkbox").click();
  await page.getByTestId("wishlist-filter-apply-button").click();
  await expect(filter).toHaveAttribute("aria-expanded", "false");
});
