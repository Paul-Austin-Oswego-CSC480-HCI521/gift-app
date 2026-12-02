import { test, expect, signIn, mockApi } from "./fixtures/index.js";
    
    test("View all upcoming dates", async ({ page }) => {
      // calls lists every API request the page makes, in case a test needs to check one
      const { calls } = await mockApi(page);
      await signIn(page);
      await page.goto("/upcoming-dates");
      await expect(page.getByTestId('dates-row-1|Birthday|2026-12-13').getByText('Jaritza Lopez', { exact: true })).toBeVisible();
      await expect(page.getByText('Maureen Hart', { exact: true })).toBeVisible();
      await expect(page.getByText('Anniversary', { exact: true })).toBeVisible();
      await expect(page.getByText('Sat, Dec 26, 2026 · 1 gift to')).toBeVisible();      await expect(page.getByTestId('dates-row-1|Holiday|2027-01-10').getByText('Jaritza Lopez', { exact: true })).toBeVisible();
    });