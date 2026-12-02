import AxeBuilder from "@axe-core/playwright";
import { test, expect, signIn } from "./fixtures/index.js";

// Dark mode: sun / moon / auto icon control at the bottom of the side nav. Light is the
// default, even on a dark OS; Auto follows the OS. An explicit choice is remembered in localStorage ("theme").

const body = (page) => page.locator("body");
const expectDark = async (page) => {
  await expect(body(page)).toHaveClass(/cds--g100/);
  await expect(body(page)).toHaveAttribute("data-carbon-theme", "brand-dark");
};
const expectLight = async (page) => {
  await expect(body(page)).not.toHaveClass(/cds--g100/);
  await expect(body(page)).toHaveAttribute("data-carbon-theme", "brand");
};
const tab = (page, name) => page.getByTestId("theme-switcher").getByRole("tab", { name });
const savedTheme = (page) => page.evaluate(() => localStorage.getItem("theme"));

test.describe("theme", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
  });

  test("stays light on an OS set to dark when nothing is saved", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/dashboard");
    await expectLight(page);
    await expect(tab(page, "Light")).toHaveAttribute("aria-selected", "true");
    expect(await savedTheme(page)).toBeNull();
  });

  test("is light on an OS set to light when nothing is saved", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/dashboard");
    await expectLight(page);
    await expect(tab(page, "Light")).toHaveAttribute("aria-selected", "true");
  });

  test("follows a dark OS once Auto has been chosen, and keeps it after a reload", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/dashboard");
    await expectLight(page);

    await page.getByTestId("theme-switcher-system-item").click();
    await expectDark(page);
    await expect(tab(page, "Auto: use your system settings")).toHaveAttribute("aria-selected", "true");

    await page.reload();
    await expectDark(page);
    await expect(tab(page, "Auto: use your system settings")).toHaveAttribute("aria-selected", "true");
  });

  test("keeps a chosen theme after a reload, even against the OS setting", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/dashboard");

    await page.getByTestId("theme-switcher-dark-item").click();
    await expectDark(page);
    await expect(tab(page, "Dark")).toHaveAttribute("aria-selected", "true");
    expect(await savedTheme(page)).toBe("dark");

    await page.reload();
    await expectDark(page);
    await expect(tab(page, "Dark")).toHaveAttribute("aria-selected", "true");
  });

  test("lets a light choice win over a dark OS", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/dashboard");
    await page.getByTestId("theme-switcher-system-item").click();
    await expectDark(page);

    await page.getByTestId("theme-switcher-light-item").click();
    await expectLight(page);
    expect(await savedTheme(page)).toBe("light");
  });

  test("goes back to following the OS when Auto is chosen, including live changes", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/dashboard");
    await page.getByTestId("theme-switcher-dark-item").click();
    await expectDark(page);

    await page.getByTestId("theme-switcher-system-item").click();
    await expectLight(page);
    expect(await savedTheme(page)).toBe("system");

    await page.emulateMedia({ colorScheme: "dark" });
    await expectDark(page);
    await page.emulateMedia({ colorScheme: "light" });
    await expectLight(page);
  });

  test("ignores OS changes once a theme is chosen", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/dashboard");
    await page.getByTestId("theme-switcher-light-item").click();

    await page.emulateMedia({ colorScheme: "dark" });
    await expectLight(page);
  });

  test("is pinned to the bottom of the side nav, below the page links", async ({ page }) => {
    await page.goto("/dashboard");
    const lastLink = await page.getByTestId("side-nav-preferences-link").boundingBox();
    const switcher = await page.getByTestId("theme-switcher").boundingBox();
    const viewportHeight = page.viewportSize().height;
    expect(switcher.y).toBeGreaterThan(lastLink.y + lastLink.height);
    // The nav panel is fixed to the viewport, so "pinned" means close to the bottom edge of it.
    expect(viewportHeight - (switcher.y + switcher.height)).toBeLessThan(48);
  });
});

test.describe("theme across pages", () => {
  // Every signed-in page boots the theme itself (src/app/boot.js), so a page that forgets to will
  // show light here even though the dashboard tests above pass.
  const signedInPages = ["/dashboard", "/full-preferences", "/my-wishlist", "/people", "/upcoming-dates"];

  test.beforeEach(async ({ page }) => {
    await signIn(page);
    await page.emulateMedia({ colorScheme: "light" });
  });

  test("carries a chosen theme to the next page through the side nav", async ({ page }) => {
    await page.goto("/dashboard");
    await page.getByTestId("theme-switcher-dark-item").click();
    await expectDark(page);

    await page.getByTestId("side-nav-people-link").click();
    await expect(page).toHaveURL(/\/people$/);
    await expectDark(page);
    await expect(tab(page, "Dark")).toHaveAttribute("aria-selected", "true");
  });

  for (const path of signedInPages) {
    test(`applies a saved dark choice on ${path} and shows it in the switcher`, async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem("theme", "dark"));
      await page.goto(path);
      await expectDark(page);
      await expect(tab(page, "Dark")).toHaveAttribute("aria-selected", "true");
    });
  }
});

test.describe("theme on signed-out pages", () => {
  // No side nav, so no switcher: the inline <head> script alone applies the saved or OS theme.
  const signedOutPages = [
    ["login", "/", "login-page"],
    ["create account", "/create-account", "create-account-page"],
  ];

  for (const [name, path, testId] of signedOutPages) {
    test(`${name} uses a saved dark choice`, async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem("theme", "dark"));
      await page.emulateMedia({ colorScheme: "light" });
      await page.goto(path);
      await expect(page.getByTestId(testId)).toBeVisible();
      await expectDark(page);
    });

    test(`${name} stays light on a dark OS when nothing is saved`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: "dark" });
      await page.goto(path);
      await expect(page.getByTestId(testId)).toBeVisible();
      await expectLight(page);
    });

    test(`${name} follows a dark OS when Auto is saved`, async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem("theme", "system"));
      await page.emulateMedia({ colorScheme: "dark" });
      await page.goto(path);
      await expect(page.getByTestId(testId)).toBeVisible();
      await expectDark(page);
    });
  }
});

test.describe("color contrast", () => {
  // axe's color-contrast rule on each real page, in both themes, with the mocked data loaded. The
  // Storybook dark run checks components one story at a time; this checks them composed into pages,
  // on the page background, which is where a dark-only token mistake usually shows up. axe already
  // skips disabled controls, so there is nothing to exempt here.
  const pages = [
    { path: "/", testId: "login-page", signedIn: false },
    { path: "/create-account", testId: "create-account-page", signedIn: false },
    { path: "/dashboard", testId: "dashboard-page", signedIn: true },
    { path: "/full-preferences", testId: "full-preferences-page", signedIn: true },
    { path: "/my-wishlist", testId: "my-wishlist-page", signedIn: true },
    { path: "/people", testId: "people-page", signedIn: true },
    { path: "/upcoming-dates", testId: "upcoming-dates-page", signedIn: true },
  ];

  // One line per failing element, so the CI log says what to fix without opening the report.
  const describe = (violations) =>
    violations
      .flatMap((v) => v.nodes.map((n) => `${n.target.flat().join(" >> ")}: ${n.any[0]?.message ?? v.help}`))
      .join("\n");

  for (const theme of ["light", "dark"]) {
    for (const { path, testId, signedIn } of pages) {
      test(`${path} has no contrast failures in ${theme}`, async ({ page }) => {
        if (signedIn) await signIn(page);
        await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
        await page.goto(path);
        await expect(page.getByTestId(testId)).toBeVisible();
        await (theme === "dark" ? expectDark(page) : expectLight(page));
        await page.waitForLoadState("networkidle");

        const { violations } = await new AxeBuilder({ page }).withRules(["color-contrast"]).analyze();
        expect(violations, describe(violations)).toEqual([]);
      });
    }
  }
});

// WCAG 1.4.13 (content on hover or focus): the icon tooltips open on keyboard focus, can be dismissed
// with Escape without moving focus, and close when focus leaves.
test.describe("theme switcher tooltips", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
    await page.goto("/dashboard");
  });

  const tooltip = (page, value) => page.getByTestId(`theme-switcher-${value}-item`).locator("cds-tooltip");
  const isOpen = (page, value) => tooltip(page, value).evaluate((el) => el.open);

  test("opens on keyboard focus with the tooltip text", async ({ page }) => {
    // Focus Auto directly (Light is the default selection); ArrowLeft then moves to its neighbour.
    await page.getByTestId("theme-switcher-system-item").getByRole("tab").focus();
    await expect.poll(() => isOpen(page, "system")).toBe(true);
    await expect(page.getByTestId("theme-switcher-system-item").locator('[slot="tooltip-content"]')).toHaveText(
      "Auto: use your system settings"
    );

    await page.keyboard.press("ArrowLeft");
    await expect.poll(() => isOpen(page, "dark")).toBe(true);
    await expect(page.getByTestId("theme-switcher-dark-item").locator('[slot="tooltip-content"]')).toBeVisible();
    await expect.poll(() => isOpen(page, "system")).toBe(false);
  });

  test("Escape dismisses the tooltip and keeps focus on the tab", async ({ page }) => {
    const auto = page.getByTestId("theme-switcher-system-item").getByRole("tab");
    await auto.focus();
    await expect.poll(() => isOpen(page, "system")).toBe(true);

    await page.keyboard.press("Escape");
    await expect.poll(() => isOpen(page, "system")).toBe(false);
    await expect(auto).toBeFocused();
  });

  test("closes when focus leaves the switcher", async ({ page }) => {
    await page.getByTestId("theme-switcher-system-item").getByRole("tab").focus();
    await expect.poll(() => isOpen(page, "system")).toBe(true);

    await page.locator("body").click({ position: { x: 600, y: 300 } });
    await expect.poll(() => isOpen(page, "system")).toBe(false);
  });

  test("stays open while the pointer moves onto the tooltip itself", async ({ page }) => {
    await page.getByTestId("theme-switcher-system-item").hover();
    await expect.poll(() => isOpen(page, "system")).toBe(true);

    await page.getByTestId("theme-switcher-system-item").locator('[slot="tooltip-content"]').hover();
    await page.waitForTimeout(400); // longer than Carbon's 100ms leave delay
    expect(await isOpen(page, "system")).toBe(true);
  });
});

test.describe("theme before the app loads", () => {
  // The inline script in the shared <head> must apply dark before first paint. Block every app
  // script so only that inline script can have set the theme, which is what stops a light flash.
  test.beforeEach(async ({ page }) => {
    await page.route("**/src/**", (route) => route.abort());
  });

  test("applies a saved dark choice without the app's JavaScript", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("theme", "dark"));
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/dashboard");
    await expectDark(page);
  });

  test("applies a dark OS setting when Auto is saved, without the app's JavaScript", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("theme", "system"));
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/dashboard");
    await expectDark(page);
  });

  test("stays light on a dark OS when nothing is saved, without the app's JavaScript", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/dashboard");
    await expectLight(page);
  });

  test("leaves the light default alone when a light choice is saved on a dark OS", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("theme", "light"));
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/dashboard");
    await expectLight(page);
  });
});
