import { test, expect, signIn, mockApi } from "./fixtures/index.js";
    
    test("Log out user from dashboard", async ({ page }) => {
      
    const { calls } = await mockApi(page);
    await signIn(page);
    await page.goto("/dashboard");
    await expect(page.getByRole('button', { name: 'Log out' })).toBeVisible();
    await page.getByRole('button', { name: 'Log out' }).click();
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    });