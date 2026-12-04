// The Add Person dialog, shared by the People page and the Dashboard: gift-modal with name and email
// fields. It validates and emits `person-submit` ({ firstName, lastName, email }); the page script
// saves, drives `saving` and `error`, and sets `open = false` on success. Closing by the user emits
// gift-modal's `modal-closed`.
import { LitElement, html, nothing } from "lit";
import "@carbon/web-components/es/components/text-input/index.js";
import "@carbon/web-components/es/components/notification/index.js";
import "../gift-modal/gift-modal.js";

const TEST_IDS = {
  dialog: "people-add-modal",
  form: "people-add-form",
  submit: "people-save-button",
  cancel: "people-cancel-button",
  close: "people-close-button",
};

export class GiftAddPersonModal extends LitElement {
  static properties = {
    open: { type: Boolean, reflect: true },
    saving: { type: Boolean },
    error: { type: String },
    _formError: { state: true },
  };

  constructor() {
    super();
    this.open = false;
    this.saving = false;
    this.error = "";
    this._formError = "";
  }

  willUpdate(changed) {
    if (changed.has("open")) this._formError = "";
  }

  _submit(event) {
    const { form, complete } = event.detail;
    // `saving` below takes over from the shell's own lock.
    complete();
    if (this.saving) return;

    const value = (name) => form.querySelector(`[name="${name}"]`)?.value.trim() ?? "";
    const firstName = value("firstName");
    const lastName = value("lastName");
    const email = value("email");

    if (!firstName || !lastName) {
      this._formError = "Please enter both first and last name.";
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this._formError = "Please enter a valid email address.";
      return;
    }

    this._formError = "";
    // Set synchronously so a second submit in the same tick is ignored; the page script clears it
    // when the request settles.
    this.saving = true;
    this.dispatchEvent(new CustomEvent("person-submit", {
      detail: { firstName, lastName, email },
      bubbles: true,
      composed: true,
    }));
  }

  _close() {
    this.open = false;
  }

  _fields() {
    const message = this._formError || this.error;
    return html`
      <cds-text-input data-testid="people-first-name-input" name="firstName" label="First Name" required
        data-modal-primary-focus></cds-text-input>
      <cds-text-input data-testid="people-last-name-input" name="lastName" label="Last Name" required></cds-text-input>
      <cds-text-input data-testid="people-email-input" name="email" label="Email (Optional)" type="email"></cds-text-input>
      <div aria-live="polite">
        ${message
          ? html`<cds-inline-notification open role="group" hide-close-button data-testid="people-form-error"
              kind="error" title="Error" subtitle=${message}></cds-inline-notification>`
          : nothing}
      </div>
    `;
  }

  render() {
    // Rendered only while open, so each opening starts with empty fields.
    if (!this.open) return nothing;
    return html`<gift-modal
      open
      heading="Add Person"
      submit-label="Save Person"
      saving-label="Saving…"
      cancel-label="Cancel"
      .saving=${this.saving}
      .testIds=${TEST_IDS}
      .fields=${this._fields()}
      @item-submit=${this._submit}
      @modal-closed=${this._close}
    ></gift-modal>`;
  }
}

customElements.define("gift-add-person-modal", GiftAddPersonModal);
