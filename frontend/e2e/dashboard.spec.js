import { test, expect, signIn, mockApi } from "./fixtures/index.js";

test.describe("dashboard", () => {
  test("shows the mocked people and gifts when signed in", async ({ page }) => {
    await signIn(page);
    await page.goto("/dashboard");

    await expect(page.getByTestId("dashboard-people-row-0")).toContainText("Alex Rivera");
    await expect(page.getByTestId("dashboard-people-total")).toContainText("2");
    await expect(page.getByTestId("dashboard-gifts-row-0")).toContainText("Pour-over coffee set");
  });

  test("sends a signed-out visitor to the login page", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId("login-form")).toBeVisible();
  });

  test("opens the add gift modal", async ({ page }) => {
    await signIn(page);
    await page.goto("/dashboard");
    await page.getByTestId("dashboard-gifts-add-button").click();
    await expect(page.getByTestId("gift-modal-name-input")).toBeVisible();
  });
});

const posts = (calls) => calls.filter((call) => call.method === "POST");

test.describe("adding from the dashboard", () => {
  async function addPerson(page) {
    await signIn(page);
    await page.goto("/dashboard");
    await page.getByTestId("dashboard-people-add-button").click();
    await page.getByTestId("people-first-name-input").locator("input").fill("Grace");
    await page.getByTestId("people-last-name-input").locator("input").fill("Hopper");
    await page.getByTestId("people-save-button").click();
  }

  async function addGift(page) {
    await signIn(page);
    await page.goto("/dashboard");
    await page.getByTestId("dashboard-gifts-add-button").click();
    await page.getByTestId("gift-modal-name-input").locator("input").fill("Telescope");
    await page.getByTestId("gift-modal-person-dropdown").click();
    await page.locator('[data-testid^="gift-modal-person-option-"]').first().click();
    await page.getByTestId("gift-modal-submit-button").click();
  }

  test("Add Person saves from a dialog without leaving the dashboard", async ({ page }) => {
    const { calls } = await mockApi(page);
    await addPerson(page);

    await expect(page.getByTestId("dashboard-success-banner")).toBeVisible();
    await expect(page.getByTestId("people-add-modal")).toHaveCount(0);
    await expect(page).toHaveURL(/\/dashboard$/);
    expect(posts(calls).map((call) => call.body.fullName)).toEqual(["Grace Hopper"]);
  });

  test("a failed Add Person keeps the dialog open with the reason", async ({ page }) => {
    await mockApi(page, { addPerson: { status: 500, body: {} } });
    await addPerson(page);

    await expect(page.getByTestId("people-form-error")).toBeVisible();
    await expect(page.getByTestId("people-add-modal")).toBeVisible();
  });

  test("Cancel on Add Person closes it and returns focus to the card's button", async ({ page }) => {
    await signIn(page);
    await page.goto("/dashboard");
    await page.getByTestId("dashboard-people-add-button").click();
    await page.getByTestId("people-cancel-button").click();

    await expect(page.getByTestId("people-add-modal")).toHaveCount(0);
    await expect(page.getByTestId("dashboard-people-add-button").locator("button")).toBeFocused();
  });

  test("Add Gift saves to the chosen person and closes", async ({ page }) => {
    const { calls } = await mockApi(page);
    await addGift(page);

    await expect(page.getByTestId("gift-modal-dialog")).toHaveCount(0);
    expect(posts(calls)).toHaveLength(1);
    expect(posts(calls)[0].path).toMatch(/\/gift\/person\/\d+$/);
    expect(posts(calls)[0].body).toMatchObject({ name: "Telescope", status: { stage: "updated" } });
  });

  test("Add Gift sends the occasion and its date", async ({ page }) => {
    const { calls } = await mockApi(page);
    await signIn(page);
    await page.goto("/dashboard");
    await page.getByTestId("dashboard-gifts-add-button").click();
    await page.getByTestId("gift-modal-name-input").locator("input").fill("Telescope");
    await page.getByTestId("gift-modal-occasion-input").locator("input").fill("Birthday");
    await page.getByTestId("gift-modal-date-input").locator("input").fill("2027-01-15");
    await page.getByTestId("gift-modal-person-dropdown").click();
    await page.locator('[data-testid^="gift-modal-person-option-"]').first().click();
    await page.getByTestId("gift-modal-submit-button").click();

    await expect(page.getByTestId("gift-modal-dialog")).toHaveCount(0);
    expect(posts(calls)[0].body.occasion).toEqual({ name: "Birthday", date: "2027-01-15" });
  });

  test("a failed Add Gift keeps the dialog open with the reason", async ({ page }) => {
    await mockApi(page, { addGift: { status: 500, body: {} } });
    await addGift(page);

    await expect(page.getByTestId("gift-modal-error-banner")).toBeVisible();
    await expect(page.getByTestId("gift-modal-name-input").locator("input")).toHaveValue("Telescope");
  });
});

test("Add Item opens on the dashboard and Cancel restores focus", async ({ page }) => {
  await signIn(page);
  await page.goto("/dashboard");
  const add = page.getByTestId("dashboard-wishlist-add-button");
  await add.click();
  await expect(page.getByTestId("wishlist-editor-item-input")).toBeVisible();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.getByTestId("wishlist-editor-cancel-button").click();
  await expect(page.getByTestId("wishlist-editor-modal")).toHaveCount(0);
  await expect(add.locator("button")).toBeFocused();
});

test("Add Item saves and refreshes the dashboard wishlist", async ({ page }) => {
  const { calls } = await mockApi(page);
  await signIn(page);
  await page.goto("/dashboard");
  await page.getByTestId("dashboard-wishlist-add-button").click();
  await page.getByTestId("wishlist-editor-item-input").locator("input").fill("Telescope");
  await page.getByTestId("wishlist-editor-price-input").locator("input").fill("25.00");
  await page.getByTestId("wishlist-editor-save-button").click();
  await expect(page.getByTestId("wishlist-editor-modal")).toHaveCount(0);
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect.poll(() => calls.filter(call => call.method === "GET" && call.path.endsWith("/wished_items")).length).toBeGreaterThan(1);
  expect(posts(calls).map(call => call.body)).toEqual([expect.objectContaining({ giftName: "Telescope", value: "25.00" })]);
});

test.describe("dashboard row arrows", () => {
  test("a person's arrow opens that person's profile", async ({ page }) => {
    const { calls } = await mockApi(page);
    await signIn(page);
    await page.goto("/dashboard");
    // The second row, so a link that always opens the first person fails.
    await page.getByTestId("dashboard-people-row-1-open-button").click();
    await expect(page).toHaveURL(/\/gift-people-profile\?personId=2$/);
    await expect.poll(() => calls.some((call) => call.method === "GET" && call.path.endsWith("/person/2"))).toBe(true);
  });

  test("a wishlist arrow opens My Wish List", async ({ page }) => {
    await signIn(page);
    await page.goto("/dashboard");
    await page.getByTestId("dashboard-wishlist-row-0-open-button").click();
    await expect(page).toHaveURL(/\/my-wishlist$/);
  });
});
