import { test, expect, signIn, mockApi } from "./fixtures/index.js";
    
test("View all upcoming dates", async ({ page }) => {
  // calls lists every API request the page makes, in case a test needs to check one
  const { calls } = await mockApi(page);
  await signIn(page);
  await page.goto("/upcoming-dates");
  // The table should contain people from the mock data
  await expect(page.getByText('Jaritza Lopez', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Maureen Hart', { exact: true })).toBeVisible();
  // The table should contain occasion names
  await expect(page.getByText('Birthday', { exact: true })).toBeVisible();
  await expect(page.getByText('Anniversary', { exact: true })).toBeVisible();
  await expect(page.getByText('Holiday', { exact: true })).toBeVisible();
});