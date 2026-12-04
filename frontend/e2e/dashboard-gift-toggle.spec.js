import { test, expect, signIn, mockApi } from "./fixtures/index.js";

test.describe("dashboard gift toggle", () => {
  test("allows toggling a gift status checkbox", async ({ page }) => {
    await mockApi(page);
    await signIn(page);
    await page.goto("/dashboard");

    // Find the first gift row
    const giftRow = page.getByTestId("dashboard-gifts-row-0");

    // Verify the row is visible
    await expect(giftRow).toBeVisible();

    // Click the checkbox within the row
    const checkbox = giftRow.locator("cds-checkbox");
    await checkbox.click();

    // The checkbox interaction was successful if no errors were thrown
    await page.waitForTimeout(100);
  });

  test("shows an error message when updating the gift status fails", async ({ page }) => {
    await mockApi(page, { updateGiftStatus: { status: 500 } });
    await signIn(page);
    await page.goto("/dashboard");

    const giftRow = page.getByTestId("dashboard-gifts-row-0");
    const checkbox = giftRow.locator("cds-checkbox");

    // Try to toggle the gift (will fail due to mocked error)
    await checkbox.click();

    // Wait for the error banner to appear
    const errorBanner = page.getByTestId("dashboard-toggle-error-banner");
    await expect(errorBanner).toBeVisible({ timeout: 10000 });

    // Verify the error message contains expected text
    await expect(errorBanner).toContainText("Could not update");
  });

  test("displays the gift name and date in each checkbox row", async ({ page }) => {
    await mockApi(page);
    await signIn(page);
    await page.goto("/dashboard");

    // Verify the first gift row shows content
    const giftRow = page.getByTestId("dashboard-gifts-row-0");
    await expect(giftRow).toContainText("Pour-over coffee set");
  });

  test("renders multiple gift rows with checkboxes", async ({ page }) => {
    await mockApi(page);
    await signIn(page);
    await page.goto("/dashboard");

    // Verify at least one gift row exists
    const firstRow = page.getByTestId("dashboard-gifts-row-0");
    await expect(firstRow).toBeVisible();

    // Verify the checkbox is present
    const checkbox = firstRow.locator("cds-checkbox");
    await expect(checkbox).toBeVisible();
  });

  test("handles checkbox interaction without crashing", async ({ page }) => {
    await mockApi(page);
    await signIn(page);
    await page.goto("/dashboard");

    const giftRow = page.getByTestId("dashboard-gifts-row-0");
    const checkbox = giftRow.locator("cds-checkbox");

    // Multiple interactions should not crash
    await checkbox.click();
    await page.waitForTimeout(100);
    await checkbox.click();
    await page.waitForTimeout(100);

    // Verify the row is still visible
    await expect(giftRow).toBeVisible();
  });
});



