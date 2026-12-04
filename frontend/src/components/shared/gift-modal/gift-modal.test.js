import { html } from "lit";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { ResizeObserverStub } from "../../../../test/modal.js";
import "./gift-modal.js";

beforeAll(() => vi.stubGlobal("ResizeObserver", ResizeObserverStub));

afterEach(() => {
  document.body.replaceChildren();
});

async function renderModal(props = {}) {
  const wrapper = document.createElement("div");
  const modal = document.createElement("gift-modal");
  Object.assign(modal, {
    open: true,
    heading: "Add Person",
    fields: html`<cds-text-input name="full-name" label="Full Name"></cds-text-input>`,
    ...props,
  });
  wrapper.append(modal);
  document.body.append(wrapper);
  await modal.updateComplete;
  const $ = (id) => modal.shadowRoot.querySelector(`[data-testid="${id}"]`);
  return { wrapper, modal, $ };
}

// Non-bubbling: jsdom cannot run Carbon's document-level tooltip handler.
const press = (button) => button.dispatchEvent(new MouseEvent("click"));

describe("gift-modal", () => {
  it("is closed by default, with a fallback heading", async () => {
    const { $ } = await renderModal({ open: false, heading: "" });
    expect($("gift-modal-dialog").open).toBe(false);
    expect($("gift-modal-dialog")).toHaveAttribute("aria-label", "Add Item");
  });

  it("renders the heading, supplied fields and one submit button named after the heading", async () => {
    const { modal, $ } = await renderModal();
    expect($("gift-modal-dialog")).toHaveAttribute("aria-label", "Add Person");
    expect(modal.shadowRoot.querySelector("cds-modal-heading")).toHaveTextContent("Add Person");
    expect($("gift-modal-form").querySelector('[name="full-name"]')).not.toBeNull();
    expect($("gift-modal-submit-button")).toHaveTextContent("Add Person");
    expect($("gift-modal-submit-button")).toHaveAttribute("kind", "primary");
    expect($("gift-modal-cancel-button")).toBeNull();
  });

  it("hands submission back to the caller and stays locked until complete()", async () => {
    const { wrapper, modal, $ } = await renderModal({ submitLabel: "Save Person" });
    const onSubmit = vi.fn();
    wrapper.addEventListener("item-submit", onSubmit);
    const form = $("gift-modal-form");

    press($("gift-modal-submit-button"));
    expect(onSubmit).toHaveBeenCalledOnce();
    expect(onSubmit.mock.calls[0][0].detail.form).toBe(form);

    const enter = () => form.querySelector("cds-text-input").dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }),
    );
    enter();
    expect(onSubmit).toHaveBeenCalledTimes(1);

    onSubmit.mock.calls[0][0].detail.complete();
    enter();
    expect(onSubmit).toHaveBeenCalledTimes(2);
    expect(modal.open).toBe(true);
  });

  it("disables its buttons and shows the saving label while the caller is saving", async () => {
    const { wrapper, $ } = await renderModal({ saving: true, savingLabel: "Saving…", cancelLabel: "Cancel" });
    const onSubmit = vi.fn();
    wrapper.addEventListener("item-submit", onSubmit);
    press($("gift-modal-submit-button"));

    expect(onSubmit).not.toHaveBeenCalled();
    expect($("gift-modal-submit-button")).toHaveTextContent("Saving…");
    for (const id of ["gift-modal-submit-button", "gift-modal-cancel-button", "gift-modal-close-button"]) {
      expect($(id)).toHaveAttribute("disabled");
    }
    expect($("gift-modal-dialog")).toHaveAttribute("prevent-close");
    // Escape and outside clicks go through Carbon's cancellable "being closed" event.
    const closing = new CustomEvent("cds-modal-beingclosed", { cancelable: true });
    $("gift-modal-dialog").dispatchEvent(closing);
    expect(closing.defaultPrevented).toBe(true);
  });

  it("closes from Cancel and from Carbon's close, telling the caller once", async () => {
    for (const close of [
      ($) => press($("gift-modal-cancel-button")),
      ($) => $("gift-modal-dialog").dispatchEvent(new CustomEvent("cds-modal-closed", { bubbles: true })),
    ]) {
      const { wrapper, modal, $ } = await renderModal({ cancelLabel: "Cancel" });
      const closed = vi.fn();
      wrapper.addEventListener("modal-closed", closed);
      close($);
      await modal.updateComplete;
      expect(modal.open).toBe(false);
      expect(closed).toHaveBeenCalledOnce();
    }
  });

  it("styles a destructive confirmation and starts focus on Cancel", async () => {
    const { $ } = await renderModal({ danger: true, cancelLabel: "Cancel", submitLabel: "Delete" });
    expect($("gift-modal-submit-button")).toHaveAttribute("kind", "danger");
    expect($("gift-modal-submit-button").querySelector('[slot="icon"]')).toBeNull();
    expect($("gift-modal-cancel-button")).toHaveAttribute("data-modal-primary-focus");
  });

  it("lets a caller drop the icon and rename the test hooks", async () => {
    const { $ } = await renderModal({ hideIcon: true, testIds: { submit: "thing-save-button" } });
    expect($("thing-save-button").querySelector('[slot="icon"]')).toBeNull();
    expect($("gift-modal-dialog")).not.toBeNull();
  });
});
