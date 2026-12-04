    import { test, expect, signIn, mockApi } from "./fixtures/index.js";
    
    test("Click Log in with both fields empty.", async ({ page }) => {
      // calls lists every API request the page makes, in case a test needs to check one
      const { calls } = await mockApi(page);
      await page.goto("/");
    await expect(page.getByTestId('login-create-account-link')).toBeVisible();
    await page.getByTestId('login-create-account-link').click();
    await expect(page.getByTestId('create-account-login-link')).toBeVisible();
    await page.getByTestId('create-account-login-link').click();
    });