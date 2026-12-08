// The All Gifts Edit Gift dialog: gift-modal prefilled from a stored gift. It validates and emits
// `gift-edit-submit` ({ name, occasionName, status }); the page script saves, drives `saving` and
// `error`, and sets `open = false` on success. Closing by the user emits gift-modal's `modal-closed`.
// The person is read-only text, because the API cannot move a gift to someone else.
import { LitElement, html, nothing } from "lit";
import "@carbon/web-components/es/components/text-input/index.js";
import "@carbon/web-components/es/components/radio-button/index.js";
import "@carbon/web-components/es/components/notification/index.js";
import "../shared/gift-modal/gift-modal.js";
import { formatDateLabel, statusChoice, toDate } from "../gift-all-gifts/all-gifts-model.js";

const TEST_IDS = {
  dialog: "edit-gift-modal-dialog",
  form: "edit-gift-modal-form",
  submit: "edit-gift-modal-submit-button",
  close: "edit-gift-modal-close-button",
};

export class GiftEditGiftModal extends LitElement {
  static properties = {
    open: { type: Boolean, reflect: true },
    gift: { attribute: false },
    personName: { type: String, attribute: "person-name" },
    saving: { type: Boolean },
    error: { type: String },
    _nameError: { state: true },
  };

  constructor() {
    super();
    this.open = false;
    this.gift = null;
    this.personName = "";
    this.saving = false;
    this.error = "";
    this._nameError = "";
  }

  willUpdate(changed) {
    if (changed.has("open") && this.open) this._nameError = "";
  }

  _submit(event) {
    const { form, complete } = event.detail;
    // `saving` below takes over from the shell's own lock.
    complete();
    if (this.saving) return;

    const field = (name) => form.querySelector(`[name="${name}"]`);
    const name = field("gift-name").value.trim();
    this._nameError = name ? "" : "Please enter a gift name.";
    if (!name) return;

    // Set synchronously so a second submit in the same tick is ignored; the page script clears it
    // when the request settles.
    this.saving = true;
    this.dispatchEvent(new CustomEvent("gift-edit-submit", {
      detail: {
        name,
        occasionName: field("occasion").value.trim(),
        status: field("edit-gift-status").value,
      },
      bubbles: true,
      composed: true,
    }));
  }

  _close() {
    this.open = false;
  }

  // The values below only change when `gift` does, so a re-render (saving, error) keeps what was typed.
  _fields() {
    const date = toDate(this.gift?.occasion?.date);

    return html`
      <p data-testid="edit-gift-modal-person-text">For: ${this.personName}</p>

      <cds-text-input
        data-testid="edit-gift-modal-name-input"
        name="gift-name"
        label="Gift Name"
        placeholder="Enter gift name"
        size="lg"
        type="text"
        required
        data-modal-primary-focus
        .value=${this.gift?.name ?? ""}
        ?invalid=${Boolean(this._nameError)}
        invalid-text=${this._nameError}
      ></cds-text-input>

      <cds-text-input
        data-testid="edit-gift-modal-occasion-input"
        name="occasion"
        label="Occasion"
        placeholder="Enter the occasion"
        size="lg"
        type="text"
        .value=${this.gift?.occasion?.name ?? ""}
        helper-text=${date ? `The date, ${formatDateLabel(date)}, is kept.` : ""}
      ></cds-text-input>

      <!-- Carbon links radios by name across the whole document, shadow roots included, so this
           must differ from the All Gifts status filter. -->
      <cds-radio-button-group
        data-testid="edit-gift-modal-status-group"
        legend-text="Set Status"
        label-position="right"
        orientation="horizontal"
        name="edit-gift-status"
        value=${statusChoice(this.gift)}
      >
        <cds-radio-button
          data-testid="edit-gift-modal-status-need-to-buy-radio"
          value="need-to-buy"
          label-text="Need to buy"
        ></cds-radio-button>

        <cds-radio-button
          data-testid="edit-gift-modal-status-purchased-radio"
          value="purchased"
          label-text="Purchased"
        ></cds-radio-button>
      </cds-radio-button-group>

      <div aria-live="polite">
        ${this.error
          ? html`<cds-inline-notification
              data-testid="edit-gift-modal-error-banner"
              kind="error"
              title="Error"
              subtitle=${this.error}
              role="group"
              hide-close-button
              open
            ></cds-inline-notification>`
          : nothing}
      </div>
    `;
  }

  render() {
    // Rendered only while open, so each opening starts from the stored gift.
    if (!this.open) return nothing;
    return html`<gift-modal
      open
      heading=${this.gift?.name ? `Edit Gift: ${this.gift.name}` : "Edit Gift"}
      submit-label="Save changes"
      saving-label="Saving…"
      hide-icon
      .testIds=${TEST_IDS}
      .saving=${this.saving}
      .fields=${this._fields()}
      @item-submit=${this._submit}
      @modal-closed=${this._close}
    ></gift-modal>`;
  }
}

customElements.define("gift-edit-gift-modal", GiftEditGiftModal);
