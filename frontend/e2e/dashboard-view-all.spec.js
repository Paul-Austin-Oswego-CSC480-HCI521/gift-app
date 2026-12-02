 import { test, expect, signIn, mockApi } from "./fixtures/index.js";
    
    test("Dashboard: View all People and Upcoming Dates", async ({ page }) => {
      const { calls } = await mockApi(page);
        await signIn(page);
        await page.goto("/dashboard");
        await expect(page.getByTestId('dashboard-people-card-view-all-link')).toBeVisible();
        await page.getByTestId('dashboard-people-card-view-all-link').click();
        await expect(page.getByTestId('people-heading')).toBeVisible();
        await expect(page.getByTestId('side-nav-dashboard-link')).toBeVisible();
        await page.getByTestId('side-nav-dashboard-link').click();
        await expect(page.getByTestId('dashboard-dates-card-view-all-link')).toBeVisible();
        await page.getByTestId('dashboard-dates-card-view-all-link').click();
        await expect(page.getByTestId('upcoming-dates-heading')).toBeVisible();
    });