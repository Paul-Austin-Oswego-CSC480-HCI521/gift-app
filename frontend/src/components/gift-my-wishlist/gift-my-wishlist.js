import { LitElement, html, nothing } from "lit";
import "@carbon/web-components/es/components/notification/index.js";
import "../gift-preferences-header/gift-preferences-header.js";
import "../gift-wishlist-table/gift-wishlist-table.js";
import { pageContentStyles } from "../../styles/page-content.js";
import { notificationTheme } from "../../styles/notification-theme.js";

// My Wish List page content: title, preferences header and the wishlist table. It only renders what
// it is given; the table's `wishlist-save` event bubbles out of this element for the page script.
export class GiftMyWishlist extends LitElement {
  static properties = {
    items: { attribute: false },
    loading: { type: Boolean },
    saving: { type: Boolean },
    error: { type: String },
    saveError: { type: String },
    saveSuccess: { type: String },
    preferences: { attribute: false },
    preferencesLoading: { type: Boolean },
    preferencesError: { type: String },
  };

  static styles = [pageContentStyles, notificationTheme];

  constructor() {
    super();
    this.items = [];
    this.loading = false;
    this.saving = false;
    this.error = "";
    this.saveError = "";
    this.saveSuccess = "";
    this.preferences = null;
    this.preferencesLoading = false;
    this.preferencesError = "";
  }

  // `saving` reaches the table through this component's render, and the table ignores
  // closeEditor() while it is still saving, so wait for both updates before closing.
  async closeEditor() {
    await this.updateComplete;
    const table = this.renderRoot.querySelector("gift-wishlist-table");
    await table?.updateComplete;
    table?.closeEditor();
  }

  render() {
    return html`
      <header class="page-header">
        <h1 data-testid="my-wishlist-heading">My Wish List</h1>
        <gift-preferences-header
          .preferences=${this.preferences}
          ?loading=${this.preferencesLoading}
          .error=${this.preferencesError}
        ></gift-preferences-header>
      </header>
      <div class="live-region" aria-live="polite" data-testid="my-wishlist-live-region">
        ${this.saveSuccess ? html`<cds-inline-notification open role="group" data-testid="my-wishlist-save-success" aria-label="Close notification"
          kind="success" title="Item saved" subtitle=${this.saveSuccess}
          @cds-notification-closed=${() => { this.saveSuccess = ""; }}></cds-inline-notification>` : nothing}
      </div>
      <gift-wishlist-table
        data-testid="my-wishlist-table"
        .items=${this.items}
        ?loading=${this.loading}
        ?saving=${this.saving}
        .error=${this.error}
        .saveError=${this.saveError}
      ></gift-wishlist-table>
    `;
  }
}

customElements.define("gift-my-wishlist", GiftMyWishlist);
