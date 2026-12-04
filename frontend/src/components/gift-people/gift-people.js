import { LitElement, html, nothing, css } from "lit";
import "@carbon/web-components/es/components/button/index.js";
import "@carbon/web-components/es/components/inline-loading/index.js";
import "@carbon/web-components/es/components/notification/index.js";
import "@carbon/web-components/es/components/search/index.js";
import { iconLoader } from "@carbon/web-components/es/globals/internal/icon-loader.js";
import Add16 from "@carbon/icons/es/add/16.js";
import "../gift-tile/gift-tile.js";
import "../shared/gift-add-person-modal/gift-add-person-modal.js";
import { pageContentStyles } from "../../styles/page-content.js";
import { notificationTheme } from "../../styles/notification-theme.js";

// Figma "People" frame (5:26022): title, a search + Add Person toolbar, then a wrapping grid of
// gift-tile cards. Page padding comes from .page-main, so the host adds none. Add Person opens
// gift-add-person-modal, whose `person-submit` event reaches the page script through this element.
export class GiftPeople extends LitElement {
  static properties = {
    people: { type: Array },
    loading: { type: Boolean },
    error: { type: String },
    success: { type: String },
    saving: { type: Boolean },
    saveError: { type: String },
    search: { type: String },
    showForm: { type: Boolean },
    loadFailed: { type: Boolean },
  };

  static styles = [
    pageContentStyles,
    notificationTheme,
    css`
    .toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--cds-spacing-05);
    }

    cds-search {
      inline-size: 22.375rem; /* Figma: 358 */
      max-inline-size: 100%;
    }

    .grid {
      display: grid;
      inline-size: 100%;
      box-sizing: border-box;
      grid-template-columns: repeat(auto-fill, minmax(15.625rem, 1fr)); /* Figma tile: 250 minimum */
      row-gap: 1.5rem; /* Figma: 24 vertical */
      column-gap: 1.125rem; /* Figma: 18 horizontal */
      /* room for the tile's offset shadow so the page does not clip it */
      padding: 2px 8px 8px 2px;
    }

    /* gift-tile caps its width at the Figma card size; here the cards stretch to fill their grid column. */
    gift-tile {
      max-inline-size: none;
    }

    .message {
      margin: 0;
    }

    @media (max-width: 500px) {
      .toolbar {
        flex-direction: column;
        align-items: stretch;
      }

      cds-search {
        inline-size: 100%;
      }
    }
  `,
  ];

  constructor() {
    super();
    this.people = [];
    this.loading = false;
    this.error = "";
    this.success = "";
    this.saving = false;
    this.saveError = "";
    this.search = "";
    this.showForm = false;
    this.loadFailed = false;
  }

  get filteredPeople() {
    const term = this.search.trim().toLocaleLowerCase();
    return [...(Array.isArray(this.people) ? this.people : [])]
      .sort((a, b) =>
        (a.firstName ?? "").localeCompare(b.firstName ?? "", undefined, { sensitivity: "base" }) ||
        (a.lastName ?? "").localeCompare(b.lastName ?? "", undefined, { sensitivity: "base" })
      )
      .filter((person) => {
        const name = person.fullName || [person.firstName, person.lastName].filter(Boolean).join(" ");
        return name.toLocaleLowerCase().includes(term);
      });
  }

  openForm() {
    this.saveError = "";
    this.showForm = true;
  }

  closeForm() {
    this.showForm = false;
    this.saveError = "";
    this.focusAddButton();
  }

  // Controls that disappear (the dialog, a dismissed banner, Retry) would otherwise drop focus on the
  // page body, so send it back to Add Person.
  async focusAddButton() {
    await this.updateComplete;
    this.renderRoot.querySelector(".toolbar cds-button")?.focus();
  }

  _dismiss(key) {
    this[key] = "";
    this.focusAddButton();
  }

  _retry() {
    this.focusAddButton();
    this.dispatchEvent(new CustomEvent("people-reload", { bubbles: true, composed: true }));
  }

  render() {
    return html`
      <header class="page-header">
      <h1 data-testid="people-heading">People</h1>

      <div class="toolbar">
        <cds-search
          data-testid="people-search-input"
          label-text="Search for people"
          close-button-label-text="Clear search"
          placeholder="Search for people"
          .value=${this.search}
          @cds-search-input=${(event) => { this.search = event.detail.value; }}
        ></cds-search>
        <cds-button data-testid="people-add-button" @click=${this.openForm}>
          Add Person ${iconLoader(Add16, { slot: "icon" })}
        </cds-button>
      </div>
      </header>

      <div class="live-region" aria-live="polite" data-testid="people-live-region">
        ${this.error ? html`
          <cds-inline-notification open role="group" data-testid="people-error-banner" aria-label="Close notification" kind="error" title="Error" subtitle=${this.error}
            @cds-notification-closed=${() => this._dismiss("error")}></cds-inline-notification>
        ` : nothing}

        ${this.success ? html`
          <cds-inline-notification open role="group" data-testid="people-success-banner" aria-label="Close notification" kind="success" title="Success" subtitle=${this.success}
            @cds-notification-closed=${() => this._dismiss("success")}></cds-inline-notification>
        ` : nothing}
      </div>

      ${this.loadFailed && !this.loading ? html`
        <div>
          <cds-button data-testid="people-retry-button" kind="tertiary" @click=${this._retry}>Retry loading people</cds-button>
        </div>
      ` : nothing}

      ${this.loading ? html`<div role="status" aria-live="polite" data-testid="people-loading">
          <cds-inline-loading status="active" assistive-text="Loading people">Loading people…</cds-inline-loading>
        </div>` : nothing}

      ${!(this.loading && !this.people?.length) ? html`
        <div class="grid" data-testid="people-grid">
          ${this.filteredPeople.map((person) => html`
            <gift-tile type="person" data-testid="people-tile-${person.id}" href=${`/gift-people-profile?personId=${person.id}`}>
              <span>${person.fullName || [person.firstName, person.lastName].filter(Boolean).join(" ")}</span>
            </gift-tile>
          `)}
          <gift-tile type="add" data-testid="people-add-tile" add-label="Add person" @gift-tile-add=${this.openForm}></gift-tile>
        </div>
        ${this.filteredPeople.length === 0 && !(this.loadFailed && !this.people?.length) ? html`
          <p class="message" data-testid="people-empty-message">${this.search ? "No matching people found." : "No people yet. Add your first person."}</p>
        ` : nothing}
      ` : nothing}

      <gift-add-person-modal
        ?open=${this.showForm}
        .saving=${this.saving}
        .error=${this.saveError}
        @modal-closed=${this.closeForm}
      ></gift-add-person-modal>
    `;
  }
}

customElements.define("gift-people", GiftPeople);
