
import { describe, it, expect, afterEach, beforeAll, vi } from "vitest";
import "./gift-people-profile.js";
import { modalRendered, modalRoot } from "../../../test/modal.js";

// jsdom does not implement ResizeObserver, which Carbon's modal body uses.
beforeAll(() => vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} }));

let profile;

afterEach(() => {
  profile?.remove();
  profile = null;
});

async function createProfile(person = null) {
  profile = document.createElement("gift-people-profile");
  profile.person = person;
  profile.loading = false;
  document.body.appendChild(profile);
  await profile.updateComplete;
  return profile;
}

describe("gift-people-profile", () => {
  it("registers the component", () => {
    expect(customElements.get("gift-people-profile")).toBeDefined();
  });

  it("displays the person's name", async () => {
    const el = await createProfile({
      fullName: "Vanessa Maike",
      attributes: [],
      gifts: [],
    });
    expect(el.shadowRoot.querySelector("h1").textContent)
      .toContain("Vanessa Maike");
  });

  it("shows loading state", async () => {
    const el = await createProfile();
    el.loading = true;
    await el.updateComplete;
    expect(el.shadowRoot.textContent).toContain("Loading person profile");
  });

  it("shows an error message", async () => {
    const el = await createProfile();
    el.error = "Person not found";
    await el.updateComplete;
    expect(el.shadowRoot.textContent).toContain("Person not found");
  });

  it("passes gifts to the wishlist table", async () => {
    const el = await createProfile({
      fullName: "Vanessa Maike",
      attributes: [],
      gifts: [{ id: 1, name: "Headphones" }],
    });
    const table = el.shadowRoot.querySelector("gift-wishlist-table");
    expect(table.items).toHaveLength(1);
    expect(table.items[0].giftName).toBe("Headphones");
  });

  it("lists the sizes the backend returns, skipping empty ones", async () => {
    const el = await createProfile({
      fullName: "Vanessa Maike",
      attributes: [],
      gifts: [],
      preferences: { shirtSize: "M", pantSize: "", shoeSize: "9", dressSize: null },
    });
    const card = el.shadowRoot.querySelector('[data-testid="people-profile-sizes-card"] p');
    expect(card.textContent.trim()).toBe("Shirt: M, Shoe: 9");
  });

  it("handles missing preferences", async () => {
    const el = await createProfile({
      fullName: "Vanessa Maike",
      attributes: [],
      gifts: [],
    });
    expect(el.shadowRoot.textContent).toContain("Not provided");
  });
});

describe("gift-people-profile sticky header", () => {
  it("keeps the breadcrumb, name and relationship in one sticky page header", async () => {
    const el = await createProfile({ fullName: "Vanessa Maike", attributes: [], gifts: [] });
    const header = el.shadowRoot.querySelector("header.page-header");
    expect(header.querySelector('[data-testid="people-profile-breadcrumb"]')).not.toBeNull();
    expect(header.querySelector("h1")).toHaveTextContent("Vanessa Maike");
    expect(header.querySelector('[data-testid="people-profile-relationship"]')).not.toBeNull();
  });
});

describe("gift-people-profile gifts, errors and delete", () => {
  const person = { fullName: "Vanessa Maike", attributes: [], gifts: [{ id: 1, name: "Headphones" }, { id: 2, name: "Boots", price: 12, status: { stage: "purchased" } }] };

  it("shows each gift's stored status and price, and marks priority as preview", async () => {
    const el = await createProfile(person);
    const table = el.shadowRoot.querySelector("gift-wishlist-table");
    expect(table.items.map((item) => [item.status, item.value])).toEqual([
      ["Wanted", 0],
      ["Received", 12],
    ]);
    table._edit();
    await modalRendered(table);
    expect(modalRoot(table).querySelector('[data-testid="wishlist-editor-priority-select"]').getAttribute("label-text")).toBe("Priority (preview)");
    expect(modalRoot(table).querySelector(".note").textContent).toContain("not saved");
  });

  it("keeps the loaded person on screen and announces a later error", async () => {
    const el = await createProfile(person);
    const region = el.shadowRoot.querySelector('[data-testid="people-profile-live-region"]');
    el.error = "Could not load this person's profile.";
    await el.updateComplete;
    expect(el.shadowRoot.querySelector('[data-testid="people-profile-preferences"]')).not.toBeNull();
    expect(el.shadowRoot.querySelector("gift-wishlist-table")).not.toBeNull();
    expect(region.querySelector('[data-testid="people-profile-refresh-error"]')).toHaveAttribute("role", "group");
  });

  it("asks for confirmation before emitting person-delete", async () => {
    const el = await createProfile(person);
    let deletes = 0;
    el.addEventListener("person-delete", () => { deletes += 1; });
    el.shadowRoot.querySelector('[data-testid="people-profile-delete-button"]').dispatchEvent(new MouseEvent("click"));
    await modalRendered(el);
    const modal = modalRoot(el).querySelector('[data-testid="people-profile-delete-modal"]');
    expect(modal).toHaveAttribute("aria-label", "Delete Vanessa Maike?");
    expect(modal.textContent).toContain("deletes every gift");
    expect(deletes).toBe(0);
    modalRoot(el).querySelector('[data-testid="people-profile-delete-confirm-button"]').dispatchEvent(new MouseEvent("click"));
    expect(deletes).toBe(1);
  });
});
