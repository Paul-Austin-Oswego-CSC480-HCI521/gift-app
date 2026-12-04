import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { modalRendered, modalRoot, ResizeObserverStub } from "../../../test/modal.js";
import "./gift-people.js";

beforeAll(() => vi.stubGlobal("ResizeObserver", ResizeObserverStub));

const people = [
  { firstName: "River", lastName: "Stone", fullName: "River Stone" },
  { firstName: "Ada", lastName: "Lovelace", fullName: "Ada Lovelace" },
  { firstName: "Tulsi", lastName: "Rao" },
];

afterEach(() => {
  document.body.replaceChildren();
});

async function renderPeople(props = {}) {
  const el = document.createElement("gift-people");
  Object.assign(el, { people, ...props });
  document.body.append(el);
  await el.updateComplete;
  return el;
}

const personTiles = (el) => [...el.shadowRoot.querySelectorAll("gift-tile[type='person']")];

describe("gift-people", () => {
  it("renders one person tile per person, sorted by first name, plus an add tile", async () => {
    const el = await renderPeople();

    expect(personTiles(el).map((tile) => tile.textContent.trim())).toEqual([
      "Ada Lovelace",
      "River Stone",
      "Tulsi Rao",
    ]);
    expect(el.shadowRoot.querySelector("gift-tile[type='add']")).not.toBeNull();
  });

  it("links person tiles to their profile pages", async () => {
    const el = await renderPeople();
    for (const tile of personTiles(el)) {
      const href = tile.getAttribute("href");
      expect(href).toMatch(/^\/gift-people-profile\?personId=/);
    }
  });

  it("filters by search text", async () => {
    const el = await renderPeople({ search: "riv" });
    expect(personTiles(el).map((tile) => tile.textContent.trim())).toEqual(["River Stone"]);
  });

  it("names the clear button, and clearing the search shows everyone again", async () => {
    const el = await renderPeople({ search: "riv" });
    const search = el.shadowRoot.querySelector("cds-search");
    await search.updateComplete;
    const clear = search.shadowRoot.querySelector("button");
    expect(clear).toHaveAttribute("aria-label", "Clear search");

    clear.click();
    await el.updateComplete;
    expect(el.search).toBe("");
    expect(personTiles(el)).toHaveLength(people.length);
  });

  it("shows an empty message with no people, and a no-match message for a search", async () => {
    const el = await renderPeople({ people: [] });
    expect(el.shadowRoot.querySelector(".message")).toHaveTextContent("No people yet.");

    el.people = people;
    el.search = "zzz";
    await el.updateComplete;
    expect(el.shadowRoot.querySelector(".message")).toHaveTextContent("No matching people found.");
  });

  it("shows a loading indicator instead of the grid on the first load", async () => {
    const el = await renderPeople({ loading: true, people: [] });
    expect(el.shadowRoot.querySelector("cds-inline-loading")).not.toBeNull();
    expect(el.shadowRoot.querySelector(".grid")).toBeNull();
  });

  it("keeps existing cards visible while the list refreshes", async () => {
    const el = await renderPeople({ loading: true });
    expect(el.shadowRoot.querySelector("cds-inline-loading")).not.toBeNull();
    expect(personTiles(el)).toHaveLength(3);
  });

  it("keeps existing cards visible when the page reports an error", async () => {
    const el = await renderPeople({ error: "API request to /user/1/person failed: 500" });
    expect(el.shadowRoot.querySelector('[data-testid="people-error-banner"]')).not.toBeNull();
    expect(personTiles(el)).toHaveLength(3);
  });

  it("clears the error when the banner is dismissed, and shows a later error again", async () => {
    const el = await renderPeople({ error: "first" });
    el.shadowRoot.querySelector('[data-testid="people-error-banner"]').dispatchEvent(
      new CustomEvent("cds-notification-closed", { bubbles: true, composed: true }),
    );
    await el.updateComplete;
    expect(el.error).toBe("");
    expect(el.shadowRoot.querySelector('[data-testid="people-error-banner"]')).toBeNull();

    el.error = "second";
    await el.updateComplete;
    expect(el.shadowRoot.querySelector('[data-testid="people-error-banner"]')).not.toBeNull();
  });

  it("shows a dismissible success message", async () => {
    const el = await renderPeople({ success: "Grace Hopper was added." });
    const banner = el.shadowRoot.querySelector('[data-testid="people-success-banner"]');
    expect(banner).not.toBeNull();
    banner.dispatchEvent(new CustomEvent("cds-notification-closed", { bubbles: true, composed: true }));
    await el.updateComplete;
    expect(el.success).toBe("");
  });

  it("opens the Add Person dialog from the add tile and closes it again", async () => {
    const el = await renderPeople();
    expect(modalRoot(el)).toBeNull();
    el.shadowRoot.querySelector("gift-tile[type='add']").dispatchEvent(
      new CustomEvent("gift-tile-add", { bubbles: true, composed: true }),
    );
    await modalRendered(el);
    expect(modalRoot(el).querySelector('[data-testid="people-add-form"]')).not.toBeNull();

    modalRoot(el).querySelector('[data-testid="people-cancel-button"]').dispatchEvent(new MouseEvent("click"));
    await modalRendered(el);
    expect(el.showForm).toBe(false);
    expect(modalRoot(el)).toBeNull();
  });

  it("passes the dialog's person-submit to the page", async () => {
    const el = await renderPeople();
    el.openForm();
    await modalRendered(el);
    modalRoot(el).querySelector('[name="firstName"]').value = "Grace";
    modalRoot(el).querySelector('[name="lastName"]').value = "Hopper";
    const handler = vi.fn();
    el.addEventListener("person-submit", handler);
    modalRoot(el).querySelector('[data-testid="people-save-button"]').dispatchEvent(new MouseEvent("click"));

    expect(handler).toHaveBeenCalledOnce();
  });

  it("shows a failed save inside the dialog", async () => {
    const el = await renderPeople();
    el.openForm();
    el.saveError = "Could not add Grace Hopper";
    await modalRendered(el);
    expect(modalRoot(el).querySelector('[data-testid="people-form-error"]'))
      .toHaveAttribute("subtitle", "Could not add Grace Hopper");
  });
});

describe("gift-people sticky header", () => {
  it("keeps the title, search and Add Person button in one sticky page header", async () => {
    const el = await renderPeople();
    const header = el.shadowRoot.querySelector("header.page-header");
    expect(header.querySelector("h1")).not.toBeNull();
    expect(header.querySelector("cds-search")).not.toBeNull();
    expect(header.querySelector("cds-button")).not.toBeNull();
  });
});


describe("gift-people announcements, retry and Enter", () => {
  const region = (el) => el.shadowRoot.querySelector('[data-testid="people-live-region"]');

  it("keeps a polite live region in place and adds messages into it", async () => {
    const el = await renderPeople();
    const before = region(el);
    expect(before).toHaveAttribute("aria-live", "polite");

    el.error = "Could not add Grace Hopper";
    el.success = "Ada Lovelace was added.";
    await el.updateComplete;

    expect(region(el)).toBe(before);
    for (const id of ["people-error-banner", "people-success-banner"]) {
      const banner = before.querySelector(`[data-testid="${id}"]`);
      // Not Carbon's default role="status", which would be a second live region inside this one.
      expect(banner).toHaveAttribute("role", "group");
    }
  });

  it("offers a retry after a failed first load instead of saying there are no people", async () => {
    const el = await renderPeople({ people: [], loadFailed: true, error: "Could not load your people" });
    expect(el.shadowRoot.querySelector('[data-testid="people-empty-message"]')).toBeNull();
    const reload = vi.fn();
    el.addEventListener("people-reload", reload);
    // Non-bubbling: jsdom cannot run Carbon's document-level tooltip handler.
    el.shadowRoot.querySelector('[data-testid="people-retry-button"]').dispatchEvent(new MouseEvent("click"));
    expect(reload).toHaveBeenCalledOnce();
  });

  it("returns focus to Add Person when the form closes or a message is dismissed", async () => {
    const el = await renderPeople({ success: "Saved" });
    const add = el.shadowRoot.querySelector('[data-testid="people-add-button"]');
    const focus = vi.spyOn(add, "focus");
    el.openForm();
    el.closeForm();
    await el.updateComplete;
    el.shadowRoot.querySelector('[data-testid="people-success-banner"]').dispatchEvent(
      new CustomEvent("cds-notification-closed", { bubbles: true, composed: true }),
    );
    await vi.waitFor(() => expect(focus).toHaveBeenCalledTimes(2));
  });

  it("saves on Enter in a field, once", async () => {
    const el = await renderPeople();
    el.openForm();
    await modalRendered(el);
    const first = modalRoot(el).querySelector('[name="firstName"]');
    first.value = "Grace";
    modalRoot(el).querySelector('[name="lastName"]').value = "Hopper";
    const handler = vi.fn();
    el.addEventListener("person-submit", handler);
    const enter = () => first.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, composed: true, cancelable: true }));
    enter();
    enter();
    expect(handler).toHaveBeenCalledOnce();
  });
});
