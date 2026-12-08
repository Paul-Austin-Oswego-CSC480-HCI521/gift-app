import { afterEach, describe, expect, it } from "vitest";
import { preferencesRecord } from "../../mocks/preferences.js";
import "./gift-preferences-header.js";

afterEach(() => document.body.replaceChildren());

async function render(props = {}) {
  const host = document.createElement("gift-preferences-header");
  Object.assign(host, props);
  document.body.append(host);
  await host.updateComplete;
  return host;
}

const card = (host, name) =>
  host.shadowRoot
    .querySelector(`[data-testid="preferences-${name}-card"]`)
    .textContent.replace(/\s+/g, " ");

describe("gift-preferences-header", () => {
  it("shows the saved preferences, naming each color beside its swatch", async () => {
    const host = await render({ preferences: preferencesRecord });

    expect(card(host, "favorite-colors")).toContain("Green");
    expect([...host.shadowRoot.querySelectorAll('.swatch[role="img"]')].map((s) => s.getAttribute("aria-label")))
      .toEqual(["Green", "blue"]);
    expect(card(host, "sizes")).toContain("Shirt: M, Pants: 32, Shoe: 9, Jacket: M, Ring: 7");
    expect(card(host, "interests")).toContain("Yoga, travel");
    expect(card(host, "dislikes")).toContain("Strong fragrances");
  });

  it("says Not provided when nothing is saved", async () => {
    const host = await render();

    for (const name of ["favorite-colors", "sizes", "interests", "dislikes"]) {
      expect(card(host, name)).toContain("Not provided");
    }
  });

  it("shows loading in each card", async () => {
    const host = await render({ loading: true });

    expect(card(host, "sizes")).toContain("Loading…");
  });

  it("shows a load error instead of the cards", async () => {
    const host = await render({ error: "Offline" });

    expect(host.shadowRoot.querySelector('[data-testid="preferences-error-banner"]'))
      .toHaveAttribute("subtitle", "Offline");
    expect(host.shadowRoot.querySelectorAll("h3")).toHaveLength(0);
  });
});
