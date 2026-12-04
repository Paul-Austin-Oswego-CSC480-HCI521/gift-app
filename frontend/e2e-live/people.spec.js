import { test, expect } from "@playwright/test";
import { loginWithLiveCredentials } from "./credentials.js";

test.describe("live people", () => {
  test("lists the account's live people or its empty state", async ({ page }) => {
    await loginWithLiveCredentials(page);
    await page.goto("/people");

    await expect(page.getByTestId("people-heading")).toBeVisible();
    const people = page.locator('gift-tile[data-testid^="people-tile-"]');
    // count() does not wait, so first wait until the page shows a person or the empty message.
    const empty = page.getByTestId("people-empty-message");
    await people.first().or(empty).waitFor();
    if (await people.count()) {
      await expect(people.first()).toBeVisible();
    } else {
      await expect(page.getByTestId("people-empty-message")).toBeVisible();
    }
  });

  test("searches the account's live people", async ({ page }) => {
    await loginWithLiveCredentials(page);
    await page.goto("/people");

    const people = page.locator('gift-tile[data-testid^="people-tile-"]');
    const search = page.getByTestId("people-search-input").locator("input");
    // count() does not wait, so first wait until the page shows a person or the empty message.
    const empty = page.getByTestId("people-empty-message");
    await people.first().or(empty).waitFor();
    if (await people.count()) {
      const firstPerson = people.first();
      const name = (await firstPerson.innerText()).trim();
      await search.fill(name);
      await expect(firstPerson).toBeVisible();
    } else {
      await search.fill("live-e2e-no-matching-person");
      await expect(page.getByTestId("people-empty-message")).toContainText(
        "No matching people found.",
      );
    }
  });

  // Read-only: the dialog is opened and cancelled, never saved.
  test("opens the Add Person dialog and cancels it", async ({ page }) => {
    await loginWithLiveCredentials(page);
    await page.goto("/people");
    await page.getByTestId("people-add-button").click();

    await expect(page.getByRole("dialog", { name: "Add Person" })).toBeVisible();
    await page.getByTestId("people-cancel-button").click();
    await expect(page.getByTestId("people-add-modal")).toHaveCount(0);
  });
});
