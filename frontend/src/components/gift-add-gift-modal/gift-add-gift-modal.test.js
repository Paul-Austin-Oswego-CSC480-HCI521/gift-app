import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { modalRendered, modalRoot, ResizeObserverStub } from "../../../test/modal.js";
import "./gift-add-gift-modal.js";

beforeAll(() => vi.stubGlobal("ResizeObserver", ResizeObserverStub));
afterEach(() => document.body.replaceChildren());

async function renderModal(props = {}) {
  const el = document.createElement("gift-add-gift-modal");
  Object.assign(el, { open: true, people: [{ id: 3, fullName: "Ada Lovelace" }], ...props });
  document.body.append(el);
  await modalRendered(el);
  const $ = (id) => modalRoot(el).querySelector(`[data-testid="${id}"]`);
  const field = (name) => modalRoot(el).querySelector(`[name="${name}"]`);
  const submit = () => $("gift-modal-submit-button").dispatchEvent(new MouseEvent("click"));
  return { el, $, field, submit };
}

describe("gift-add-gift-modal", () => {
  it("renders nothing while closed", async () => {
    const el = document.createElement("gift-add-gift-modal");
    document.body.append(el);
    await el.updateComplete;
    expect(el.shadowRoot.querySelector("gift-modal")).toBeNull();
  });

  it("renders labelled fields and the people to choose from", async () => {
    const { $ } = await renderModal();
    const labels = [...modalRoot(document.querySelector("gift-add-gift-modal")).querySelectorAll("cds-text-input")]
      .map((input) => input.label);
    expect(labels).toEqual(["Gift Name", "Gift Link", "Quantity", "Occasion", "Occasion Date"]);
    expect($("gift-modal-date-input")).toHaveAttribute("type", "date");
    expect($("gift-modal-person-dropdown")).toHaveAttribute("title-text", "Who is this gift for?");
    expect($("gift-modal-status-group")).toHaveAttribute("legend-text", "Set Status");
    expect($("gift-modal-person-option-3")).toHaveTextContent("Ada Lovelace");
  });

  it("requires a name and a person", async () => {
    const { el, field, submit } = await renderModal();
    const saved = vi.fn();
    el.addEventListener("gift-submit", saved);
    submit();
    await modalRendered(el);

    expect(saved).not.toHaveBeenCalled();
    expect(field("gift-name")).toHaveAttribute("invalid");
    expect(field("person-id")).toHaveAttribute("invalid");
  });

  it("emits the gift once for repeated submits", async () => {
    const { el, $, field, submit } = await renderModal();
    const saved = vi.fn();
    el.addEventListener("gift-submit", saved);
    field("gift-name").value = " Lego ";
    field("occasion").value = "Birthday";
    $("gift-modal-person-dropdown").dispatchEvent(
      new CustomEvent("cds-dropdown-selected", { detail: { item: { value: "3" } } }),
    );
    submit();
    submit();

    expect(saved).toHaveBeenCalledOnce();
    expect(saved.mock.calls[0][0].detail).toEqual({
      personId: "3",
      gift: { name: "Lego", type: "gift", link: "", quantity: 1, status: { stage: "updated" }, occasion: { name: "Birthday" } },
    });
    expect(el.saving).toBe(true);
  });

  it.each([
    ["a name and a date", "Birthday", "2027-01-15", { name: "Birthday", date: "2027-01-15" }],
    ["only a date", "", "2027-01-15", { date: "2027-01-15" }],
    ["neither", "", "", undefined],
  ])("builds the occasion from %s", async (_, occasion, date, expected) => {
    const { el, $, field, submit } = await renderModal();
    const saved = vi.fn();
    el.addEventListener("gift-submit", saved);
    field("gift-name").value = "Lego";
    field("occasion").value = occasion;
    field("date").value = date;
    $("gift-modal-person-dropdown").dispatchEvent(
      new CustomEvent("cds-dropdown-selected", { detail: { item: { value: "3" } } }),
    );
    submit();

    expect(saved.mock.calls[0][0].detail.gift.occasion).toEqual(expected);
  });

  it("shows the page's error and closes when the user closes the dialog", async () => {
    const { el, $ } = await renderModal({ error: "Could not add gift: 500" });
    expect($("gift-modal-error-banner")).toHaveAttribute("subtitle", "Could not add gift: 500");
    $("gift-modal-dialog").dispatchEvent(new CustomEvent("cds-modal-closed", { bubbles: true }));
    expect(el.open).toBe(false);
  });
});
