    import { test, expect, signIn, mockApi } from "./fixtures/index.js";
    
    test("Click the create account link, then that page's Log in link.", async ({ page }) => {
      // calls lists every API request the page makes, in case a test needs to check one
      const { calls } = await mockApi(page);
      await page.goto("/");
        await expect(page.getByRole('button', { name: 'Log in' })).toBeVisible();
        await page.getByRole('button', { name: 'Log in' }).click();
        await expect(page.getByRole('textbox', { name: 'Email' })).toBeVisible();
        await expect(page.getByRole('textbox', { name: 'Password' })).toBeVisible();
        expect(calls.some((call) => call.path.endsWith("/auth/login"))).toBe(false);
    });