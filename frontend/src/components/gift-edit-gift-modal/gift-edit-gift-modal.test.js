import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { modalRendered, modalRoot, ResizeObserverStub } from "../../../test/modal.js";
import "./gift-edit-gift-modal.js";

beforeAll(() => vi.stubGlobal("ResizeObserver", ResizeObserverStub));
afterEach(() => document.body.replaceChildren());

const gift = {
  id: 7,
  name: "Scarf",
  status: { id: 3, stage: "purchased" },
  occasion: { id: 5, name: "Birthday", date: "2027-01-15" },
};

async function renderModal(props = {}) {
  const el = document.createElement("gift-edit-gift-modal");
  Object.assign(el, { open: true, gift, personName: "Ada Lovelace", ...props });
  document.body.append(el);
  await modalRendered(el);
  const $ = (id) => modalRoot(el).querySelector(`[data-testid="${id}"]`);
  const field = (name) => modalRoot(el).querySelector(`[name="${name}"]`);
  const submit = () => $("edit-gift-modal-submit-button").dispatchEvent(new MouseEvent("click"));
  const saved = vi.fn();
  el.addEventListener("gift-edit-submit", saved);
  return { el, $, field, submit, saved };
}

describe("gift-edit-gift-modal", () => {
  it("renders nothing while closed", async () => {
    const el = document.createElement("gift-edit-gift-modal");
    document.body.append(el);
    await el.updateComplete;
    expect(el.shadowRoot.querySelector("gift-modal")).toBeNull();
  });

  it("prefills the stored gift and shows the person as text", async () => {
    const { el, $, field } = await renderModal();
    const modal = el.shadowRoot.querySelector("gift-modal");

    expect(modal.heading).toBe("Edit Gift: Scarf");
    expect($("edit-gift-modal-submit-button")).toHaveTextContent("Save changes");
    expect($("edit-gift-modal-submit-button").querySelector("svg")).toBeNull();
    expect($("edit-gift-modal-person-text")).toHaveTextContent("For: Ada Lovelace");
    expect(field("gift-name").value).toBe("Scarf");
    expect(field("occasion").value).toBe("Birthday");
    expect(field("occasion")).toHaveAttribute("helper-text", "The date, Fri, Jan 15, 2027, is kept.");
    expect(field("edit-gift-status").value).toBe("purchased");
    expect(modalRoot(el).querySelectorAll("cds-text-input")).toHaveLength(2);
  });

  it("requires a name", async () => {
    const { el, field, submit, saved } = await renderModal();
    field("gift-name").value = "  ";
    submit();
    await modalRendered(el);

    expect(saved).not.toHaveBeenCalled();
    expect(field("gift-name")).toHaveAttribute("invalid");
  });

  it("emits the trimmed edits once for repeated submits", async () => {
    const { el, field, submit, saved } = await renderModal();
    field("gift-name").value = " Hat ";
    field("occasion").value = "";
    submit();
    submit();

    expect(saved).toHaveBeenCalledOnce();
    expect(saved.mock.calls[0][0].detail).toEqual({ name: "Hat", occasionName: "", status: "purchased" });
    expect(el.saving).toBe(true);
  });

  it("keeps what was typed when the page reports an error", async () => {
    const { el, $, field } = await renderModal();
    field("gift-name").value = "Hat";
    el.error = "Could not save changes: 500";
    await modalRendered(el);

    expect($("edit-gift-modal-error-banner")).toHaveAttribute("subtitle", "Could not save changes: 500");
    expect(field("gift-name").value).toBe("Hat");
  });

  it("starts again from the stored gift after being closed", async () => {
    const { el, $, field } = await renderModal();
    field("gift-name").value = "Hat";
    $("edit-gift-modal-dialog").dispatchEvent(new CustomEvent("cds-modal-closed", { bubbles: true }));
    expect(el.open).toBe(false);

    await el.updateComplete;
    el.open = true;
    await modalRendered(el);
    expect(field("gift-name").value).toBe("Scarf");
  });
});
