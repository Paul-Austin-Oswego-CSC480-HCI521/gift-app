import { test, expect } from "@playwright/test";

test("create account and Log in links navigate between authentication pages", async ({ page }) => {
  await page.goto("/");
  const loginRequests = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/auth/login")) loginRequests.push(request);
  });

  await expect(page.getByRole("button", { name: "Log in" })).toBeVisible();
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("textbox", { name: "Email" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Password" })).toBeVisible();
  expect(loginRequests).toHaveLength(0);
});
