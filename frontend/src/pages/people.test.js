import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { modalRendered, modalRoot, ResizeObserverStub } from "../../test/modal.js";
import { deferred, httpError, loadPage, settle } from "./page-test-helpers.js";

// Per test, because one test below unstubs all globals.
beforeEach(() => vi.stubGlobal("ResizeObserver", ResizeObserverStub));

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

const ada = { id: 1, firstName: "Ada", lastName: "Lovelace", fullName: "Ada Lovelace" };
const grace = { id: 2, firstName: "Grace", lastName: "Hopper", fullName: "Grace Hopper" };

// A fake API: GET returns the stored list, POST goes through `onPost`.
function fakeApi(onPost) {
  const state = { people: [ada], posts: 0, gets: 0 };
  const apiFetch = vi.fn(async (_path, options = {}) => {
    if (options.method === "POST") {
      state.posts += 1;
      return onPost(state, options);
    }
    state.gets += 1;
    return structuredClone(state.people);
  });
  return { state, apiFetch };
}

async function openPage(api) {
  await loadPage("./people.js", { apiFetch: api.apiFetch, bodyHtml: "<gift-people></gift-people>" });
  const page = document.querySelector("gift-people");
  await vi.waitFor(() => expect(page.people).toHaveLength(1));
  page.openForm();
  await modalRendered(page);
  modalRoot(page).querySelector('[name="firstName"]').value = "Grace";
  modalRoot(page).querySelector('[name="lastName"]').value = "Hopper";
  return page;
}

// What a click on Save Person does. Non-bubbling: jsdom cannot run Carbon's tooltip handler.
const submitPerson = (page) =>
  modalRoot(page).querySelector('[data-testid="people-save-button"]').dispatchEvent(new MouseEvent("click"));

const tiles = (page) => page.shadowRoot.querySelectorAll("gift-tile[type='person']");

describe("people page: adding a person", () => {
  it("saves, shows success, closes the dialog and refreshes the list", async () => {
    const api = fakeApi((state) => state.people.push(grace));
    const page = await openPage(api);
    const getsBefore = api.state.gets;

    submitPerson(page);
    await vi.waitFor(() => expect(page.people).toHaveLength(2));
    await page.updateComplete;

    expect(api.state.gets).toBe(getsBefore + 1);
    expect(page.saving).toBe(false);
    expect(page.showForm).toBe(false);
    expect(page.success).toBe("Grace Hopper was added.");
    expect(page.error).toBe("");
    expect(tiles(page)).toHaveLength(2);
  });

  it("sends the person once for repeated clicks while the save is pending", async () => {
    const pending = deferred();
    const api = fakeApi(() => pending.promise);
    const page = await openPage(api);

    submitPerson(page);
    submitPerson(page);
    // A repeated event that reaches the page directly (bypassing the component guard) is ignored too.
    page.dispatchEvent(new CustomEvent("person-submit", { detail: { firstName: "Grace", lastName: "Hopper" } }));
    await settle();

    expect(api.state.posts).toBe(1);
    expect(page.saving).toBe(true);

    pending.resolve();
    await settle();
    expect(page.saving).toBe(false);
  });

  it("on failure shows the error, keeps the dialog and cards, and allows a retry", async () => {
    let fail = true;
    const api = fakeApi((state) => {
      if (fail) throw httpError(500);
      state.people.push(grace);
    });
    const page = await openPage(api);

    submitPerson(page);
    await vi.waitFor(() => expect(page.saveError).toContain("Could not add Grace Hopper"));
    await modalRendered(page);

    expect(page.saving).toBe(false);
    expect(page.showForm).toBe(true);
    expect(page.success).toBe("");
    expect(tiles(page)).toHaveLength(1);
    expect(modalRoot(page).querySelector('[data-testid="people-form-error"]')).not.toBeNull();

    fail = false;
    submitPerson(page);
    await vi.waitFor(() => expect(page.people).toHaveLength(2));
    expect(api.state.posts).toBe(2);
    // The retry carries the same key, so the backend cannot create the person twice.
    const keys = api.apiFetch.mock.calls.filter(([, o]) => o?.method === "POST").map(([, o]) => o.headers["Idempotency-Key"]);
    expect(keys[1]).toBe(keys[0]);
    expect(page.saveError).toBe("");
  });

  it("keeps the cards and reports the error when the refresh after a save fails", async () => {
    const api = fakeApi((state) => {
      state.people.push(grace);
      const original = api.apiFetch.getMockImplementation();
      api.apiFetch.mockImplementation(async (path, options = {}) => {
        if (!options.method) throw httpError(503);
        return original(path, options);
      });
    });
    const page = await openPage(api);

    submitPerson(page);
    await vi.waitFor(() => expect(page.error).toContain("503"));
    await page.updateComplete;

    expect(page.success).toBe("Grace Hopper was added.");
    expect(tiles(page)).toHaveLength(1);
  });

  it("signs the user out on a 401", async () => {
    const api = fakeApi(() => {
      throw httpError(401);
    });
    const replace = vi.fn();
    vi.stubGlobal("location", { ...window.location, replace });
    const page = await openPage(api);

    submitPerson(page);
    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
    vi.unstubAllGlobals();
  });
});

describe("people page: RPV003 and a failed load", () => {
  it("sends one person for five clicks on Save Person, then confirms", async () => {
    const pending = deferred();
    const api = fakeApi(() => pending.promise);
    const page = await openPage(api);
    await page.updateComplete;

    for (let click = 0; click < 5; click += 1) submitPerson(page);
    await settle();
    expect(api.state.posts).toBe(1);

    api.state.people.push(grace);
    pending.resolve();
    await vi.waitFor(() => expect(page.people).toHaveLength(2));
    await page.updateComplete;
    expect(page.success).toBe("Grace Hopper was added.");
    expect(page.showForm).toBe(false);
  });

  it("marks a failed load and recovers on retry", async () => {
    let fail = true;
    const apiFetch = vi.fn(async () => {
      if (fail) throw httpError(500);
      return [ada];
    });
    await loadPage("./people.js", { apiFetch, bodyHtml: "<gift-people></gift-people>" });
    const page = document.querySelector("gift-people");
    await vi.waitFor(() => expect(page.loadFailed).toBe(true));
    await page.updateComplete;
    expect(page.error).toContain("Could not load your people");

    fail = false;
    page.shadowRoot.querySelector('[data-testid="people-retry-button"]').dispatchEvent(new MouseEvent("click"));
    await vi.waitFor(() => expect(page.people).toHaveLength(1));
    expect(page.loadFailed).toBe(false);
    expect(page.error).toBe("");
  });
});
