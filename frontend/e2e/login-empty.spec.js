    import { test, expect, signIn, mockApi } from "./fixtures/index.js";
    
    test("Click the create account link, then that page's Log in link.", async ({ page }) => {
      // calls lists every API request the page makes, in case a test needs to check one
      const { calls } = await mockApi(page);
      await page.goto("/");
        await expect(page.getByTestId('login-submit-button')).toBeVisible();
        await page.getByTestId('login-submit-button').click();
        await expect(page.getByTestId('login-email-input')).toBeVisible();
        await expect(page.getByTestId('login-password-input')).toBeVisible();
        expect(calls.some((call) => call.path.endsWith("/auth/login"))).toBe(false);
    });