    import { test, expect, signIn, mockApi } from "./fixtures/index.js";
    
    test("Click Log in with both fields empty.", async ({ page }) => {
      // calls lists every API request the page makes, in case a test needs to check one
      const { calls } = await mockApi(page);
      await page.goto("/");
    await expect(page.getByRole('link', { name: 'Create account' })).toBeVisible();
    await page.getByRole('link', { name: 'Create account' }).click();
    await expect(page.getByRole('link', { name: 'Log in' })).toBeVisible();
    await page.getByRole('link', { name: 'Log in' }).click();
    });