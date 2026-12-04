import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { modalRendered, modalRoot, ResizeObserverStub } from "../../../../test/modal.js";
import "./gift-add-person-modal.js";

beforeAll(() => vi.stubGlobal("ResizeObserver", ResizeObserverStub));
afterEach(() => document.body.replaceChildren());

async function renderModal(props = {}) {
  const el = document.createElement("gift-add-person-modal");
  Object.assign(el, { open: true, ...props });
  document.body.append(el);
  await modalRendered(el);
  const $ = (id) => modalRoot(el).querySelector(`[data-testid="${id}"]`);
  const fill = (values) => {
    for (const [name, value] of Object.entries(values)) modalRoot(el).querySelector(`[name="${name}"]`).value = value;
  };
  const submit = () => $("people-save-button").dispatchEvent(new MouseEvent("click"));
  return { el, $, fill, submit };
}

describe("gift-add-person-modal", () => {
  it("renders an Add Person dialog with Save and Cancel", async () => {
    const { $ } = await renderModal();
    expect($("people-add-modal")).toHaveAttribute("aria-label", "Add Person");
    expect($("people-save-button")).toHaveTextContent("Save Person");
    expect($("people-cancel-button")).toHaveTextContent("Cancel");
    expect($("people-first-name-input")).toHaveAttribute("data-modal-primary-focus");
  });

  it("emits person-submit with trimmed values, once while saving", async () => {
    const { el, $, fill, submit } = await renderModal();
    const saved = vi.fn();
    el.addEventListener("person-submit", saved);
    fill({ firstName: " Grace ", lastName: "Hopper ", email: " grace@example.com " });
    submit();
    submit();
    await modalRendered(el);

    expect(saved).toHaveBeenCalledOnce();
    expect(saved.mock.calls[0][0].detail).toEqual({ firstName: "Grace", lastName: "Hopper", email: "grace@example.com" });
    expect($("people-save-button")).toHaveAttribute("disabled");
    expect($("people-save-button")).toHaveTextContent("Saving…");

    el.saving = false;
    await modalRendered(el);
    submit();
    expect(saved).toHaveBeenCalledTimes(2);
  });

  it.each([
    [{}, "Please enter both first and last name."],
    [{ firstName: "Grace", lastName: "Hopper", email: "grace@" }, "Please enter a valid email address."],
  ])("rejects %j", async (values, message) => {
    const { el, $, fill, submit } = await renderModal();
    const saved = vi.fn();
    el.addEventListener("person-submit", saved);
    fill(values);
    submit();
    await modalRendered(el);

    expect(saved).not.toHaveBeenCalled();
    expect($("people-form-error")).toHaveAttribute("subtitle", message);
  });

  it("starts blank each time it is opened", async () => {
    const { el, $, fill, submit } = await renderModal();
    fill({ firstName: "Grace" });
    submit();
    el.open = false;
    await el.updateComplete;
    el.open = true;
    await modalRendered(el);

    expect($("people-first-name-input").value).toBe("");
    expect($("people-form-error")).toBeNull();
  });
});
