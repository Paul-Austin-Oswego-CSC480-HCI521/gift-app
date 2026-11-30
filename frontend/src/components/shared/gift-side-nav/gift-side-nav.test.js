import { afterEach, expect, it, vi } from "vitest";
import "./gift-side-nav.js";

afterEach(() => document.body.replaceChildren());
async function renderNav(attrs = "") {
  const wrapper = document.createElement("div");
  wrapper.innerHTML = `<gift-side-nav ${attrs}></gift-side-nav>`;
  document.body.append(wrapper);
  const nav = wrapper.querySelector("gift-side-nav");
  await nav.updateComplete;
  return nav;
}

// The theme switcher's Carbon tooltips render a tick after the nav does. Carbon's tooltips listen for
// document clicks and read their shadow slot, so let them finish rendering before a test clicks.
async function settleThemeSwitcher(nav) {
  const switcher = nav.querySelector("gift-theme-switcher");
  await switcher.updateComplete;
  const items = [...switcher.querySelectorAll("cds-content-switcher-item")];
  await Promise.all(items.map((item) => item.updateComplete));
  await Promise.all(
    items.map((item) => item.shadowRoot?.querySelector("cds-tooltip")?.updateComplete)
  );
}

const labels = (nav) =>
  [...nav.querySelectorAll("cds-side-nav-link")].map((link) => link.textContent.trim());

it("is built on Carbon's side nav with an accessible name and all five links", async () => {
  const nav = await renderNav();
  expect(nav.querySelector("cds-side-nav")).toHaveAttribute("aria-label", "Gift App sidebar");
  expect(labels(nav)).toEqual([
    "Dashboard", "My Wish List", "People", "Upcoming Dates", "Preferences",
  ]);
});

it("marks the active link", async () => {
  const nav = await renderNav('active="people"');
  const active = [...nav.querySelectorAll("cds-side-nav-link")].filter((link) => link.hasAttribute("active"));
  expect(active.map((link) => link.textContent.trim())).toEqual(["People"]);
});

it("keeps decorative icons out of the accessibility tree", async () => {
  const nav = await renderNav();
  const icons = nav.querySelectorAll("svg");
  expect(icons.length).toBeGreaterThan(0);
  icons.forEach((icon) => expect(icon).toHaveAttribute("aria-hidden", "true"));
});

it("navigates to the correct page when clicked", async () => {
  const nav = await renderNav();
  await settleThemeSwitcher(nav);

  // Mock window.location so it doesn't try to actually redirect during the test
  const originalLocation = window.location;
  delete window.location;
  window.location = { href: "" };

  const controls = [...nav.querySelectorAll("cds-side-nav-link")];

  const expectedRoutes = ["/dashboard", "/my-wishlist", "/people", "/upcoming-dates", "/full-preferences"];
  expect(controls).toHaveLength(expectedRoutes.length);

  for (let i = 0; i < controls.length; i++) {
    const control = controls[i];
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    control.dispatchEvent(click);

    expect(click.defaultPrevented).toBe(true);
    expect(window.location.href).toBe(expectedRoutes[i]);
  }

  // Restore original window location object
  window.location = originalLocation;
});

it("pins the theme switcher below the links", async () => {
  const nav = await renderNav();
  const footer = nav.querySelector(".page-sidenav-footer");
  expect(footer.querySelector("gift-theme-switcher")).not.toBeNull();
  const items = nav.querySelector("cds-side-nav-items");
  expect(items.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

it("marks Preferences active on the Full Preferences page", async () => {
  const nav = await renderNav('active="preferences"');
  const link = nav.querySelector('[data-testid="side-nav-preferences-link"]');
  expect(link).toHaveAttribute("href", "/full-preferences");
  expect(link).toHaveAttribute("active");
  expect(link).toHaveAttribute("aria-current", "page");
});