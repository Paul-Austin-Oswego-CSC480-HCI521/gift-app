import { afterEach, describe, expect, it, vi } from "vitest";
import { allGifts } from "../../mocks/all-gifts.js";
import "./gift-all-gifts.js";

afterEach(() => {
  document.body.replaceChildren();
});

async function render(props = {}) {
  const el = document.createElement("gift-all-gifts");
  Object.assign(el, { dates: allGifts, ...props });
  document.body.append(el);
  await el.updateComplete;
  return el;
}

// Rows added by a re-render bring tooltips that must render before the next document click.
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const tableRows = (el) => el.shadowRoot.querySelector("gift-dates-table").dates;
const search = (el, value) => {
  el.shadowRoot
    .querySelector("cds-search")
    .dispatchEvent(new CustomEvent("cds-search-input", { detail: { value }, bubbles: true, composed: true }));
  return el.updateComplete;
};

describe("gift-all-gifts", () => {
  it("renders the title, three metric tiles and the first page of rows", async () => {
    const el = await render();

    expect(el.shadowRoot.querySelector("h1")).toHaveTextContent("All Gifts");
    expect(el.shadowRoot.querySelectorAll('gift-tile[type="metric"]')).toHaveLength(3);
    expect(tableRows(el)).toHaveLength(5);
  });

  it("derives the metric values from the dates", async () => {
    const el = await render();
    const values = [...el.shadowRoot.querySelectorAll(".metric-value")].map((v) => v.textContent);

    // 4 gifts within 30 days, 1 still to buy, none without a date
    expect(values).toEqual(["4", "1", "0"]);
  });

  it("filters rows by search text and resets to the first page", async () => {
    const el = await render();
    await search(el, "lee");

    expect(tableRows(el).map((d) => d.person)).toEqual(["Lee Johnson"]);
  });

  it("searches by gift name", async () => {
    const el = await render();
    await search(el, "cookbook");

    expect(tableRows(el).map((d) => d.person)).toEqual(["Lee Johnson"]);
  });

  it("filters by purchase status and closes the filter on a click", async () => {
    const el = await render();
    const choose = async (value) => {
      await settle();
      el.shadowRoot.querySelector("cds-icon-button").click();
      await el.updateComplete;
      el.shadowRoot
        .querySelector("cds-radio-button-group")
        .dispatchEvent(new CustomEvent("cds-radio-button-group-changed", { detail: { value } }));
      await el.updateComplete;
      // Still open: arrow keys change the selection without clicking.
      expect(el.shadowRoot.querySelector("cds-popover").open).toBe(true);
      el.shadowRoot.querySelector("cds-radio-button-group").dispatchEvent(new MouseEvent("click", { detail: 1 }));
      await el.updateComplete;
      expect(el.shadowRoot.querySelector("cds-popover").open).toBe(false);
    };

    await choose("unpurchased");
    expect(tableRows(el).map((d) => d.person)).toEqual(["Mom"]);
    await choose("purchased");
    expect(tableRows(el)).toHaveLength(4);
    await choose("all");
    expect(tableRows(el)).toHaveLength(5);
  });

  it("opens again with one click after an outside click closed the filter", async () => {
    const el = await render();
    const popover = el.shadowRoot.querySelector("cds-popover");
    const button = el.shadowRoot.querySelector("cds-icon-button");
    await settle();
    button.click();
    await el.updateComplete;
    await popover.updateComplete;

    document.body.click();
    await el.updateComplete;
    expect(popover.open).toBe(false);

    button.click();
    await el.updateComplete;
    expect(popover.open).toBe(true);
  });

  it("tells screen readers on the real button whether the filter is open", async () => {
    const el = await render();
    const host = el.shadowRoot.querySelector("cds-icon-button");
    const expanded = () => host.shadowRoot.querySelector("button").getAttribute("aria-expanded");
    await vi.waitFor(() => expect(expanded()).toBe("false"));

    host.click();
    await vi.waitFor(() => expect(expanded()).toBe("true"));
    await settle();
    document.body.click();
    await vi.waitFor(() => expect(expanded()).toBe("false"));
  });

  it("shows a message instead of the table when nothing matches", async () => {
    const el = await render();
    await search(el, "zzz");

    expect(el.shadowRoot.querySelector("gift-dates-table")).toBeNull();
    expect(el.shadowRoot.querySelector("cds-inline-notification")).toHaveAttribute("title", "No matching gifts");
  });

  it("pages the list when the page size is smaller than the total", async () => {
    const el = await render();
    el.shadowRoot
      .querySelector("cds-pagination")
      .dispatchEvent(
        new CustomEvent("cds-pagination-changed-current", { detail: { page: 1, pageSize: 2 }, bubbles: true })
      );
    await el.updateComplete;

    expect(tableRows(el)).toHaveLength(2);
  });

  it("shows the error and hides the list", async () => {
    const el = await render({ error: "boom" });

    expect(el.shadowRoot.querySelector("cds-inline-notification")).toHaveAttribute("subtitle", "boom");
    expect(el.shadowRoot.querySelector("gift-dates-table")).toBeNull();
  });

  it("focuses a row's edit button, or the search box when the row is not listed", async () => {
    const el = await render();
    // jsdom does not delegate focus into Carbon's shadow roots, so check which element was asked.
    const focus = vi.spyOn(HTMLElement.prototype, "focus");
    // Carbon passes focus() on to the control inside its shadow root.
    const focused = () => focus.mock.contexts.at(-1).getRootNode().host;

    await el.focusEdit("mom-birthday");
    expect(focused()).toHaveAttribute("data-testid", "dates-row-mom-birthday-edit-button");

    await el.focusEdit("gone");
    expect(focused().localName).toBe("cds-search");
    focus.mockRestore();
  });

  it("moves back a page when new dates leave the current one empty", async () => {
    const el = await render();
    el.shadowRoot
      .querySelector("cds-pagination")
      .dispatchEvent(
        new CustomEvent("cds-pagination-changed-current", { detail: { page: 3, pageSize: 2 }, bubbles: true })
      );
    await el.updateComplete;

    el.dates = allGifts.slice(0, 3);
    await el.updateComplete;

    expect(tableRows(el).map((d) => d.id)).toEqual([allGifts[2].id]);
  });

  it("announces a success message through a live region that is there before the message", async () => {
    const el = await render();
    const region = el.shadowRoot.querySelector('[data-testid="all-gifts-live-region"]');
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region.querySelector("cds-inline-notification")).toBeNull();

    el.success = '"Hat" for Mom was updated.';
    await el.updateComplete;
    const banner = region.querySelector("cds-inline-notification");
    // role="group" stops Carbon nesting a second live region inside ours.
    expect(banner).toHaveAttribute("role", "group");
    expect(banner).toHaveAttribute("subtitle", el.success);

    banner.dispatchEvent(new CustomEvent("cds-notification-closed", { bubbles: true, composed: true }));
    await el.updateComplete;
    expect(el.success).toBe("");
    expect(region.querySelector("cds-inline-notification")).toBeNull();
  });
});
