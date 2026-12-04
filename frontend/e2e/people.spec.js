import { test, expect, signIn, mockApi } from "./fixtures/index.js";

test.describe("people", () => {
  test("lists the mocked people", async ({ page }) => {
    await signIn(page);
    await page.goto("/people");

    await expect(page.getByTestId("people-heading")).toBeVisible();
    await expect(page.getByTestId("people-tile-1")).toContainText("Jaritza Lopez");
  });

  test("filters people with the search box", async ({ page }) => {
    await signIn(page);
    await page.goto("/people");
    await page.getByTestId("people-search-input").locator("input").fill("Maureen");

    await expect(page.getByTestId("people-tile-2")).toBeVisible();
    await expect(page.getByTestId("people-tile-1")).toHaveCount(0);
  });
});

const posts = (calls) => calls.filter((call) => call.method === "POST" && call.path.endsWith("/person"));

async function fillPerson(page) {
  await page.getByTestId("people-add-button").click();
  await page.getByTestId("people-first-name-input").locator("input").fill("Grace");
  await page.getByTestId("people-last-name-input").locator("input").fill("Hopper");
}

test.describe("adding a person", () => {
  test("clicking Save Person five times adds one person and confirms (RPV003)", async ({ page }) => {
    const { calls } = await mockApi(page, { addPerson: { status: 201, delay: 1000 } });
    await signIn(page);
    await page.goto("/people");
    await fillPerson(page);

    const save = page.getByTestId("people-save-button");
    for (let click = 0; click < 5; click += 1) await save.click({ force: true });

    await expect(page.getByTestId("people-success-banner")).toBeVisible();
    await expect(page.locator('gift-tile[data-testid^="people-tile-"]', { hasText: "Grace Hopper" })).toHaveCount(1);
    expect(posts(calls)).toHaveLength(1);
  });

  test("pressing Enter saves", async ({ page }) => {
    const { calls } = await mockApi(page);
    await signIn(page);
    await page.goto("/people");
    await fillPerson(page);
    await page.getByTestId("people-last-name-input").locator("input").press("Enter");

    await expect(page.getByTestId("people-success-banner")).toBeVisible();
    expect(posts(calls)).toHaveLength(1);
  });

  test("a failed save keeps the cards and the form", async ({ page }) => {
    await mockApi(page, { addPerson: { status: 500, body: {} } });
    await signIn(page);
    await page.goto("/people");
    await fillPerson(page);
    await page.getByTestId("people-save-button").click();

    await expect(page.getByTestId("people-error-banner")).toBeVisible();
    await expect(page.getByTestId("people-tile-1")).toBeVisible();
    await expect(page.getByTestId("people-add-form")).toBeVisible();
  });
});

test("a failed load offers a retry", async ({ page }) => {
  await mockApi(page, { people: { status: 500 } });
  await signIn(page);
  await page.goto("/people");

  await expect(page.getByTestId("people-error-banner")).toBeVisible();
  await expect(page.getByTestId("people-empty-message")).toHaveCount(0);
  const requested = page.waitForRequest((request) => /\/user\/\d+\/person$/.test(request.url()));
  await page.getByTestId("people-retry-button").click();
  await requested;
});
