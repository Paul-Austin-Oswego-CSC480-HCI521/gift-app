//Note. Every gift is currently sent with the type "gift". This would need to be changed to
//something dynamic, otherwise it is redundant.

// The Dashboard's Add Gift dialog: gift-modal with the gift fields. It validates and emits
// `gift-submit` ({ personId, gift }); the page script saves, drives `saving` and `error`, and sets
// `open = false` on success. Closing by the user emits gift-modal's `modal-closed`.
import { LitElement, html, nothing } from "lit";
import "@carbon/web-components/es/components/text-input/index.js";
import "@carbon/web-components/es/components/dropdown/index.js";
import "@carbon/web-components/es/components/radio-button/index.js";
import "@carbon/web-components/es/components/notification/index.js";
import "../shared/gift-modal/gift-modal.js";

const STAGES = {
  "need-to-buy": "updated",
  purchased: "purchased",
};

export class GiftAddGiftModal extends LitElement {
  static properties = {
    open: { type: Boolean, reflect: true },
    people: { attribute: false },
    saving: { type: Boolean },
    error: { type: String },
    _personId: { state: true },
    _errors: { state: true },
  };

  constructor() {
    super();
    this.open = false;
    this.people = [];
    this.saving = false;
    this.error = "";
    this._personId = "";
    this._errors = {};
  }

  willUpdate(changed) {
    // Each opening starts with a blank form.
    if (changed.has("open") && this.open) {
      this._personId = "";
      this._errors = {};
    }
  }

  _submit(event) {
    const { form, complete } = event.detail;
    // `saving` below takes over from the shell's own lock.
    complete();
    if (this.saving) return;

    const field = (name) => form.querySelector(`[name="${name}"]`);
    const name = field("gift-name").value.trim();
    const link = field("gift-link").value.trim();
    const quantity = Number(field("quantity").value) || 1;
    const occasion = field("occasion").value.trim();
    const date = field("date").value.trim();
    const status = field("status").value;

    const errors = {};
    if (!name) errors.name = "Please enter a gift name.";
    if (!this._personId) errors.person = "Please choose who this gift is for.";
    this._errors = errors;
    if (Object.keys(errors).length) return;

    // Set synchronously so a second submit in the same tick is ignored; the page script clears it
    // when the request settles.
    this.saving = true;
    this.dispatchEvent(new CustomEvent("gift-submit", {
      detail: {
        personId: this._personId,
        gift: {
          name,
          type: "gift",
          link,
          quantity,
          status: { stage: STAGES[status] ?? status },
          occasion: occasion || date
              ? { name: occasion || undefined, date: date || undefined }
              : undefined,
        },
      },
      bubbles: true,
      composed: true,
    }));
  }

  _close() {
    this.open = false;
  }

  _selectPerson(value) {
    this._personId = value;
    this._errors = { ...this._errors, person: undefined };
  }

  _fields() {
    return html`
      <cds-text-input
        data-testid="gift-modal-name-input"
        name="gift-name"
        label="Gift Name"
        placeholder="Enter gift name"
        size="lg"
        type="text"
        required
        data-modal-primary-focus
        ?invalid=${Boolean(this._errors.name)}
        invalid-text=${this._errors.name ?? ""}
      ></cds-text-input>

      <cds-text-input
        data-testid="gift-modal-link-input"
        name="gift-link"
        label="Gift Link"
        placeholder="Enter a link to the gift"
        size="lg"
        type="url"
      ></cds-text-input>

      <cds-text-input
        data-testid="gift-modal-quantity-input"
        name="quantity"
        label="Quantity"
        placeholder="Insert Quantity"
        size="lg"
        type="text"
      ></cds-text-input>

      <cds-text-input
        data-testid="gift-modal-occasion-input"
        name="occasion"
        label="Occasion"
        placeholder="Enter the occasion"
        size="lg"
        type="text"
      ></cds-text-input>

      <cds-text-input
        data-testid="gift-modal-date-input"
        name="date"
        label="Occasion Date"
        size="lg"
        type="date"
      ></cds-text-input>

      <cds-dropdown
        data-testid="gift-modal-person-dropdown"
        name="person-id"
        title-text="Who is this gift for?"
        label="Choose a person"
        direction="bottom"
        ?invalid=${Boolean(this._errors.person)}
        invalid-text=${this._errors.person ?? ""}
        @cds-dropdown-selected=${(event) => this._selectPerson(event.detail.item.value)}
      >
        ${(this.people ?? []).map(
          (person) => html`
            <cds-dropdown-item data-testid="gift-modal-person-option-${person.id}" value="${person.id}">
              ${person.fullName ?? "Unnamed person"}
            </cds-dropdown-item>
          `
        )}
      </cds-dropdown>

      <cds-radio-button-group
        data-testid="gift-modal-status-group"
        legend-text="Set Status"
        label-position="right"
        orientation="horizontal"
        name="status"
        value="need-to-buy"
      >
        <cds-radio-button
          data-testid="gift-modal-status-need-to-buy-radio"
          value="need-to-buy"
          label-text="Need to buy"
        ></cds-radio-button>

        <cds-radio-button
          data-testid="gift-modal-status-purchased-radio"
          value="purchased"
          label-text="Purchased"
        ></cds-radio-button>
      </cds-radio-button-group>

      <div aria-live="polite">
        ${this.error
          ? html`<cds-inline-notification
              data-testid="gift-modal-error-banner"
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
    // Rendered only while open, so each opening starts with empty fields.
    if (!this.open) return nothing;
    return html`<gift-modal
      open
      heading="Add Gift"
      saving-label="Adding…"
      .saving=${this.saving}
      .fields=${this._fields()}
      @item-submit=${this._submit}
      @modal-closed=${this._close}
    ></gift-modal>`;
  }
}

customElements.define("gift-add-gift-modal", GiftAddGiftModal);
