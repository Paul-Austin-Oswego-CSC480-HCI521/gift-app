// The app's one modal shell, a composition of cds-modal. It owns the heading, close button, form,
// submit and (optional) Cancel buttons; callers supply the fields and do the saving. How to build a
// dialog on it: docs/carbon-conventions.md#modals.
//
// Properties:
//   open, heading, submitLabel (defaults to heading)
//   fields       a Lit template rendered inside the shell's form
//   saving       the caller's save is in flight: buttons and close are disabled
//   savingLabel  submit label while busy
//   cancelLabel  when set, a secondary Cancel button is shown
//   danger       destructive confirmation: danger submit button, no icon, focus starts on Cancel
//   hideIcon     drops the "add" icon from the submit button
//   testIds      { dialog, form, submit, cancel, close } data-testid overrides
// Events:
//   item-submit   detail { form, complete() }
//   modal-closed  the user closed it (X, Escape, outside click or Cancel)
//
// `fields` render in this component's shadow root, so a caller's styles do not reach them (use the
// .note class below for helper text) and its listeners must be arrow functions (Lit binds a method
// reference to this shell). Find inputs through detail.form.

import { LitElement, html, css, nothing } from "lit";
import Add16 from "@carbon/icons/es/add/16.js";
import { iconLoader } from "@carbon/web-components/es/globals/internal/icon-loader.js";
import "@carbon/web-components/es/components/modal/index.js";
import "@carbon/web-components/es/components/button/index.js";
import "@carbon/web-components/es/components/notification/index.js";
import "../../../styles/brand-theme.css";
import "../../../styles/carbon-shape-overrides.js";
import "../../../styles/carbon-font-overrides.js";
import { notificationTheme } from "../../../styles/notification-theme.js";

const TEST_IDS = {
  dialog: "gift-modal-dialog",
  form: "gift-modal-form",
  submit: "gift-modal-submit-button",
  cancel: "gift-modal-cancel-button",
  close: "gift-modal-close-button",
};

export class GiftModal extends LitElement {
  static properties = {
    open: { type: Boolean, reflect: true },
    heading: { type: String },
    submitLabel: { type: String, attribute: "submit-label" },
    fields: { attribute: false },
    saving: { type: Boolean },
    savingLabel: { type: String, attribute: "saving-label" },
    cancelLabel: { type: String, attribute: "cancel-label" },
    danger: { type: Boolean },
    hideIcon: { type: Boolean, attribute: "hide-icon" },
    testIds: { attribute: false },
    _submitting: { state: true },
  };

  // Layout from the finalized Add Gift mockup: 716px dialog and 408px form column.
  // notificationTheme is here because supplied fields render inside this shadow root.
  static styles = [notificationTheme, css`
    cds-modal {
      font-family: var(--font-family-heading);
    }

    cds-modal::part(dialog) {
      background: var(--card-background, #fcfbf4);
      border-radius: var(--radius-small, 0.25rem);
      overflow: hidden;
      box-sizing: border-box;
      inline-size: 44.75rem;
      max-inline-size: calc(100vw - var(--cds-spacing-07, 2rem));
      block-size: auto;
      max-block-size: calc(100dvh - var(--cds-spacing-07, 2rem));
    }

    cds-modal-header {
      overflow: visible;
      block-size: auto;
      min-block-size: 0;
      margin-block-end: 0;
      padding: var(--cds-spacing-10, 4rem) var(--cds-spacing-05, 1rem) 0;
    }

    cds-modal-close-button {
      inset-block-start: var(--cds-spacing-02, 0.25rem);
      inset-inline-end: var(--cds-spacing-02, 0.25rem);
    }

    cds-modal-heading,
    .gift-form {
      max-inline-size: 25.5rem;
      margin-inline: auto;
    }

    cds-modal-heading {
      padding: 0;
      font-family: var(--font-family-heading);
      font-size: var(--cds-heading-04-font-size, 1.5rem);
      line-height: 1.25;
      font-weight: 400;
      overflow-wrap: anywhere; /* a heading can carry a user's own text, such as a gift name */
    }

    cds-modal-body {
      margin: 0;
      min-block-size: 0;
      padding: var(--cds-spacing-02, 0.25rem) var(--cds-spacing-05, 1rem) var(--cds-spacing-07, 2rem);
      font-family: var(--font-family-body);
      --cds-field: var(--cds-field-02);
      --cds-label-01-font-size: 0.625rem;
      --cds-body-compact-01-font-size: 0.6875rem;
      --cds-body-01-font-size: 0.6875rem;
    }

    .gift-form {
      display: flex;
      flex-direction: column;
      gap: var(--cds-spacing-03, 0.5rem);
    }

    .actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: var(--cds-spacing-03, 0.5rem);
    }

    cds-button::part(button),
    cds-dropdown::part(trigger-button) {
      border-radius: 0;
    }

    p {
      margin: 0;
    }

    .note {
      color: var(--cds-text-secondary);
      font-size: var(--cds-helper-text-01-font-size, 0.75rem);
    }
  `];

  constructor() {
    super();
    this.open = false;
    this.heading = "";
    this.submitLabel = "";
    this.fields = nothing;
    this.saving = false;
    this.savingLabel = "";
    this.cancelLabel = "";
    this.danger = false;
    this.hideIcon = false;
    this.testIds = {};
    this._submitting = false;
  }

  get _busy() {
    return this.saving || this._submitting;
  }

  willUpdate(changed) {
    // A reopened modal must not stay locked by an earlier submission.
    if (changed.has("open") && !this.open) this._submitting = false;
  }

  _closeModal() {
    if (!this.open) return;
    this.open = false;
    this.dispatchEvent(new CustomEvent("modal-closed", { bubbles: true, composed: true }));
  }

  // Carbon's prevent-close only covers the X button, so Escape and outside clicks are stopped here.
  _holdWhileBusy(event) {
    if (this._busy) event.preventDefault();
  }

  _cancel() {
    if (!this._busy) this._closeModal();
  }

  _submitOnEnter(event) {
    if (
      event.key === "Enter" &&
      !event.defaultPrevented &&
      !event.isComposing &&
      event.target.localName === "cds-text-input"
    ) {
      event.preventDefault();
      event.currentTarget.requestSubmit();
    }
  }

  // Callers read values with new FormData(event.detail.form), but form.checkValidity()
  // does not validate Carbon controls. Call field.checkValidity() on each supplied
  // field to validate it and show its Carbon error message. Empty dropdowns give "",
  // unselected radio groups may be absent, and an untouched date picker can give
  // the string "undefined". Call event.detail.complete() after validation fails or
  // saving finishes (including errors) to allow another submission. A caller with its
  // own `saving` flag calls complete() straight away and binds that flag to `saving`.
  _submit(event) {
    event.preventDefault();
    if (this._busy) return;
    this._submitting = true;
    this.dispatchEvent(new CustomEvent("item-submit", {
      detail: { form: event.currentTarget, complete: () => { this._submitting = false; } },
      bubbles: true,
      composed: true,
    }));
  }

  render() {
    const ids = { ...TEST_IDS, ...this.testIds };
    const heading = this.heading || "Add Item";
    const submitLabel = this.submitLabel || heading;
    const busy = this._busy;

    return html`
      <cds-modal
        data-testid="${ids.dialog}"
        ?open=${this.open}
        ?prevent-close=${busy}
        aria-label=${heading}
        @cds-modal-beingclosed=${this._holdWhileBusy}
        @cds-modal-closed=${this._closeModal}
      >
        <cds-modal-header>
          <cds-modal-close-button data-testid="${ids.close}" ?disabled=${busy}></cds-modal-close-button>
          <cds-modal-heading>${heading}</cds-modal-heading>
        </cds-modal-header>

        <cds-modal-body>
          <form class="gift-form" data-testid="${ids.form}" @submit=${this._submit} @keydown=${this._submitOnEnter}>
            ${this.fields}

            <div class="actions">
              ${this.cancelLabel
                ? html`<cds-button
                    data-testid="${ids.cancel}"
                    type="button"
                    size="sm"
                    kind="secondary"
                    ?data-modal-primary-focus=${this.danger}
                    ?disabled=${busy}
                    @click=${this._cancel}
                  >${this.cancelLabel}</cds-button>`
                : nothing}
              <cds-button
                data-testid="${ids.submit}"
                type="button"
                size="sm"
                kind=${this.danger ? "danger" : "primary"}
                ?disabled=${busy}
                @click=${(event) => event.currentTarget.closest("form").requestSubmit()}
              >${busy && this.savingLabel ? this.savingLabel : submitLabel}${this.danger || this.hideIcon
                  ? nothing
                  : iconLoader(Add16, { slot: "icon", "aria-hidden": "true" })}</cds-button>
            </div>
          </form>
        </cds-modal-body>
      </cds-modal>
    `;
  }
}

customElements.define("gift-modal", GiftModal);
