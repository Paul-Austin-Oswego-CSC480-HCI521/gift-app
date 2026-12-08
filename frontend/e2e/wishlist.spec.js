import { test, expect, signIn, mockApi } from "./fixtures/index.js";

const posts = (calls) => calls.filter((call) => call.method === "POST" && call.path.endsWith("/wished_items"));

async function fillItem(page) {
  await page.getByTestId("wishlist-add-button").click();
  await page.getByTestId("wishlist-editor-item-input").locator("input").fill("Telescope");
  await page.getByTestId("wishlist-editor-price-input").locator("input").fill("25.00");
  await page.getByTestId("wishlist-editor-priority-select").locator("select").selectOption("Low");
}

test.describe("my wish list", () => {
  test("rapid clicks on Save item add one item, close the editor and confirm", async ({ page }) => {
    const { calls } = await mockApi(page, { saveWishlistItem: { status: 201, delay: 1000 } });
    await signIn(page);
    await page.goto("/my-wishlist");
    await fillItem(page);

    const save = page.getByTestId("wishlist-editor-save-button");
    for (let click = 0; click < 5; click += 1) await save.click({ force: true });

    await expect(page.getByTestId("my-wishlist-save-success")).toBeVisible();
    await expect(page.getByTestId("wishlist-editor-modal")).toHaveCount(0);
    expect(posts(calls)).toHaveLength(1);
    expect(posts(calls)[0].body).toMatchObject({ priority: "Low", status: { stage: "updated" } });
  });

  test("a failed save keeps the editor open and can be retried", async ({ page }) => {
    const { calls } = await mockApi(page, { saveWishlistItem: { status: 500, body: {} } });
    await signIn(page);
    await page.goto("/my-wishlist");
    await fillItem(page);
    await page.getByTestId("wishlist-editor-save-button").click();

    await expect(page.getByTestId("wishlist-editor-error-banner")).toBeVisible();
    await page.getByTestId("wishlist-editor-save-button").click();
    await expect.poll(() => posts(calls).length).toBe(2);
    await expect(page.getByTestId("wishlist-editor-modal")).toBeVisible();
  });

  test("Cancel closes the editor without saving and returns focus", async ({ page }) => {
    const { calls } = await mockApi(page);
    await signIn(page);
    await page.goto("/my-wishlist");
    await fillItem(page);
    await page.getByTestId("wishlist-editor-cancel-button").click();

    await expect(page.getByTestId("wishlist-editor-modal")).toHaveCount(0);
    await expect(page.getByTestId("wishlist-add-button").locator("button")).toBeFocused();
    expect(posts(calls)).toHaveLength(0);
  });
});

test("the preferences cards show the saved preferences", async ({ page }) => {
  await signIn(page);
  await page.goto("/my-wishlist");

  await expect(page.getByTestId("preferences-interests-card")).toContainText("Yoga, travel");
  await expect(page.getByTestId("preferences-dislikes-card")).toContainText("Strong fragrances");
});
