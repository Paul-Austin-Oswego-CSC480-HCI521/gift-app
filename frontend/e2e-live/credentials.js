// The shared test account comes from environment variables. Never commit them to a file.
//   export LIVE_TEST_EMAIL=...   export LIVE_TEST_PASSWORD=...
// (In a Codespace they are already set from the repository's Codespaces secrets.)
export function liveCredentials() {
  const email = process.env.LIVE_TEST_EMAIL;
  const password = process.env.LIVE_TEST_PASSWORD;
  if (!email || !password) {
    throw new Error(
      "BLOCKED: LIVE_TEST_EMAIL and LIVE_TEST_PASSWORD are not set. Get the shared test account " +
        "from a developer (issue #73) and export both before running the live tests.",
    );
  }
  return { email, password };
}

// The login cookie as the browser holds it, or undefined when signed out.
export async function authCookie(page) {
  const cookies = await page.context().cookies();
  return cookies.find((cookie) => cookie.name === "gift_access_token");
}

export async function loginWithLiveCredentials(page) {
  const { email, password } = liveCredentials();
  await page.goto("/");
  await page.getByTestId("login-email-input").locator("input").fill(email);
  await page.getByTestId("login-password-input").locator("input").fill(password);
  await page.getByTestId("login-submit-button").click();
  await page.waitForURL(/\/dashboard$/);
}
