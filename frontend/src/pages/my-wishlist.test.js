import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { deferred, httpError, loadPage, settle } from "./page-test-helpers.js";

// jsdom does not implement ResizeObserver, which Carbon's modal body uses.
beforeAll(() => vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} }));
afterEach(() => document.body.replaceChildren());

const draft = { giftName: "Azul", value: "25.00", priority: "High", status: "Wanted", added: "2026-10-27" };

// Fake API: GET returns the stored items; POST goes through `onPost`.
function fakeApi(onPost) {
  const state = { items: [], posts: [], gets: 0 };
  const apiFetch = vi.fn(async (_path, options = {}) => {
    if (options.method === "POST") {
      state.posts.push(JSON.parse(options.body));
      return onPost(state, JSON.parse(options.body));
    }
    state.gets += 1;
    return structuredClone(state.items);
  });
  return { state, apiFetch };
}

const store = (state, body) => {
  const saved = { id: state.items.length + 1, ...body };
  state.items.push(saved);
  return saved;
};

async function openPage(api) {
  await loadPage("./my-wishlist.js", { apiFetch: api.apiFetch, bodyHtml: "<gift-my-wishlist></gift-my-wishlist>" });
  const page = document.querySelector("gift-my-wishlist");
  await vi.waitFor(() => expect(api.state.gets).toBe(1));
  await settle();
  await page.updateComplete;
  const table = page.shadowRoot.querySelector("gift-wishlist-table");
  table._edit();
  await table.updateComplete;
  return { page, table };
}

// What the table's Save button does after validation.
const save = (table, detail = draft) =>
  table.dispatchEvent(new CustomEvent("wishlist-save", { detail, bubbles: true, composed: true }));

describe("my wish list: saving an item", () => {
  it("closes the editor, shows the item and confirms the save", async () => {
    const api = fakeApi(store);
    const { page, table } = await openPage(api);

    save(table);
    await vi.waitFor(() => expect(table._draft).toBeNull());
    await page.updateComplete;

    expect(page.saving).toBe(false);
    expect(page.items).toEqual([expect.objectContaining({ id: 1, giftName: "Azul", priority: "High", status: "Wanted", added: "2026-10-27" })]);
    expect(page.shadowRoot.querySelector('[data-testid="my-wishlist-save-success"]')).toHaveAttribute("role", "group");
    expect(page.saveSuccess).toContain("High priority");
    expect(api.state.posts[0]).toEqual({ giftName: "Azul", value: "25.00", priority: "High", status: { stage: "updated" } });
  });

  it("creates the item once when Save is clicked repeatedly", async () => {
    const pending = deferred();
    const api = fakeApi(() => pending.promise);
    const { table } = await openPage(api);

    save(table);
    save(table);
    save(table);
    await settle();
    expect(api.state.posts).toHaveLength(1);

    pending.resolve({ id: 1 });
    await vi.waitFor(() => expect(table._draft).toBeNull());
    // The editor is gone, so there is no Save button left to repeat the request with.
    table._submit();
    expect(api.state.posts).toHaveLength(1);
  });

  it("reloads the list when the save response has no id", async () => {
    const api = fakeApi((state, body) => {
      store(state, body);
      return body;
    });
    const { page, table } = await openPage(api);

    save(table);
    await vi.waitFor(() => expect(api.state.gets).toBe(2));
    await vi.waitFor(() => expect(page.items).toHaveLength(1));
    expect(table._draft).toBeNull();
  });

  it("on failure keeps the editor open with an error and allows a retry", async () => {
    let fail = true;
    const api = fakeApi((state, body) => {
      if (fail) throw httpError(500);
      return store(state, body);
    });
    const { page, table } = await openPage(api);

    save(table);
    await vi.waitFor(() => expect(page.saveError).toContain("not saved"));
    await table.updateComplete;
    expect(page.saving).toBe(false);
    expect(page.saveSuccess).toBe("");
    expect(table._draft).not.toBeNull();

    fail = false;
    save(table);
    await vi.waitFor(() => expect(table._draft).toBeNull());
    expect(api.state.posts).toHaveLength(2);
    expect(page.saveError).toBe("");
  });
});
