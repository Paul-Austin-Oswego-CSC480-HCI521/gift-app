import { test, expect, signIn, mockApi } from "./fixtures/index.js";

test("person page functionality", async ({ page }) => {
  // calls lists every API request the page makes, in case a test needs to check one
  const { calls } = await mockApi(page);
  await signIn(page);
  await page.goto("/people");
  await page.locator('gift-tile[data-testid^="people-tile-"]').first().click();
  await page.getByTestId("wishlist-search-input").locator("input").click();
  await page.getByTestId("wishlist-search-input").locator("input").fill("boots");
  await page.getByTestId("wishlist-search-input").locator("button[aria-label*='Clear']").click();
  await page
    .getByTestId("wishlist-filter-toggle-button")
    .locator("svg")
    .click();
  await page
    .getByTestId("wishlist-filter-status-wanted-checkbox")
    .locator("label")
    .click();
  await page
    .getByTestId("wishlist-filter-status-wanted-checkbox")
    .locator("label")
    .check();
  await page.locator("gift-people-profile").click();
  await page.getByTestId("wishlist-filter-toggle-button").click();
  await page
    .getByTestId("wishlist-filter-toggle-button")
    .locator("svg")
    .click();
  await page
    .getByTestId("wishlist-filter-status-wanted-checkbox")
    .locator("label")
    .click();
  await page
    .getByTestId("wishlist-filter-status-wanted-checkbox")
    .locator("label")
    .check();
  await page.getByTestId("wishlist-filter-apply-button").click();
});

test("a gift added to a person sends its price and is still listed after a reload", async ({ page }) => {
  const { calls } = await mockApi(page);
  await signIn(page);
  await page.goto("/gift-people-profile?personId=1");

  await page.getByTestId("wishlist-add-button").click();
  await page.getByTestId("wishlist-editor-item-input").locator("input").fill("Telescope");
  await page.getByTestId("wishlist-editor-price-input").locator("input").fill("25.50");
  await page.getByTestId("wishlist-editor-save-button").click();

  await expect(page.getByTestId("people-profile-save-success")).toBeVisible();
  const sent = calls.find((call) => call.method === "POST" && call.path.endsWith("/gift/person/1"));
  expect(sent.body).toMatchObject({ name: "Telescope", price: 25.5 });

  await page.reload();
  const row = page.locator("cds-table-row", { hasText: "Telescope" });
  await expect(row).toBeVisible();
});

test("deleting a person asks first, then returns to People without them", async ({ page }) => {
  const { calls } = await mockApi(page);
  await signIn(page);
  await page.goto("/gift-people-profile?personId=1");

  await page.getByTestId("people-profile-delete-button").click();
  expect(calls.some((call) => call.method === "DELETE")).toBe(false);
  await page.getByTestId("people-profile-delete-confirm-button").click();

  await expect(page).toHaveURL(/\/people$/);
  await expect(page.getByTestId("people-tile-2")).toBeVisible();
  await expect(page.getByTestId("people-tile-1")).toHaveCount(0);
});

test("a failed delete keeps the dialog open with an error", async ({ page }) => {
  await mockApi(page, { deletePerson: { status: 500, body: {} } });
  await signIn(page);
  await page.goto("/gift-people-profile?personId=1");

  await page.getByTestId("people-profile-delete-button").click();
  await page.getByTestId("people-profile-delete-confirm-button").click();

  await expect(page.getByTestId("people-profile-delete-error")).toBeVisible();
});

test("Cancel on the delete dialog keeps the person and returns focus", async ({ page }) => {
  const { calls } = await mockApi(page);
  await signIn(page);
  await page.goto("/gift-people-profile?personId=1");

  await page.getByTestId("people-profile-delete-button").click();
  await expect(page.getByTestId("people-profile-delete-cancel-button").locator("button")).toBeFocused();
  await page.getByTestId("people-profile-delete-cancel-button").click();

  await expect(page.getByTestId("people-profile-delete-modal")).toHaveCount(0);
  await expect(page.getByTestId("people-profile-delete-button").locator("button")).toBeFocused();
  expect(calls.some((call) => call.method === "DELETE")).toBe(false);
});
