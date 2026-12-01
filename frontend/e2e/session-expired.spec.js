import { test, expect, signIn, mockApi } from "./fixtures/index.js";
  test.describe("Session expired pages return to login page", () => {     
    test("Dashboard page while session expired", async ({ page }) => {
      const { calls } = await mockApi(page, {"user":{"status":401}});
      await signIn(page);
      await page.goto("/dashboard");
      await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    });

    test("People page while session expired", async ({ page }) => {
      const { calls } = await mockApi(page, {"people":{"status":401}});
      await signIn(page);
      await page.goto("/people");
      await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    });

    test("Upcoming Dates page while session expired", async ({ page }) => {
      const { calls } = await mockApi(page, {"upcoming-dates":{"status":401}});
      await signIn(page);
      await page.goto("/upcoming-dates");
      console.log(calls);
      await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    });
    
    test("Full Preferences page while session expired", async ({ page }) => {
      const { calls } = await mockApi(page, {"preferences":{"status":401}});
      await signIn(page);
      await page.goto("/full-preferences");
      await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    });
  });
