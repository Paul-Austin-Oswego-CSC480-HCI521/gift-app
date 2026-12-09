import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { modalRoot, ResizeObserverStub } from "../../test/modal.js";
import { deferred, httpError, loadPage, settle } from "./page-test-helpers.js";

beforeAll(() => vi.stubGlobal("ResizeObserver", ResizeObserverStub));

afterEach(() => {
  document.body.replaceChildren();
});

// Fake API backed by a stored gift status, so a reload reflects what the "server" saved.
function fakeApi(onPut) {
  const state = { stage: "updated", puts: [], gets: 0 };
  const apiFetch = vi.fn(async (path, options = {}) => {
    if (options.method === "PUT") {
      state.puts.push({ path, body: JSON.parse(options.body) });
      await onPut(state, JSON.parse(options.body));
      return null;
    }
    if (path.endsWith("/wished_items")) return [];
    state.gets += 1;
    return {
      fullName: "Test User",
      people: [
        { id: 1, fullName: "Alex", gifts: [{ id: 7, name: "Coffee set", status: { stage: state.stage } }] },
      ],
    };
  });
  return { state, apiFetch };
}

async function openPage(api) {
  await loadPage("./dashboard.js", {
    apiFetch: api.apiFetch,
    bodyHtml: '<gift-dashboard></gift-dashboard><gift-add-gift-modal id="add-gift-modal"></gift-add-gift-modal>'
      + '<gift-add-person-modal id="add-person-modal"></gift-add-person-modal>'
      + '<gift-wishlist-table id="add-item-modal" editor-only></gift-wishlist-table>',
  });
  const dashboard = document.querySelector("gift-dashboard");
  await vi.waitFor(() => expect(dashboard.user).not.toBeNull());
  await dashboard.updateComplete;
  return dashboard;
}

const rows = (d) => d.shadowRoot.querySelectorAll("dashboard-row[variant='checkbox']");
const toggle = (d, checked = true) =>
  d.dispatchEvent(new CustomEvent("gift-toggle", { detail: { gift: { id: 7, name: "Coffee set" }, checked } }));

describe("dashboard gift checkbox", () => {
  it("PUTs the purchased stage to the gift status endpoint and refreshes from the server", async () => {
    const api = fakeApi((state, body) => { state.stage = body.stage; });
    const dashboard = await openPage(api);
    expect(rows(dashboard)).toHaveLength(1);

    toggle(dashboard);
    await vi.waitFor(() => expect(rows(dashboard)).toHaveLength(0));

    expect(api.state.puts).toEqual([{ path: "/user/1/gift/7/status", body: { stage: "purchased" } }]);
    expect(dashboard.toggleError).toBe("");
    expect(dashboard.pendingGiftIds).toEqual([]);
    expect(dashboard.success).toBe('"Coffee set" for Alex was updated as Purchased.');
    expect(dashboard.successCard).toBe("gifts");
    await dashboard.updateComplete;
    const region = dashboard.shadowRoot.querySelector('[data-testid="dashboard-live-region"]');
    expect(region.querySelector('[data-testid="dashboard-success-banner"]')).toHaveAttribute("subtitle", dashboard.success);
  });

  it("keeps the purchased state after a page refresh (a fresh load reads the stored stage)", async () => {
    const api = fakeApi((state, body) => { state.stage = body.stage; });
    const first = await openPage(api);
    toggle(first);
    await vi.waitFor(() => expect(rows(first)).toHaveLength(0));

    document.body.replaceChildren();
    const refreshed = await openPage(api);
    expect(rows(refreshed)).toHaveLength(0);
  });

  it("shows the row checked and disabled while pending, and sends one request for repeated toggles", async () => {
    const pending = deferred();
    const api = fakeApi(() => pending.promise);
    const dashboard = await openPage(api);

    toggle(dashboard);
    toggle(dashboard);
    toggle(dashboard);
    await settle();
    await dashboard.updateComplete;

    expect(api.state.puts).toHaveLength(1);
    const row = rows(dashboard)[0];
    expect(row.checked).toBe(true);
    expect(row.disabled).toBe(true);

    pending.resolve();
    await settle();
  });

  it("on failure reverts the checkbox, shows an error and does not pretend it saved", async () => {
    const api = fakeApi(() => { throw httpError(500); });
    const dashboard = await openPage(api);
    const getsBefore = api.state.gets;

    toggle(dashboard);
    await vi.waitFor(() => expect(dashboard.toggleError).toContain("Could not update"));
    await dashboard.updateComplete;

    const row = rows(dashboard)[0];
    expect(row.checked).toBe(false);
    expect(row.disabled).toBe(false);
    expect(rows(dashboard)).toHaveLength(1);
    expect(api.state.gets).toBe(getsBefore);
    expect(dashboard.success).toBe("");
    expect(
      dashboard.shadowRoot.querySelector('[data-testid="dashboard-live-region"] [data-testid="dashboard-toggle-error-banner"]'),
    ).toHaveAttribute("role", "group");
  });

  it("clears the error when the banner is dismissed", async () => {
    const api = fakeApi(() => { throw httpError(500); });
    const dashboard = await openPage(api);
    toggle(dashboard);
    await vi.waitFor(() => expect(dashboard.toggleError).not.toBe(""));
    await dashboard.updateComplete;

    dashboard.shadowRoot.querySelector('[data-testid="dashboard-toggle-error-banner"]').dispatchEvent(
      new CustomEvent("cds-notification-closed", { bubbles: true, composed: true }),
    );
    expect(dashboard.toggleError).toBe("");
  });

  it("reports a gift without an id instead of calling the API", async () => {
    const api = fakeApi(() => {});
    const dashboard = await openPage(api);
    dashboard.dispatchEvent(new CustomEvent("gift-toggle", { detail: { gift: { name: "No id" }, checked: true } }));

    expect(api.state.puts).toHaveLength(0);
    expect(dashboard.toggleError).toContain("no id");
  });
});

describe("dashboard add dialogs", () => {
  // GET returns the user; POST goes through `onPost`.
  function addApi(onPost) {
    const state = { posts: [], gets: 0 };
    const apiFetch = vi.fn(async (path, options = {}) => {
      if (options.method === "POST") {
        state.posts.push({ path, body: JSON.parse(options.body) });
        return onPost();
      }
      if (path.endsWith("/wished_items")) return [];
      state.gets += 1;
      return { fullName: "Test User", people: [{ id: 1, fullName: "Alex", gifts: [] }] };
    });
    return { state, apiFetch };
  }

  const person = { firstName: "Grace", lastName: "Hopper", email: "" };
  const gift = { personId: "1", gift: { name: "Lego" } };
  const send = (el, name, detail) => el.dispatchEvent(new CustomEvent(name, { detail }));

  async function openDialog(api, event, id) {
    const dashboard = await openPage(api);
    send(dashboard, event);
    const modal = document.getElementById(id);
    await modal.updateComplete;
    return { dashboard, modal };
  }

  it("opens Add Item in place and prevents duplicate saves", async () => {
    const pending = deferred();
    const api = addApi(() => pending.promise);
    const { dashboard, modal } = await openDialog(api, "add-item", "add-item-modal");
    expect(modal.shadowRoot.querySelector("gift-modal")).not.toBeNull();
    expect(modal.shadowRoot.querySelector("gift-tile")).toBeNull();
    const focus = vi.spyOn(dashboard, "focusAddButton");
    const item = { giftName: "Azul", value: "25.00", priority: "High", status: "Wanted" };
    send(modal, "wishlist-save", item);
    send(modal, "wishlist-save", item);
    await settle();
    expect(api.state.posts).toHaveLength(1);
    expect(api.state.posts[0]).toMatchObject({ path: "/user/1/wished_items", body: { giftName: "Azul", value: "25.00", priority: "High" } });
    pending.resolve({ id: 3 });
    await vi.waitFor(() => expect(modal.shadowRoot.querySelector("gift-modal")).toBeNull());
    expect(focus).toHaveBeenCalledWith("wishlist");
  });

  it("keeps Add Item open when saving fails", async () => {
    const api = addApi(() => { throw httpError(500); });
    const { modal } = await openDialog(api, "add-item", "add-item-modal");
    send(modal, "wishlist-save", { giftName: "Azul", value: "25.00" });
    await vi.waitFor(() => expect(modal.saveError).toContain("Could not add item"));
    expect(modal.saving).toBe(false);
    expect(modal.shadowRoot.querySelector("gift-modal")).not.toBeNull();
  });

  it("opens Add Person on the dashboard, saves, closes, reloads and confirms", async () => {
    const api = addApi(() => ({ id: 2 }));
    const { dashboard, modal } = await openDialog(api, "add-person", "add-person-modal");
    expect(modal.open).toBe(true);
    const getsBefore = api.state.gets;

    send(modal, "person-submit", person);
    await vi.waitFor(() => expect(dashboard.success).toBe("Grace Hopper was added."));

    expect(modal.open).toBe(false);
    expect(api.state.gets).toBe(getsBefore + 1);
    expect(api.state.posts).toEqual([
      { path: "/user/1/person", body: { firstName: "Grace", lastName: "Hopper", email: null, fullName: "Grace Hopper" } },
    ]);
  });

  it("opens Add Gift, saves to the chosen person, closes and reloads", async () => {
    const api = addApi(() => ({ id: 2 }));
    const { modal } = await openDialog(api, "add-gift", "add-gift-modal");
    expect(modal.people).toHaveLength(1);
    const getsBefore = api.state.gets;

    send(modal, "gift-submit", gift);
    await vi.waitFor(() => expect(api.state.gets).toBe(getsBefore + 1));

    expect(modal.open).toBe(false);
    expect(api.state.posts).toEqual([{ path: "/user/1/gift/person/1", body: { name: "Lego" } }]);
  });

  it("sends one request while a save is pending", async () => {
    const pending = deferred();
    const api = addApi(() => pending.promise);
    const { modal } = await openDialog(api, "add-gift", "add-gift-modal");

    send(modal, "gift-submit", gift);
    send(modal, "gift-submit", gift);
    await settle();
    expect(api.state.posts).toHaveLength(1);
    expect(modal.saving).toBe(true);

    pending.resolve({ id: 2 });
    await vi.waitFor(() => expect(modal.saving).toBe(false));
  });

  it("keeps the dialog open with the reason when a save fails", async () => {
    const api = addApi(() => { throw httpError(500); });
    const { dashboard, modal } = await openDialog(api, "add-person", "add-person-modal");

    send(modal, "person-submit", person);
    await vi.waitFor(() => expect(modal.error).toContain("Could not add Grace Hopper"));
    await modal.updateComplete;

    expect(modal.open).toBe(true);
    expect(modal.saving).toBe(false);
    expect(dashboard.success).toBe("");
    expect(modalRoot(modal)).not.toBeNull();
  });
});

describe("dashboard wishlist card", () => {
  const user = { fullName: "Test User", people: [] };

  it("shows the saved wishlist items", async () => {
    const apiFetch = vi.fn(async (path) =>
      path.endsWith("/wished_items") ? [{ id: 1, giftName: "Azul", status: { stage: "updated" } }] : user);
    const dashboard = await openPage({ apiFetch });

    await vi.waitFor(() => expect(dashboard.wishlist.map((item) => item.giftName)).toEqual(["Azul"]));
    expect(dashboard.wishlistError).toBe("");
  });

  it("keeps the rest of the dashboard when the wishlist fails", async () => {
    const apiFetch = vi.fn(async (path) => {
      if (path.endsWith("/wished_items")) throw httpError(500);
      return user;
    });
    const dashboard = await openPage({ apiFetch });

    await vi.waitFor(() => expect(dashboard.wishlistError).not.toBe(""));
    expect(dashboard.user).toEqual(user);
    expect(dashboard.error).toBe("");
  });
});
