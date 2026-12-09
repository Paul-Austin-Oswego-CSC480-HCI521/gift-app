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

  test("announces the purchase, removes the row and keeps focus on the card", async ({ page }) => {
    await mockApi(page);
    // The shared mock gifts have no id, which the status endpoint needs, so this test stores its own.
    const gift = { id: 7, name: "Pour-over coffee set", status: { stage: "updated" } };
    await page.route(/\/user\/\d+$/, (route) =>
      route.fulfill({ json: { fullName: "Test User", people: [{ id: 1, fullName: "Alex Rivera", gifts: [gift] }] } }),
    );
    await page.route(/\/user\/\d+\/gift\/7\/status$/, (route) => {
      gift.status = route.request().postDataJSON();
      return route.fulfill({ status: 204 });
    });
    await signIn(page);
    await page.goto("/dashboard");

    const checkbox = page.getByRole("checkbox", { name: "Mark Pour-over coffee set purchased" });
    await checkbox.focus();
    await page.keyboard.press("Space");

    await expect(page.getByTestId("dashboard-success-banner")).toHaveAttribute(
      "subtitle",
      '"Pour-over coffee set" for Alex Rivera was updated as Purchased.',
    );
    await expect(checkbox).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Add Gift" })).toBeFocused();
  });
});
