// Shared checks for the cookie authentication contract (docs/cookie-auth.md).
import { expect } from "@playwright/test";
import { authCookie } from "./credentials.js";

// Records the real answer of POST /api/auth/<name>. The page navigates away as soon as it gets it,
// so the response is read on the way through. Read the fields after the request has happened.
export async function captureAuthResponse(page, name) {
  const captured = {};
  await page.route(`**/api/auth/${name}`, async (route) => {
    const response = await route.fetch();
    const text = await response.text();
    captured.headers = response.headers();
    captured.body = text ? JSON.parse(text) : {};
    captured.status = response.status();
    await route.fulfill({ response });
  });
  return captured;
}

export async function expectAuthCookie(page) {
  await expect.poll(() => authCookie(page), { message: "the login cookie must be set" }).toBeDefined();
  expect(await authCookie(page)).toMatchObject({
    httpOnly: true,
    secure: true,
    sameSite: "Strict",
    path: "/",
    domain: new URL(page.url()).hostname, // host-only: no leading dot
    expires: -1, // a session cookie
  });
}

// Nothing a page script can read may hold the token.
export async function expectNoTokenInPage(page) {
  const readable = await page.evaluate(() =>
    JSON.stringify([document.cookie, { ...sessionStorage }, { ...localStorage }]),
  );
  expect(readable).not.toContain("gift_access_token");
  expect(readable).not.toContain("accessToken");
  expect(readable).not.toMatch(/eyJ[\w-]+\.eyJ[\w-]+\./); // anything shaped like a JWT
}
