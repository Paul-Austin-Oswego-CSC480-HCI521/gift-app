import { test, expect, signIn } from "./fixtures/index.js";

// The page title and controls stay in a sticky .page-header under the fixed cds-header, and it
// must not shift as it sticks. A 600px-tall viewport makes every page scroll.
const pages = [
  ["/dashboard", "dashboard-heading"],
  ["/people", "people-heading"],
  ["/upcoming-dates", "upcoming-dates-heading"],
  ["/my-wishlist", "my-wishlist-heading"],
  ["/full-preferences", "full-preferences-heading"],
  ["/quick-preferences", "quick-preferences-heading"],
  ["/gift-people-profile?personId=1", "people-profile-heading"],
];

test.describe("sticky page header", () => {
  test.use({ viewport: { width: 1280, height: 600 } });

  for (const [path, headingId] of pages) {
    test(`${path} keeps its title in place and in view while scrolling`, async ({ page }) => {
      await signIn(page);
      await page.goto(path);
      const heading = page.getByTestId(headingId);
      await expect(heading).toBeVisible();
      const before = await heading.boundingBox();

      await page.mouse.move(700, 250);
      await page.mouse.wheel(0, 3000);
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
      const after = await heading.boundingBox();

      expect(after.y).toBeCloseTo(before.y, 0); // does not move as it sticks
      expect(after.y).toBeGreaterThanOrEqual(48); // never under the 3rem cds-header
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    });
  }

  test("the people search and Add Person button stay in view with the title", async ({ page }) => {
    await signIn(page);
    await page.goto("/people");
    await page.mouse.move(700, 250);
    await page.mouse.wheel(0, 3000);
    await expect(page.getByTestId("people-search-input")).toBeInViewport();
    await expect(page.getByTestId("people-add-button")).toBeInViewport();
  });

  test("the person profile breadcrumb stays in view with the title", async ({ page }) => {
    await signIn(page);
    await page.goto("/gift-people-profile?personId=1");
    await page.mouse.move(700, 250);
    await page.mouse.wheel(0, 3000);
    await expect(page.getByTestId("people-profile-breadcrumb")).toBeInViewport();
  });
});

test.describe("preferences", () => {
  test("the side nav links to Full Preferences and highlights it there", async ({ page }) => {
    await signIn(page);
    await page.goto("/dashboard");
    await page.getByTestId("side-nav-preferences-link").click();
    await expect(page).toHaveURL(/\/full-preferences$/);
    await expect(page.getByTestId("side-nav-preferences-link")).toHaveAttribute("aria-current", "page");
  });

  test("Save Preferences sits flush right of the title, on the same row", async ({ page }) => {
    await signIn(page);
    await page.goto("/full-preferences");
    const title = await page.getByTestId("full-preferences-heading").boundingBox();
    const save = await page.getByTestId("full-preferences-save-top-button").boundingBox();
    const viewportWidth = page.viewportSize().width;

    expect(Math.abs((save.y + save.height / 2) - (title.y + title.height / 2))).toBeLessThan(title.height);
    expect(save.x).toBeGreaterThan(title.x + title.width);
    expect(viewportWidth - (save.x + save.width)).toBeLessThanOrEqual(33); // page's 2rem padding
  });
});
