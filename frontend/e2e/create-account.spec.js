import { test, expect, mockApi } from "./fixtures/index.js";

async function submitSignup(page) {
  await page.goto("/create-account");
  const fill = (field, value) =>
    page.getByTestId(`create-account-${field}-input`).locator("input").fill(value);
  await fill("first-name", "Test");
  await fill("last-name", "Person");
  await fill("email", "new.person@example.com");
  await fill("password", "password123");
  await fill("confirm-password", "password123");
  await page.getByTestId("create-account-submit-button").click();
}

test.describe("create account", () => {
  test("signs up, keeps only the userId and lands on quick preferences", async ({ page }) => {
    const { calls } = await mockApi(page);
    await submitSignup(page);

    await expect(page).toHaveURL(/\/quick-preferences$/);
    const stored = await page.evaluate(() => ({ ...sessionStorage }));
    expect(stored).toMatchObject({ userId: "1" });
    expect(stored).not.toHaveProperty("accessToken");
    const signup = calls.find((call) => call.path.endsWith("/auth/signup"));
    expect(signup.body).toEqual({
      firstName: "Test",
      surname: "Person",
      email: "new.person@example.com",
      password: "password123",
    });
  });

  test("says so when the email is already in use", async ({ page }) => {
    await mockApi(page, { signup: { status: 409 } });
    await submitSignup(page);

    await expect(page.getByTestId("create-account-error-banner")).toHaveAttribute(
      "subtitle",
      "An account with those details already exists.",
    );
    await expect(page).toHaveURL(/\/create-account$/);
  });
});
