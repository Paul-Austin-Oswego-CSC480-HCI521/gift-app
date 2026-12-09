import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { modalRendered, modalRoot, ResizeObserverStub } from "../../test/modal.js";
import { deferred, httpError, loadPage, settle } from "./page-test-helpers.js";

beforeEach(() => vi.stubGlobal("ResizeObserver", ResizeObserverStub));

afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const scarf = {
  id: 7,
  name: "Scarf",
  type: "gift",
  status: { id: 3, stage: "updated" },
  occasion: { id: 5, name: "Birthday", date: "2027-01-15" },
  price: 25.5,
};

// A fake API: GET returns the stored people, PUT goes through `onPut`.
function fakeApi(onPut = () => {}) {
  const state = { people: [{ id: 1, fullName: "Mom", gifts: [structuredClone(scarf)] }], puts: [] };
  const apiFetch = vi.fn(async (path, options = {}) => {
    if (options.method === "PUT") {
      state.puts.push({ path, body: JSON.parse(options.body) });
      return onPut(state, JSON.parse(options.body));
    }
    return structuredClone(state.people);
  });
  return { state, apiFetch };
}

const store = (state, body) => {
  state.people[0].gifts = [body];
};

async function openEditor(api) {
  const { clearAccessToken } = await loadPage("./all-gifts.js", {
    apiFetch: api.apiFetch,
    bodyHtml: "<gift-all-gifts></gift-all-gifts><gift-edit-gift-modal></gift-edit-gift-modal>",
  });
  const page = document.querySelector("gift-all-gifts");
  const modal = document.querySelector("gift-edit-gift-modal");
  await vi.waitFor(() => expect(page.dates).toHaveLength(1));
  await page.updateComplete;
  const table = () => page.shadowRoot.querySelector("gift-dates-table");
  await table().updateComplete;

  // jsdom does not delegate focus into Carbon's shadow roots, so record which element was asked.
  const focus = vi.spyOn(HTMLElement.prototype, "focus");
  table().dispatchEvent(new CustomEvent("date-edit", { bubbles: true, composed: true, detail: { id: "1|7" } }));
  await modalRendered(modal);
  // Wait for the dialog's own initial focus, so it cannot land after the focus under test.
  await vi.waitFor(() => expect(focus).toHaveBeenCalled());

  const $ = (id) => modalRoot(modal).querySelector(`[data-testid="${id}"]`);
  const field = (name) => modalRoot(modal).querySelector(`[name="${name}"]`);
  // Non-bubbling: jsdom cannot run Carbon's tooltip handler.
  const submit = () => $("edit-gift-modal-submit-button").dispatchEvent(new MouseEvent("click"));
  // Carbon passes focus() on to the control inside its shadow root.
  const focused = () => focus.mock.contexts.at(-1)?.getRootNode().host?.getAttribute("data-testid");
  return { page, modal, $, field, submit, focused, clearAccessToken };
}

const metric = (page, name) =>
  page.shadowRoot.querySelector(`[data-testid="all-gifts-${name}-metric"] .metric-value`).textContent;

describe("all gifts page: editing a gift", () => {
  it("opens prefilled with the stored gift", async () => {
    const { modal, field } = await openEditor(fakeApi());

    expect(modal.personName).toBe("Mom");
    expect(field("gift-name").value).toBe("Scarf");
    expect(field("edit-gift-status").value).toBe("need-to-buy");
  });

  it("updates that gift, closes, refreshes the list and tiles, and focuses the pencil", async () => {
    const api = fakeApi(store);
    const { page, modal, field, submit, focused } = await openEditor(api);
    expect(metric(page, "to-buy")).toBe("1");

    field("gift-name").value = "Hat";
    field("edit-gift-status").value = "purchased";
    submit();
    await vi.waitFor(() => expect(page.success).toBe('"Hat" for Mom was updated as Purchased.'));
    await page.updateComplete;

    expect(focused()).toBe("dates-row-1|7-edit-button");
    const region = page.shadowRoot.querySelector('[data-testid="all-gifts-live-region"]');
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region.querySelector("cds-inline-notification")).toHaveAttribute("subtitle", page.success);
    expect(api.state.puts).toEqual([
      { path: "/user/1/gift/7", body: { ...scarf, name: "Hat", status: { id: 3, stage: "purchased" } } },
    ]);
    expect(api.apiFetch.mock.calls.some(([, options]) => options?.method === "POST")).toBe(false);
    expect(modal.open).toBe(false);
    expect(page.dates[0].giftName).toBe("Hat");
    expect(metric(page, "to-buy")).toBe("0");
  });

  it("does not mention Purchased when the status was not changed", async () => {
    const { page, field, submit } = await openEditor(fakeApi(store));

    field("gift-name").value = "Hat";
    submit();

    await vi.waitFor(() => expect(page.success).toBe('"Hat" for Mom was updated.'));
  });

  it("sends one request while a save is pending", async () => {
    const pending = deferred();
    const api = fakeApi(() => pending.promise);
    const { modal, submit } = await openEditor(api);

    submit();
    submit();
    modal.dispatchEvent(
      new CustomEvent("gift-edit-submit", { detail: { name: "Scarf", occasionName: "Birthday", status: "need-to-buy" } })
    );
    await settle();

    expect(api.state.puts).toHaveLength(1);
    expect(modal.saving).toBe(true);
    pending.resolve();
    await vi.waitFor(() => expect(modal.open).toBe(false));
  });

  it("keeps the dialog and typed values on failure, then saves on retry", async () => {
    let fail = true;
    const api = fakeApi((state, body) => {
      if (fail) throw httpError(500);
      store(state, body);
    });
    const { page, modal, field, submit } = await openEditor(api);

    field("gift-name").value = "Hat";
    submit();
    await vi.waitFor(() => expect(modal.error).toContain("Could not save changes"));
    await modalRendered(modal);
    expect(modal.open).toBe(true);
    expect(modal.saving).toBe(false);
    expect(page.success).toBe("");
    expect(field("gift-name").value).toBe("Hat");

    fail = false;
    submit();
    await vi.waitFor(() => expect(page.dates[0].giftName).toBe("Hat"));
    expect(modal.open).toBe(false);
  });

  it("returns focus to the pencil when closed without saving", async () => {
    const api = fakeApi();
    const { modal, $, focused } = await openEditor(api);

    $("edit-gift-modal-dialog").dispatchEvent(new CustomEvent("cds-modal-closed", { bubbles: true }));

    await vi.waitFor(() => expect(focused()).toBe("dates-row-1|7-edit-button"));
    expect(modal.open).toBe(false);
    expect(api.state.puts).toHaveLength(0);
  });

  it("signs the user out on a 401", async () => {
    const api = fakeApi(() => {
      throw httpError(401);
    });
    const replace = vi.fn();
    vi.stubGlobal("location", { ...window.location, replace });
    const { submit, clearAccessToken } = await openEditor(api);

    submit();

    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
    expect(clearAccessToken).toHaveBeenCalled();
  });
});
