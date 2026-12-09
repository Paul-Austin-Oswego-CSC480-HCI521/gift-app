
import { LitElement, html, css, nothing } from "lit";
import "@carbon/web-components/es/components/button/index.js";
import "@carbon/web-components/es/components/link/index.js";
import "@carbon/web-components/es/components/notification/index.js";
import "../gift-wishlist-table/gift-wishlist-table.js";
import "../shared/gift-modal/gift-modal.js";
import { pageContentStyles } from "../../styles/page-content.js";
import { notificationTheme } from "../../styles/notification-theme.js";
import { toStatusLabel } from "../../api/gift-status.js";
import { colorStyles, preferenceText, renderColors, sizesText } from "../shared/preference-display.js";

const deleteTestIds = {
  dialog: "people-profile-delete-modal",
  form: "people-profile-delete-form",
  submit: "people-profile-delete-confirm-button",
  cancel: "people-profile-delete-cancel-button",
  close: "people-profile-delete-close-button",
};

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
    colorStyles,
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
    const fields = html`
      <p>This also deletes every gift on their list. It cannot be undone.</p>
      <div aria-live="polite">
        ${this.deleteError ? html`<cds-inline-notification open role="group" hide-close-button
          data-testid="people-profile-delete-error" kind="error" title="Not deleted"
          subtitle=${this.deleteError}></cds-inline-notification>` : nothing}
      </div>
    `;
    return html`
      <gift-modal open danger heading=${`Delete ${this.personName}?`} submit-label="Delete person"
        saving-label="Deleting…" cancel-label="Cancel"
        .saving=${this.deleting} .testIds=${deleteTestIds} .fields=${fields}
        @item-submit=${(event) => { event.detail.complete(); this._confirmDelete(); }}
        @modal-closed=${() => this.closeDeleteDialog()}></gift-modal>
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
        ${preferenceText(this.person, "relationship")}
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
            ${renderColors(this.person)}
          </div>

          <div class="card" data-testid="people-profile-sizes-card">
            <h3>Sizes</h3>
            <p>
              ${sizesText(this.person)}
            </p>
          </div>

          <div class="card" data-testid="people-profile-interests-card">
            <h3>Interests</h3>
            <p>
              ${preferenceText(this.person, 
                "interests",
                "interest",
                "hobbies"
              )}
            </p>
          </div>

          <div class="card" data-testid="people-profile-dislikes-card">
            <h3>Dislikes</h3>
            <p>
              ${preferenceText(this.person, 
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
          .addButtonLabel=${"Add Gift"}
          .emptyMessage=${`${this.personName} has no gifts yet. Use Add Gift to start their list.`}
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