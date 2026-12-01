 import { test, expect, signIn, mockApi } from "./fixtures/index.js";
    
    test("Dashboard: View all People and Upcoming Dates", async ({ page }) => {
      const { calls } = await mockApi(page);
        await signIn(page);
        await page.goto("/dashboard");
        await expect(page.getByRole('link', { name: 'View all People' })).toBeVisible();
        await page.getByRole('link', { name: 'View all People' }).click();
        await expect(page.getByTestId('people-heading')).toBeVisible();
        await expect(page.getByRole('link', { name: 'Dashboard' })).toBeVisible();
        await page.getByRole('link', { name: 'Dashboard' }).click();
        await expect(page.getByRole('link', { name: 'View all Upcoming Dates' })).toBeVisible();
        await page.getByRole('link', { name: 'View all Upcoming Dates' }).click();
        await expect(page.getByTestId('upcoming-dates-heading')).toBeVisible();
    });