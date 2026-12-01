import { test, expect, signIn, mockApi } from "./fixtures/index.js";
  test.describe("Signed-out pages return to login page", () => {  
    test("People page while signed out", async ({ page }) => {
      // calls lists every API request the page makes, in case a test needs to check one
      const { calls } = await mockApi(page);
      await page.goto("/people");
        await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    });

    test("My Wishlist page while signed out", async ({ page }) => {
      const { calls } = await mockApi(page);
      await page.goto("/my-wishlist");
      await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    });

    test("Upcoming Dates page while signed out", async ({ page }) => {
      const { calls } = await mockApi(page);
      await page.goto("/upcoming-dates");
      await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    });
    
    test("Full Preferences page while signed out", async ({ page }) => {
      const { calls } = await mockApi(page);
      await page.goto("/full-preferences");
      await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    });

    test("Gift People Profile page while signed out", async ({ page }) => {
      const { calls } = await mockApi(page);
      await page.goto("/gift-people-profile");
      await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    });
});