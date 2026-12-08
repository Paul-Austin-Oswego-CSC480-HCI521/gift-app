import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { deferred, httpError, loadPage, settle } from "./page-test-helpers.js";

// jsdom does not implement ResizeObserver, which Carbon's modal body uses.
beforeAll(() => vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} }));
afterEach(() => document.body.replaceChildren());

const draft = { giftName: "Azul", value: "25.00", priority: "High", status: "Wanted", added: "2026-10-27" };

// Fake API: GET returns the stored items; POST goes through `onPost`.
function fakeApi(onPost) {
  const state = { items: [], posts: [], gets: 0 };
  const apiFetch = vi.fn(async (path, options = {}) => {
    if (path.endsWith("/preferences")) return { interests: "Yoga" };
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

describe("my wish list: preferences", () => {
  async function open(preferences) {
    const apiFetch = vi.fn(async (path) =>
      path.endsWith("/preferences") ? preferences() : [{ id: 1, giftName: "Azul" }]);
    const { clearAccessToken } = await loadPage("./my-wishlist.js", {
      apiFetch, bodyHtml: "<gift-my-wishlist></gift-my-wishlist>",
    });
    await settle();
    return { page: document.querySelector("gift-my-wishlist"), clearAccessToken };
  }

  it("passes the saved record to the header", async () => {
    const { page } = await open(() => ({ interests: "Yoga" }));

    expect(page.preferences).toEqual({ interests: "Yoga" });
    expect(page.preferencesError).toBe("");
  });

  it("treats a 404 as nothing saved yet", async () => {
    const { page } = await open(() => { throw httpError(404); });

    expect(page.preferences).toBeNull();
    expect(page.preferencesError).toBe("");
  });

  it("reports a failure without losing the list", async () => {
    const { page } = await open(() => { throw httpError(500); });

    expect(page.preferencesError).not.toBe("");
    expect(page.items).toHaveLength(1);
  });

  it("signs out on a 401", async () => {
    const { clearAccessToken } = await open(() => { throw httpError(401); });

    expect(clearAccessToken).toHaveBeenCalled();
  });
});
