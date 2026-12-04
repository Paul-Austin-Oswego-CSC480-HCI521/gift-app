import { afterEach, describe, expect, it, vi } from "vitest";
import { deferred, httpError, loadPage, settle } from "./page-test-helpers.js";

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
    bodyHtml: '<gift-dashboard></gift-dashboard><div id="add-gift-modal"></div>',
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
    expect(dashboard.shadowRoot.querySelector('[data-testid="dashboard-toggle-error-banner"]')).not.toBeNull();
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

describe("dashboard quick actions", () => {
  it("opens the People page with the add form requested", async () => {
    const assign = vi.fn();
    const dashboard = await openPage(fakeApi(() => {}));
    vi.stubGlobal("location", { assign });
    dashboard.dispatchEvent(new CustomEvent("add-person"));
    expect(assign).toHaveBeenCalledWith("/people?add=1");
    vi.unstubAllGlobals();
  });
});
