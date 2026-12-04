import { afterEach, describe, expect, it, vi } from "vitest";
import "./gift-people.js";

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

  it("opens the form from the add tile and emits add-person with trimmed values", async () => {
    const el = await renderPeople();
    el.shadowRoot.querySelector("gift-tile[type='add']").dispatchEvent(
      new CustomEvent("gift-tile-add", { bubbles: true, composed: true }),
    );
    await el.updateComplete;
    expect(el.shadowRoot.querySelector("form")).not.toBeNull();

    el.shadowRoot.querySelector('[name="firstName"]').value = " Grace ";
    el.shadowRoot.querySelector('[name="lastName"]').value = "Hopper ";
    el.shadowRoot.querySelector('[name="email"]').value = " grace@example.com ";
    let detail;
    el.addEventListener("add-person", (event) => (detail = event.detail));
    el.shadowRoot.querySelector("form").requestSubmit?.() ?? el.submitPerson(new Event("submit"));

    expect(detail).toEqual({ firstName: "Grace", lastName: "Hopper", email: "grace@example.com" });
  });

  it("rejects an invalid email without emitting add-person", async () => {
    const el = await renderPeople();
    el.openForm();
    await el.updateComplete;
    el.shadowRoot.querySelector('[name="firstName"]').value = "Grace";
    el.shadowRoot.querySelector('[name="lastName"]').value = "Hopper";
    el.shadowRoot.querySelector('[name="email"]').value = "grace@";
    let emitted = false;
    el.addEventListener("add-person", () => (emitted = true));
    el.submitPerson(new Event("submit"));

    expect(emitted).toBe(false);
    expect(el.formError).toBe("Please enter a valid email address.");
  });

  it("requires both names", async () => {
    const el = await renderPeople();
    el.openForm();
    await el.updateComplete;
    let emitted = false;
    el.addEventListener("add-person", () => (emitted = true));
    el.submitPerson(new Event("submit"));

    expect(emitted).toBe(false);
    expect(el.formError).toBe("Please enter both first and last name.");
  });

  it("keeps the cards and the form when validation fails", async () => {
    const el = await renderPeople();
    el.openForm();
    await el.updateComplete;
    el.submitPerson(new Event("submit"));
    await el.updateComplete;

    expect(el.shadowRoot.querySelector('[data-testid="people-form-error"]')).not.toBeNull();
    expect(el.shadowRoot.querySelector("form")).not.toBeNull();
    expect(personTiles(el)).toHaveLength(3);
  });

  async function fillAndOpen(el) {
    el.openForm();
    await el.updateComplete;
    el.shadowRoot.querySelector('[name="firstName"]').value = "Grace";
    el.shadowRoot.querySelector('[name="lastName"]').value = "Hopper";
  }

  it("emits add-person once for repeated submits while a save is pending", async () => {
    const el = await renderPeople();
    await fillAndOpen(el);
    const handler = vi.fn();
    el.addEventListener("add-person", handler);

    el.submitPerson(new Event("submit"));
    el.submitPerson(new Event("submit"));
    el.submitPerson(new Event("submit"));
    await el.updateComplete;

    expect(handler).toHaveBeenCalledTimes(1);
    expect(el.saving).toBe(true);
    expect(el.shadowRoot.querySelector('[data-testid="people-save-button"]')).toHaveAttribute("disabled");
    expect(el.shadowRoot.querySelector('[data-testid="people-save-button"]')).toHaveTextContent("Saving…");
  });

  it("allows another submit once the save has settled", async () => {
    const el = await renderPeople();
    await fillAndOpen(el);
    const handler = vi.fn();
    el.addEventListener("add-person", handler);

    el.submitPerson(new Event("submit"));
    el.saving = false;
    el.submitPerson(new Event("submit"));

    expect(handler).toHaveBeenCalledTimes(2);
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
    await el.updateComplete;
    const first = el.shadowRoot.querySelector('[name="firstName"]');
    first.value = "Grace";
    el.shadowRoot.querySelector('[name="lastName"]').value = "Hopper";
    const handler = vi.fn();
    el.addEventListener("add-person", handler);
    const enter = () => first.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, composed: true, cancelable: true }));
    enter();
    enter();
    expect(handler).toHaveBeenCalledOnce();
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