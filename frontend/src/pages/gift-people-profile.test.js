import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { deferred, httpError, loadPage, settle } from "./page-test-helpers.js";

// jsdom does not implement ResizeObserver, which Carbon's modal body uses.
beforeAll(() => vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} }));

afterEach(() => {
  document.body.replaceChildren();
  window.history.replaceState(null, "", "/");
});

const gift = { giftName: "Telescope", value: "25.00", status: "Need to buy" };

// Fake API: GET person returns the stored gifts; POST gift goes through `onPost`.
function fakeApi(onPost) {
  const state = { gifts: [], posts: [], gets: 0 };
  const apiFetch = vi.fn(async (path, options = {}) => {
    if (options.method === "POST") {
      state.posts.push(JSON.parse(options.body));
      return onPost(state);
    }
    state.gets += 1;
    return { id: 5, fullName: "Ada Lovelace", gifts: structuredClone(state.gifts) };
  });
  return { state, apiFetch };
}

async function openPage(api) {
  window.history.replaceState(null, "", "/gift-people-profile?personId=5");
  await loadPage("./gift-people-profile.js", {
    apiFetch: api.apiFetch,
    bodyHtml: "<gift-people-profile></gift-people-profile>",
  });
  const profile = document.querySelector("gift-people-profile");
  await vi.waitFor(() => expect(profile.person).not.toBeNull());
  await profile.updateComplete;
  const table = profile.shadowRoot.querySelector("gift-wishlist-table");
  table._edit();
  await table.updateComplete;
  return { profile, table };
}

// What the table's Save button does after validation.
const save = (table, detail = gift) =>
  table.dispatchEvent(new CustomEvent("wishlist-save", { detail, bubbles: true, composed: true }));

describe("recipient gift editor", () => {
  it("closes the editor on success, refreshes the list and shows feedback", async () => {
    const api = fakeApi((state) => state.gifts.push({ id: 9, name: "Telescope", status: { stage: "updated" } }));
    const { profile, table } = await openPage(api);
    const getsBefore = api.state.gets;

    save(table);
    await vi.waitFor(() => expect(table._draft).toBeNull());
    await vi.waitFor(() => expect(api.state.gets).toBe(getsBefore + 1));
    await profile.updateComplete;

    expect(profile.saving).toBe(false);
    expect(profile.saveError).toBe("");
    expect(profile.saveSuccess).toContain("Telescope");
    expect(profile.shadowRoot.querySelector('[data-testid="people-profile-save-success"]')).not.toBeNull();
    expect(api.state.posts).toEqual([
      expect.objectContaining({ name: "Telescope", status: { stage: "updated" } }),
    ]);
  });

  it("disables the editor while saving and forwards saving to the table", async () => {
    const pending = deferred();
    const api = fakeApi(() => pending.promise);
    const { profile, table } = await openPage(api);

    save(table);
    await settle();
    await table.updateComplete;

    expect(profile.saving).toBe(true);
    expect(table.saving).toBe(true);
    expect(table.shadowRoot.querySelector('[data-testid="wishlist-editor-save-button"]')).toHaveAttribute("disabled");

    pending.resolve();
    await vi.waitFor(() => expect(table._draft).toBeNull());
    expect(table.saving).toBe(false);
  });

  it("creates the gift once when Save is clicked repeatedly", async () => {
    const pending = deferred();
    const api = fakeApi(() => pending.promise);
    const { table } = await openPage(api);

    save(table);
    save(table);
    save(table);
    await settle();
    expect(api.state.posts).toHaveLength(1);

    pending.resolve();
    await vi.waitFor(() => expect(table._draft).toBeNull());
    expect(api.state.posts).toHaveLength(1);
  });

  it("on failure keeps the editor open with an error and allows a retry", async () => {
    let fail = true;
    const api = fakeApi((state) => {
      if (fail) throw httpError(500);
      state.gifts.push({ id: 9, name: "Telescope" });
    });
    const { profile, table } = await openPage(api);

    save(table);
    await vi.waitFor(() => expect(profile.saveError).toContain("Could not add gift"));
    await table.updateComplete;

    expect(profile.saving).toBe(false);
    expect(profile.saveSuccess).toBe("");
    expect(table._draft).not.toBeNull();
    expect(table.shadowRoot.querySelector('[data-testid="wishlist-editor-error-banner"]')).not.toBeNull();

    fail = false;
    save(table);
    await vi.waitFor(() => expect(table._draft).toBeNull());
    expect(api.state.posts).toHaveLength(2);
    expect(profile.saveError).toBe("");
  });
});
