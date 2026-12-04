import { LitElement, html, nothing, css } from "lit";
import "@carbon/web-components/es/components/button/index.js";
import "@carbon/web-components/es/components/inline-loading/index.js";
import "@carbon/web-components/es/components/notification/index.js";
import "@carbon/web-components/es/components/search/index.js";
import "@carbon/web-components/es/components/text-input/index.js";
import { iconLoader } from "@carbon/web-components/es/globals/internal/icon-loader.js";
import Add16 from "@carbon/icons/es/add/16.js";
import "../gift-tile/gift-tile.js";
import { pageContentStyles } from "../../styles/page-content.js";
import { notificationTheme } from "../../styles/notification-theme.js";

// Figma "People" frame (5:26022): title, a search + Add Person toolbar, then a wrapping grid of
// gift-tile cards. Page padding comes from .page-main, so the host adds none.
export class GiftPeople extends LitElement {
  static properties = {
    people: { type: Array },
    loading: { type: Boolean },
    error: { type: String },
    success: { type: String },
    saving: { type: Boolean },
    formError: { state: true },
    search: { type: String },
    showForm: { type: Boolean },
    loadFailed: { type: Boolean },
  };

  static styles = [
    pageContentStyles,
    notificationTheme,
    css`
    h2 {
      margin: 0;
      font-family: var(--font-family-heading);
    }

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

    .form {
      display: flex;
      flex-direction: column;
      gap: var(--cds-spacing-05);
      padding: 1.25rem; /* 20px */
      background: var(--cds-layer-01);
    }

    .form-actions {
      display: flex;
      gap: var(--cds-spacing-05);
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
    this.formError = "";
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
    this.formError = "";
    this.showForm = true;
  }

  closeForm() {
    this.showForm = false;
    this.formError = "";
    this.focusAddButton();
  }

  // Controls that disappear (the form, a dismissed banner, Retry) would otherwise drop focus on the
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

  _submitOnEnter(event) {
    if (
      event.key === "Enter" &&
      !event.defaultPrevented &&
      !event.isComposing &&
      event.target.localName === "cds-text-input"
    ) {
      this.submitPerson(event);
    }
  }

  submitPerson(event) {
    event.preventDefault();
    // A click on Save also submits the form, and a double click or Enter can repeat both, so ignore
    // anything that arrives while a save is pending.
    if (this.saving) return;

    const firstName = this.renderRoot.querySelector('[name="firstName"]')?.value.trim() ?? "";
    const lastName = this.renderRoot.querySelector('[name="lastName"]')?.value.trim() ?? "";
    const email = this.renderRoot.querySelector('[name="email"]')?.value.trim() ?? "";

    if (!firstName || !lastName) {
      this.formError = "Please enter both first and last name.";
      return;
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.formError = "Please enter a valid email address.";
      return;
    }

    this.formError = "";
    this.success = "";
    // Set synchronously so a second submit in the same tick is ignored; the page script clears it
    // when the request settles.
    this.saving = true;

    this.dispatchEvent(new CustomEvent("add-person", {
      detail: { firstName, lastName, email },
      bubbles: true,
      composed: true,
    }));
  }

  updated(changed) {
    if (changed.has("people") && this.showForm) {
      this.showForm = false;
    }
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

      ${this.showForm ? html`
        <form class="form" data-testid="people-add-form" @submit=${this.submitPerson} @keydown=${this._submitOnEnter}>
          <h2>Add Person</h2>
          <cds-text-input data-testid="people-first-name-input" name="firstName" label="First Name" required></cds-text-input>
          <cds-text-input data-testid="people-last-name-input" name="lastName" label="Last Name" required></cds-text-input>
          <cds-text-input data-testid="people-email-input" name="email" label="Email (Optional)" type="email"></cds-text-input>
          <div class="form-actions">
            <cds-button data-testid="people-save-button" type="submit" button-type="submit" ?disabled=${this.saving} @click=${this.submitPerson}>${this.saving ? "Saving…" : "Save Person"}</cds-button>
            <cds-button data-testid="people-cancel-button" kind="secondary" type="button" ?disabled=${this.saving} @click=${this.closeForm}>Cancel</cds-button>
          </div>
          <div class="live-region" aria-live="polite">
            ${this.formError ? html`
              <cds-inline-notification open role="group" data-testid="people-form-error" aria-label="Close notification" kind="error" title="Error" subtitle=${this.formError}
                @cds-notification-closed=${() => { this.formError = ""; }}></cds-inline-notification>
            ` : nothing}
          </div>
        </form>
      ` : nothing}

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
    `;
  }
}

customElements.define("gift-people", GiftPeople);
