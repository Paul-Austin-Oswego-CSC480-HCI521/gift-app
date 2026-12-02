import { test, expect, signIn, mockApi } from "./fixtures/index.js";
    
    test("Log out user from dashboard", async ({ page }) => {
      
    const { calls } = await mockApi(page);
    await signIn(page);
    await page.goto("/dashboard");
    await expect(page.getByTestId('nav-header-logout-button')).toBeVisible();
    await page.getByTestId('nav-header-logout-button').click();
    await expect(page.getByTestId('login-form')).toBeVisible();
    });