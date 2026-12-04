// The cookie authentication contract (#160, docs/cookie-auth.md), checked end to end against the
// real backend: the login token lives only in an HttpOnly cookie, page scripts never see it, and
// every auth-related step (sign up, sign in, reload, protected requests, log out) works from it.
// Cookie rejected or tampered with: see session-expired.spec.js.
import { test, expect } from "@playwright/test";
import { authCookie, liveCredentials, loginWithLiveCredentials } from "./credentials.js";
import { captureAuthResponse, expectAuthCookie, expectNoTokenInPage } from "./cookie-contract.js";

const personPath = (userId) => `/api/user/${userId}/person`;
const storedUserId = (page) => page.evaluate(() => sessionStorage.getItem("userId"));

test("sign-in puts the token in an HttpOnly cookie and nowhere a script can read it", async ({ page }) => {
  const login = await captureAuthResponse(page, "login");
  await loginWithLiveCredentials(page);

  expect(login.status).toBe(200);
  expect(Object.keys(login.body), "the body must not carry the token").toEqual(["userId"]);
  expect(login.headers["cache-control"]).toContain("no-store");
  await expectAuthCookie(page);
  await expectNoTokenInPage(page);
});

test("protected requests are authorized by the cookie alone, also after a reload", async ({ page }) => {
  await loginWithLiveCredentials(page);

  const path = personPath(await storedUserId(page));
  const requested = page.waitForRequest((request) => new URL(request.url()).pathname === path);
  await page.reload();
  const request = await requested;
  const headers = await request.allHeaders();

  expect(headers.authorization).toBeUndefined();
  expect(headers.cookie).toContain("gift_access_token=");
  expect((await request.response()).status()).toBe(200);
  await expect(page.getByTestId("dashboard-page")).toBeVisible();
});

test("the cookie does not open another user's data", async ({ page }) => {
  await loginWithLiveCredentials(page);
  const otherUserId = Number(await storedUserId(page)) + 1;

  expect((await page.request.get(personPath(otherUserId))).status()).toBe(403);
});

test("a visitor who only has a userId, and no cookie, is sent to login", async ({ page }) => {
  await loginWithLiveCredentials(page);
  await page.context().clearCookies();

  await page.goto("/people");
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
});

test("log out clears the cookie, and the session no longer works", async ({ page }) => {
  await loginWithLiveCredentials(page);
  const path = personPath(await storedUserId(page));

  const loggedOut = page.waitForResponse((response) => new URL(response.url()).pathname === "/api/auth/logout");
  await page.getByTestId("nav-header-logout-button").click();
  expect((await loggedOut).status()).toBe(204);
  await expect(page.getByTestId("login-form")).toBeVisible();

  expect(await authCookie(page)).toBeUndefined();
  expect(await storedUserId(page)).toBeNull();
  expect((await page.request.get(path)).status()).toBe(401);
});

// An expired cookie stays in the browser, so it must never lock the user out of signing in again.
test("a rejected cookie does not block signing in or logging out", async ({ page, baseURL }) => {
  const stale = { name: "gift_access_token", value: "stale-live-test-token", domain: new URL(baseURL).hostname,
    path: "/", httpOnly: true, secure: true, sameSite: "Strict" };

  await page.context().addCookies([stale]);
  expect((await page.request.post("/api/auth/logout")).status()).toBe(204);

  await page.context().addCookies([stale]);
  await loginWithLiveCredentials(page);
  expect((await authCookie(page)).value).not.toBe(stale.value);
});

// Creates a throwaway account and deletes it again, even when an assertion fails.
test("sign-up signs the new user in with the same cookie", async ({ page, playwright, baseURL }) => {
  // Fail early with the BLOCKED message, like the other live tests.
  liveCredentials();
  const account = {
    email: `live-e2e-signup-${Date.now()}@example.invalid`,
    password: `Live-e2e-${Date.now()}`,
  };
  const signup = await captureAuthResponse(page, "signup");

  try {
    await page.goto("/create-account");
    const fill = (field, value) =>
      page.getByTestId(`create-account-${field}-input`).locator("input").fill(value);
    await fill("first-name", "Live");
    await fill("last-name", "Signup");
    await fill("email", account.email);
    await fill("password", account.password);
    await fill("confirm-password", account.password);
    await page.getByTestId("create-account-submit-button").click();

    await expect.poll(() => signup.status).toBe(201);
    expect(Object.keys(signup.body), "the body must not carry the token").toEqual(["userId"]);
    expect(signup.headers["cache-control"]).toContain("no-store");
    await expectAuthCookie(page);
    await expect(page).toHaveURL(/\/quick-preferences$/);
    await expectNoTokenInPage(page);
    expect((await page.request.get(personPath(signup.body.userId))).status()).toBe(200);
  } finally {
    await deleteAccount(playwright, baseURL, account);
  }
});

// Signs in separately so cleanup works even when sign-up set no cookie.
async function deleteAccount(playwright, baseURL, account) {
  const api = await playwright.request.newContext({ baseURL });
  try {
    const login = await api.post("/api/auth/login", { data: account });
    if (login.status() === 401) return; // never created
    const { userId } = await login.json();
    const deleted = await api.delete(`/api/user/${userId}`);
    expect.soft(deleted.status(), `delete the throwaway account ${account.email} by hand`).toBe(204);
  } finally {
    await api.dispose();
  }
}
