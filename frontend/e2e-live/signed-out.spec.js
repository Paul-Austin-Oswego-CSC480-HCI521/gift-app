import { test, expect } from "@playwright/test";

for (const { name, path } of [
  { name: "People", path: "/people" },
  { name: "My Wishlist", path: "/my-wishlist" },
  { name: "Upcoming Dates", path: "/upcoming-dates" },
  { name: "Full Preferences", path: "/full-preferences" },
  { name: "Gift People Profile", path: "/gift-people-profile" },
]) {
  test(`${name} sends a signed-out visitor to login`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
  });
}
