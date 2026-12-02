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
