import { afterEach, describe, expect, it, vi } from "vitest";
import "./gift-dashboard.js";

afterEach(() => {
  document.body.replaceChildren();
});

const user = {
  fullName: "Test User 1",
  people: [
    {
      fullName: "Alex Rivera",
      gifts: [
        {
          name: "Coffee set",
          type: "Physical",
          status: { stage: "Need to buy" },
          occasion: { name: "Birthday", date: "2099-11-14" },
          purchaseDate: null,
        },
      ],
    },
    { fullName: "Sam Patel", gifts: [] },
  ],
};

const wishlist = [{ id: 1, giftName: "Azul", status: "Wanted" }];

async function renderDashboard(props = {}) {
  const dashboard = document.createElement("gift-dashboard");
  Object.assign(dashboard, props);
  document.body.append(dashboard);
  await dashboard.updateComplete;
  return dashboard;
}

const cards = (dashboard) => [...dashboard.shadowRoot.querySelectorAll("dashboard-card")];
const rowHeadings = (card) =>
  [...card.querySelectorAll("dashboard-row")].map((row) => row.getAttribute("heading"));

describe("gift-dashboard", () => {

  it("shows an info notification when the user has no people", async () => {
    const dashboard = await renderDashboard({ user: { fullName: "Test User 1", people: [] } });
    const note = dashboard.shadowRoot.querySelector("cds-inline-notification");
    expect(note).toHaveAttribute("kind", "info");
    expect(note).toHaveAttribute("title", "No people found");
  });

  it("shows an error notification with the message", async () => {
    const dashboard = await renderDashboard({ error: "API request to /user/1 failed: 500" });
    const note = dashboard.shadowRoot.querySelector("cds-inline-notification");
    expect(note).toHaveAttribute("kind", "error");
    expect(note).toHaveAttribute("subtitle", "API request to /user/1 failed: 500");
  });

  it("uses Carbon components instead of raw controls", async () => {
    const dashboard = await renderDashboard({ user });
    expect(dashboard.shadowRoot.querySelectorAll("button, a, table, ul, input")).toHaveLength(0);
  });

  it("shows a welcome heading and the three cards with their totals", async () => {
    const dashboard = await renderDashboard({ user, wishlist });
    expect(dashboard.shadowRoot.querySelector("h1").textContent).toBe("Welcome!");
    const list = cards(dashboard);
    expect(list.map((c) => c.getAttribute("heading"))).toEqual([
      "People",
      "Gifts to Buy",
      "My Wishlist",
    ]);
    expect(list.map((c) => c.total)).toEqual([2, 1, 1]);
  });

  it("lists people, gifts to buy and wishlist items as rows", async () => {
    const [people, gifts, wished] = cards(await renderDashboard({ user, wishlist }));
    expect(rowHeadings(people)).toEqual(["Alex Rivera", "Sam Patel"]);
    expect(rowHeadings(gifts)).toEqual(["Coffee set"]);
    expect(gifts.querySelector("dashboard-row")).toHaveAttribute("subtitle", "November 14th, 2099");
    expect(rowHeadings(wished)).toEqual(["Azul"]);
    expect(wished.querySelector("dashboard-row")).toHaveAttribute("subtitle", "Wanted");
  });

  it("leaves purchased gifts out of Gifts to Buy", async () => {
    const dashboard = await renderDashboard({
      user: {
        people: [
          {
            fullName: "Alex",
            gifts: [
              { name: "Book", status: { stage: "purchased" } },
              { name: "Mug", status: { stage: "updated" } },
            ],
          },
        ],
      },
    });
    const gifts = cards(dashboard)[1];
    expect(gifts.total).toBe(1);
    expect(rowHeadings(gifts)).toEqual(["Mug"]);
  });

  it("links Gifts to Buy to All Gifts and the wishlist card to My Wish List", async () => {
    const [, gifts, wished] = cards(await renderDashboard({ user }));
    expect(gifts).toHaveAttribute("view-all-href", "/all-gifts");
    expect(wished).toHaveAttribute("view-all-href", "/my-wishlist");
  });

  it("says the wishlist could not load instead of showing a zero", async () => {
    const dashboard = await renderDashboard({ user, wishlistError: "Offline" });
    const banner = dashboard.shadowRoot.querySelector('[data-testid="dashboard-wishlist-error-banner"]');
    expect(banner).toHaveAttribute("subtitle", "Offline");
    expect(cards(dashboard)[2].total).toBe("—");
  });

  it("disables the Add buttons while loading", async () => {
    const dashboard = await renderDashboard({ loading: true });
    expect(dashboard.shadowRoot.querySelector("cds-inline-loading")).toHaveAttribute(
      "assistive-text",
      "Loading people and gifts"
    );
    expect(cards(dashboard).every((c) => c.disabled)).toBe(true);
  });

  it("emits add-person, add-gift and add-item when a card's Add button fires", async () => {
    const dashboard = await renderDashboard({ user });
    const handlers = {
      "add-person": vi.fn(),
      "add-gift": vi.fn(),
      "add-item": vi.fn(),
    };
    for (const [name, fn] of Object.entries(handlers)) {
      document.body.addEventListener(name, fn);
    }
    cards(dashboard).forEach((card) =>
      card.dispatchEvent(new CustomEvent("add-click", { bubbles: true, composed: true }))
    );
    for (const fn of Object.values(handlers)) expect(fn).toHaveBeenCalledTimes(1);
  });

  async function clickArrow(dashboard, testId) {
    const row = dashboard.shadowRoot.querySelector(`dashboard-row[test-id="${testId}"]`);
    await row.updateComplete;
    row.shadowRoot.querySelector(`[data-testid="${testId}-open-button"]`).click();
  }

  it("emits person-select with that row's person when a person's arrow is clicked", async () => {
    const dashboard = await renderDashboard({ user });
    const onSelect = vi.fn();
    dashboard.addEventListener("person-select", onSelect);
    await clickArrow(dashboard, "dashboard-people-row-1");
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0][0].detail.person).toBe(user.people[1]);
  });

  it("emits wishlist-select, not add-item, when a wishlist arrow is clicked", async () => {
    const dashboard = await renderDashboard({ user, wishlist });
    const onSelect = vi.fn();
    const onAdd = vi.fn();
    dashboard.addEventListener("wishlist-select", onSelect);
    dashboard.addEventListener("add-item", onAdd);
    await clickArrow(dashboard, "dashboard-wishlist-row-0");
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onAdd).not.toHaveBeenCalled();
  });

  it("announces a success message in a polite region and clears it when dismissed", async () => {
    const dashboard = await renderDashboard({ user });
    const region = dashboard.shadowRoot.querySelector('[data-testid="dashboard-live-region"]');
    expect(region).toHaveAttribute("aria-live", "polite");
    dashboard.success = "Grace Hopper was added.";
    await dashboard.updateComplete;
    const banner = region.querySelector('[data-testid="dashboard-success-banner"]');
    expect(banner).toHaveAttribute("role", "group");
    banner.dispatchEvent(new CustomEvent("cds-notification-closed", { bubbles: true, composed: true }));
    expect(dashboard.success).toBe("");
  });
});
