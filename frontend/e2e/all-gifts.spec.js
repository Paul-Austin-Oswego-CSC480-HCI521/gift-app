import { test, expect, signIn, mockApi } from "./fixtures/index.js";
    
test("View all gifts", async ({ page }) => {
  // calls lists every API request the page makes, in case a test needs to check one
  const { calls } = await mockApi(page);
  await signIn(page);
  await page.goto("/all-gifts");
  // The table should contain people from the mock data
  await expect(page.getByText('Jaritza Lopez', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Maureen Hart', { exact: true })).toBeVisible();
  // Each gift has its own row, showing its name and occasion
  await expect(page.getByText('Noise-cancelling headphones', { exact: true })).toBeVisible();
  await expect(page.getByText(/^Birthday · /)).toBeVisible();
  await expect(page.getByText(/^Anniversary · /)).toBeVisible();
  await expect(page.getByText(/^Holiday · /)).toBeVisible();

  // The status filter narrows the list
  await page.getByTestId('all-gifts-filter-button').click();
  await page.getByText('Not purchased', { exact: true }).first().waitFor();
  await page.locator('cds-radio-button[value="purchased"] label').click();
  await expect(page.getByText('Hiking boots', { exact: true })).toBeVisible();
  await expect(page.getByText('Ceramic planter', { exact: true })).toHaveCount(0);
});
// Runs in a real browser on the whole page, where the dialog's radios and the status filter's radios
// are both present.
test("Edit a gift's status", async ({ page }) => {
  const { calls } = await mockApi(page);
  await signIn(page);
  await page.goto("/all-gifts");
  const row = page.locator("cds-table-row", { hasText: "Ceramic planter" });
  await expect(row.getByText("Not purchased", { exact: true })).toBeVisible();
  const toBuy = page.getByTestId("all-gifts-to-buy-metric").locator(".metric-value");
  const before = Number(await toBuy.innerText());

  await row.locator("cds-icon-button").click();
  await page.getByTestId("edit-gift-modal-status-purchased-radio").click();
  await page.getByTestId("edit-gift-modal-submit-button").click();

  await expect(row.getByText("Purchased", { exact: true })).toBeVisible();
  await expect(toBuy).toHaveText(String(before - 1));
  await expect(page.getByTestId("all-gifts-success-banner")).toBeVisible();
  await expect(row.locator("cds-icon-button")).toBeFocused();
  expect(calls.filter((call) => call.method === "PUT")).toHaveLength(1);
});
