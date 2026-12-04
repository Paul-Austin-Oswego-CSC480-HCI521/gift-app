import { test, expect, signIn, mockApi } from "./fixtures/index.js";

const storedUserId = (page) => page.evaluate(() => sessionStorage.getItem("userId"));

test("Log out user from dashboard", async ({ page }) => {
  const { calls } = await mockApi(page);
  await signIn(page);
  await page.goto("/dashboard");
  await page.getByTestId("nav-header-logout-button").click();

  await expect(page.getByTestId("login-form")).toBeVisible();
  const logouts = calls.filter((call) => call.path.endsWith("/auth/logout"));
  expect(logouts.map((call) => call.method)).toEqual(["POST"]);
  expect(await storedUserId(page)).toBeNull();
});

// Only the server can clear the HttpOnly cookie, so a failed logout must not look like a success.
test("Stays signed in and shows an error when log out fails", async ({ page }) => {
  await mockApi(page, { logout: { status: 500 } });
  await signIn(page);
  await page.goto("/dashboard");
  await page.getByTestId("nav-header-logout-button").click();

  await expect(page.getByText("Could not sign out")).toBeVisible();
  await expect(page).toHaveURL(/\/dashboard$/);
  expect(await storedUserId(page)).toBe("1");
});
