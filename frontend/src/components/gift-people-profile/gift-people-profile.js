
import { LitElement, html, css, nothing } from "lit";
import "@carbon/web-components/es/components/button/index.js";
import "@carbon/web-components/es/components/modal/index.js";
import "@carbon/web-components/es/components/link/index.js";
import "@carbon/web-components/es/components/notification/index.js";
import "../gift-wishlist-table/gift-wishlist-table.js";
import { pageContentStyles } from "../../styles/page-content.js";
import { notificationTheme } from "../../styles/notification-theme.js";
import { toStatusLabel } from "../../api/gift-status.js";

const normalize = (value) =>
  String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

// Favorite color swatches: the text is split on "," ";" or "|", and each part gets a circle if it
// is a name listed here or a 3 or 6 digit hex code. See docs/person-preferences.md.
const COLOR_NAMES = {
  red: "#e53935",
  orange: "#fb8c00",
  yellow: "#fdd835",
  green: "#43a047",
  blue: "#1e88e5",
  purple: "#8e24aa",
  pink: "#ec407a",
  black: "#212121",
  white: "#ffffff",
  gray: "#9e9e9e",
  grey: "#9e9e9e",
  brown: "#795548",
  teal: "#00897b",
  navy: "#1a237e",
  gold: "#d4af37",
  silver: "#b0bec5",
  beige: "#d6c6a5",
  maroon: "#800000",
};

function displayValue(value) {
  if (value == null || value === "") {
    return "Not provided";
  }

  if (Array.isArray(value)) {
    const parts = value
      .map(displayValue)
      .filter((part) => part !== "Not provided");

    return parts.length ? parts.join(", ") : "Not provided";
  }

  if (typeof value === "object") {
    return displayValue(
      value.value ?? value.label ?? value.name ?? value.text
    );
  }

  return String(value).trim() || "Not provided";
}

const SIZE_FIELDS = [
  ["Shirt", "shirtSize"],
  ["Pants", "pantSize"],
  ["Shoe", "shoeSize"],
  ["Jacket", "jacketSize"],
  ["Dress", "dressSize"],
  ["Ring", "ringSize"],
];

function colorTokens(value) {
  if (value == null) return [];

  if (Array.isArray(value)) {
    return value.flatMap(colorTokens);
  }

  if (typeof value === "object") {
    return colorTokens(
      value.value ?? value.label ?? value.name
    );
  }

  return String(value)
    .split(/[,;|]/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function validColor(token) {
  const lower = token.toLowerCase().trim();

  if (Object.prototype.hasOwnProperty.call(COLOR_NAMES, lower)) {
    return COLOR_NAMES[lower];
  }

  return /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(lower)
    ? lower
    : null;
}

export class GiftingPeopleProfile extends LitElement {
  static properties = {
    person: { attribute: false },
    loading: { type: Boolean },
    error: { type: String },
    saving: { type: Boolean },
    saveError: { type: String },
    saveSuccess: { type: String },
    deleting: { type: Boolean },
    deleteError: { type: String },
    _confirmingDelete: { state: true },
  };

  static styles = [
    pageContentStyles,
    notificationTheme,
    css`
      :host {
        display: block;
        min-width: 0;
      }

      .breadcrumb {
        font-size: 0.875rem;
        margin-bottom: 0.75rem;
      }

      .breadcrumb a {
        color: var(--cds-link-primary);
      }

      h1 {
        margin-bottom: 0.25rem;
      }

      /* The breadcrumb, title and relationship are one sticky header (.page-header). Its own
         margins give the spacing, so drop the shared flex gap. */
      .page-header {
        gap: 0;
      }

      .relationship {
        margin: 0;
      }

      .preferences {
        background: var(--cds-layer-01);
        border-radius: 10px;
        padding: 1.25rem;
        margin-bottom: 1.5rem;
      }

      .preferences h2 {
        margin: 0 0 1rem;
        font-size: 1rem;
      }

      .cards {
        display: grid;
        grid-template-columns:
          repeat(auto-fit, minmax(150px, 1fr));
        gap: 1rem;
      }

      .card {
        background: var(--card-background, #fcfbf4);
        border-radius: 8px;
        padding: 1rem;
        overflow-wrap: anywhere;
      }

      .card h3 {
        margin: 0 0 0.5rem;
        font-size: 0.8rem;
      }

      .card p {
        margin: 0;
      }

      .colors {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 0.5rem;
      }

      .color-item {
        display: inline-flex;
        align-items: center;
        gap: 0.3rem;
      }

      .swatch {
        display: inline-block;
        width: 1.4rem;
        height: 1.4rem;
        border-radius: 50%;
        border: 1px solid #777;
        flex: none;
      }

      .color-name {
        font-size: 0.8rem;
      }

      .wishlist h2 {
        margin: 0 0 1rem;
      }

      .danger-zone {
        margin-block-start: var(--cds-spacing-06, 1.5rem);
      }

      .note {
        font-size: 0.8rem;
        color: var(--cds-text-secondary);
      }
    `,
  ];

  constructor() {
    super();
    this.person = null;
    this.loading = true;
    this.error = "";
    this.saving = false;
    this.saveError = "";
    this.saveSuccess = "";
    this.deleting = false;
    this.deleteError = "";
    this._confirmingDelete = false;
  }

  openDeleteDialog() {
    this.deleteError = "";
    this._confirmingDelete = true;
  }

  async closeDeleteDialog() {
    if (this.deleting) return;
    this._confirmingDelete = false;
    await this.updateComplete;
    this.renderRoot.querySelector(".danger-zone cds-button")?.focus();
  }

  _confirmDelete() {
    if (this.deleting) return;
    this.dispatchEvent(new CustomEvent("person-delete", { bubbles: true, composed: true }));
  }

  _renderDeleteDialog() {
    if (!this._confirmingDelete) return nothing;
    return html`
      <cds-modal open data-testid="people-profile-delete-modal" aria-label="Delete person"
        ?prevent-close=${this.deleting} @cds-modal-closed=${() => this.closeDeleteDialog()}>
        <cds-modal-header>
          <cds-modal-close-button ?disabled=${this.deleting}></cds-modal-close-button>
          <cds-modal-heading>Delete ${this.personName}?</cds-modal-heading>
        </cds-modal-header>
        <cds-modal-body>
          <p>This also deletes every gift on their list. It cannot be undone.</p>
          <div class="live-region" aria-live="polite">
            ${this.deleteError ? html`<cds-inline-notification open role="group" hide-close-button
              data-testid="people-profile-delete-error" kind="error" title="Not deleted"
              subtitle=${this.deleteError}></cds-inline-notification>` : nothing}
          </div>
        </cds-modal-body>
        <cds-modal-footer>
          <cds-button data-testid="people-profile-delete-cancel-button" kind="secondary" data-modal-primary-focus
            ?disabled=${this.deleting} @click=${() => this.closeDeleteDialog()}>Cancel</cds-button>
          <cds-button data-testid="people-profile-delete-confirm-button" kind="danger"
            ?disabled=${this.deleting} @click=${this._confirmDelete}>${this.deleting ? "Deleting…" : "Delete person"}</cds-button>
        </cds-modal-footer>
      </cds-modal>
    `;
  }

  // The table lives in this shadow root, so the page script cannot reach it through the
  // wishlist-save event target (retargeted to this host). Delegate instead.
  // `saving` reaches the table through this component's render, and the table ignores
  // closeEditor() while it is still saving, so wait for both updates before closing.
  async closeEditor() {
    await this.updateComplete;
    const table = this.renderRoot.querySelector("gift-wishlist-table");
    await table?.updateComplete;
    table?.closeEditor();
  }

  get personName() {
    const p = this.person ?? {};

    return (
      p.fullName ||
      [p.firstName, p.lastName]
        .filter(Boolean)
        .join(" ") ||
      p.name ||
      "Person"
    );
  }

  preferenceValue(...keys) {
  const p = this.person ?? {};

  const sources = [p, p.preferences].filter(
    (source) => source && typeof source === "object"
  );

  for (const source of sources) {
    for (const [name, value] of Object.entries(source)) {
      if (
        keys.some((key) => normalize(key) === normalize(name)) &&
        value != null &&
        value !== ""
      ) {
        return value;
      }
    }
  }

  const attributes = Array.isArray(p.attributes)
    ? p.attributes
    : [];

  for (const attribute of attributes) {
    const name =
      attribute.attribute_name ??
      attribute.attributeName ??
      attribute.name ??
      attribute.key;

    if (keys.some((key) => normalize(key) === normalize(name))) {
      const value =
        attribute.value ??
        attribute.attributeValue ??
        attribute.values;

      if (value != null && value !== "") {
        return value;
      }
    }
  }

  return null;
}

preference(...keys) {
  return displayValue(this.preferenceValue(...keys));
}

  sizes() {
    const parts = SIZE_FIELDS.map(([label, key]) => {
      const value = this.preference(key);
      return value === "Not provided" ? null : `${label}: ${value}`;
    }).filter(Boolean);

    return parts.length
      ? parts.join(", ")
      : this.preference("sizes", "size", "clothingSize");
  }

  renderColors() {
  const raw = this.preferenceValue(
    "favoriteColors",
    "favorite colors",
    "favoriteColor",
    "colors",
    "color"
  );

  const colors = colorTokens(raw);

  if (!colors.length) {
    return html`<p>Not provided</p>`;
  }

  return html`
    <div class="colors">
      ${colors.map((color) => {
        const swatch = validColor(color);

        return html`
          <span class="color-item">
            ${swatch
              ? html`
                  <span
                    class="swatch"
                    style=${`background-color: ${swatch}`}
                    role="img"
                    aria-label=${color}
                  ></span>
                `
              : ""}
            <span class="color-name">${color}</span>
          </span>
        `;
      })}
    </div>
  `;
}
  render() {
    if (this.loading) {
      return html`
        <p role="status" data-testid="people-profile-loading">Loading person profile…</p>
      `;
    }

    // With no person there is nothing else to show. A failed refresh keeps what is already loaded.
    if (this.error && !this.person) {
      return html`
        <p role="alert" data-testid="people-profile-error-message">
          ${this.error}
          <cds-link data-testid="people-profile-back-link" href="/people">Back to People</cds-link>
        </p>
      `;
    }

    const gifts = Array.isArray(this.person?.gifts)
      ? this.person.gifts
      : [];

    
    const items = gifts.map((gift) => {
      return {
        ...gift,
        giftName: gift.giftName ?? gift.name ?? "",
        value: gift.value ?? gift.price ?? 0,
        status: toStatusLabel(gift.status),
      };
    });


    return html`
      <header class="page-header">
      <div
        class="breadcrumb"
        data-testid="people-profile-breadcrumb"
        role="navigation"
        aria-label="Breadcrumb"
      >
        <cds-link data-testid="people-profile-people-link" href="/people">People</cds-link>
        / ${this.personName}
      </div>

      <h1 data-testid="people-profile-heading">${this.personName}</h1>

      <p class="relationship" data-testid="people-profile-relationship">
        Relationship:
        ${this.preference("relationship")}
      </p>
      </header>

      <section
        class="preferences"
        data-testid="people-profile-preferences"
        aria-label="Person preferences"
      >
        <h2>
          ${this.personName}'s Preferences
        </h2>

        <div class="cards">
          <div class="card" data-testid="people-profile-favorite-colors-card">
            <h3>Favorite Colors</h3>
            ${this.renderColors()}
          </div>

          <div class="card" data-testid="people-profile-sizes-card">
            <h3>Sizes</h3>
            <p>
              ${this.sizes()}
            </p>
          </div>

          <div class="card" data-testid="people-profile-interests-card">
            <h3>Interests</h3>
            <p>
              ${this.preference(
                "interests",
                "interest",
                "hobbies"
              )}
            </p>
          </div>

          <div class="card" data-testid="people-profile-dislikes-card">
            <h3>Dislikes</h3>
            <p>
              ${this.preference(
                "dislikes",
                "dislike"
              )}
            </p>
          </div>
        </div>
      </section>

      
      <section class="wishlist" data-testid="people-profile-wishlist" aria-label="Person gift list">
        <div class="live-region" aria-live="polite" data-testid="people-profile-live-region">
          ${this.error
            ? html`<cds-inline-notification
                open
                role="group"
                data-testid="people-profile-refresh-error" aria-label="Close notification"
                kind="error"
                title="Could not refresh"
                subtitle=${this.error}
                @cds-notification-closed=${() => { this.error = ""; }}
              ></cds-inline-notification>`
            : nothing}
          ${this.saveSuccess
            ? html`<cds-inline-notification
                open
                role="group"
                data-testid="people-profile-save-success" aria-label="Close notification"
                kind="success"
                title="Gift added"
                subtitle=${this.saveSuccess}
                @cds-notification-closed=${() => { this.saveSuccess = ""; }}
              ></cds-inline-notification>`
            : nothing}
        </div>
        <gift-wishlist-table
          ?saving=${this.saving}
          .saveError=${this.saveError}
          .items=${items}
          .listTitle=${`${this.personName}'s list`}
          .addButtonLabel=${"Add to Gift"}
          priority-preview
        ></gift-wishlist-table>
      </section>

      <div class="danger-zone">
        <cds-button data-testid="people-profile-delete-button" kind="danger-tertiary"
          @click=${this.openDeleteDialog}>Delete person</cds-button>
      </div>
      ${this._renderDeleteDialog()}
    `;
  }
}

customElements.define("gift-people-profile", GiftingPeopleProfile);