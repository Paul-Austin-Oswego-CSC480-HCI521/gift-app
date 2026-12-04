import { test, expect } from "@playwright/test";
import { loginWithLiveCredentials } from "./credentials.js";

test("opens and filters a live person's gift list", async ({ page }) => {
  await loginWithLiveCredentials(page);
  await page.goto("/people");

  const people = page.locator('gift-tile[data-testid^="people-tile-"]');
  // count() does not wait, so first wait until the page shows a person or the empty message.
  await people.first().or(page.getByTestId("people-empty-message")).waitFor();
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
  const empty = page.getByTestId("wishlist-empty-message");
  // count() does not wait, so first wait until the list shows a gift or the empty message.
  await rows.first().or(empty).waitFor();
  if (await rows.count()) {
    // Search by the item name (first cell), not the whole row's text.
    const firstItem = (await rows.first().locator("cds-table-cell").first().innerText()).trim();
    await search.fill(firstItem);
    await expect(rows.first()).toBeVisible();
    await search.fill("");
  } else {
    // A person with no gifts keeps the "list is empty" message, whatever is searched for.
    await search.fill("live-e2e-no-matching-gift");
    await expect(empty).toContainText("Your wish list is empty.");
    await search.fill("");
  }

  const filter = page.getByTestId("wishlist-filter-toggle-button");
  await filter.click();
  await expect(filter).toHaveAttribute("aria-expanded", "true");
  await page.getByTestId("wishlist-filter-status-wanted-checkbox").click();
  await page.getByTestId("wishlist-filter-apply-button").click();
  await expect(filter).toHaveAttribute("aria-expanded", "false");
});

// Read-only: both dialogs are cancelled. Never confirm a delete on the shared account.
test("opens and cancels the gift editor and the delete confirmation", async ({ page }) => {
  await loginWithLiveCredentials(page);
  await page.goto("/people");

  const people = page.locator('gift-tile[data-testid^="people-tile-"]');
  await people.first().or(page.getByTestId("people-empty-message")).waitFor();
  if (!(await people.count())) {
    test.skip(true, "The shared live account needs at least one person to test a profile.");
  }
  await people.first().click();
  await expect(page.getByTestId("people-profile-heading")).toBeVisible();

  await page.getByTestId("wishlist-add-button").click();
  await expect(page.getByTestId("wishlist-editor-item-input")).toBeVisible();
  await page.getByTestId("wishlist-editor-cancel-button").click();
  await expect(page.getByTestId("wishlist-editor-modal")).toHaveCount(0);

  await page.getByTestId("people-profile-delete-button").click();
  await expect(page.getByTestId("people-profile-delete-confirm-button")).toBeVisible();
  await page.getByTestId("people-profile-delete-cancel-button").click();
  await expect(page.getByTestId("people-profile-delete-modal")).toHaveCount(0);
});
