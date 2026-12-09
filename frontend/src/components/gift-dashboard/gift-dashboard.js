import { LitElement, html, css, nothing } from "lit";
import "@carbon/web-components/es/components/inline-loading/index.js";
import "@carbon/web-components/es/components/notification/index.js";
import { iconLoader } from "@carbon/web-components/es/globals/internal/icon-loader.js";
import GiftPictogram from "@carbon/pictograms/es/gift/index.js";
import ShoppingCartPictogram from "@carbon/pictograms/es/shopping--cart/index.js";
import "./dashboard-card.js"; // adjust paths to wherever you save these
import "./dashboard-row.js";
import { routes } from "../../config/routes.js";
import { notificationTheme } from "../../styles/notification-theme.js";
import { pageContentStyles } from "../../styles/page-content.js";

const MAX_ROWS = 7;

function ordinal(n) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

// Date-only strings (2026-10-23) parse as UTC and can show up a day early locally,
// so pin them to local midnight.
function toDate(value) {
  if (!value) return null;
  const d = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T00:00:00`)
    : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

// "October 23rd, 2026", matching the mockup
function formatDate(value) {
  const d = toDate(value);
  if (!d) return "";
  const month = d.toLocaleDateString("en-US", { month: "long" });
  return `${month} ${ordinal(d.getDate())}, ${d.getFullYear()}`;
}

// The dashboard's page content: three summary cards (People, Gifts to Buy, My Wishlist).
// It only renders what it is given (`user`, `wishlist`, `loading`, `error`) so stories and tests need no
// network; the page script fetches the data and listens for these events:
//   add-person   the Add Person button was pressed (the page opens the Add Person dialog)
//   add-gift     the Add Gift button was pressed
//   add-item     the Add Item button was pressed
//   gift-toggle  a gift checkbox changed; detail: { gift, checked }
export class GiftDashboard extends LitElement {
  static properties = {
    user: { type: Object },
    loading: { type: Boolean, reflect: true },
    error: { type: String },
    // Gift ids whose purchased status is being saved: the row shows checked and disabled so a
    // second click cannot send a second request, and dropping the id reverts the checkbox.
    pendingGiftIds: { attribute: false },
    toggleError: { type: String },
    success: { type: String },
    successCard: { type: String },
    wishlist: { attribute: false },
    wishlistError: { type: String },
  };

  static styles = [
    notificationTheme,
    pageContentStyles,
    css`
      .grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 2.8125rem; /* Figma: 45 between cards */
        align-items: start;
      }

      @media (max-width: 66rem) {
        .grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ];

  constructor() {
    super();
    this.user = null;
    this.loading = false;
    this.error = "";
    this.pendingGiftIds = [];
    this.toggleError = "";
    this.success = "";
    this.successCard = "people"; // where focus goes when the success message is closed
    this.wishlist = [];
    this.wishlistError = "";
  }

  _emit(name, detail) {
    this.dispatchEvent(
      new CustomEvent(name, { bubbles: true, composed: true, detail })
    );
  }

  /** Returns focus to a card's Add button ("people" or "gifts") after its dialog closes. */
  async focusAddButton(card) {
    await this.updateComplete;
    const host = this.renderRoot.querySelector(`[data-testid="dashboard-${card}-card"]`);
    await host?.updateComplete;
    const button = host?.shadowRoot.querySelector("cds-button");
    await button?.updateComplete;
    button?.focus();
  }

  // People and Gifts to Buy both come from user.people
  _derive() {
    const people = this.user?.people ?? [];
    const gifts = people.flatMap((p) => p.gifts ?? []);

    // Add-gift modal saves "need to buy" as stage "updated", so filter on not-purchased.
    const toBuy = gifts.filter((g) => g.status?.stage !== "purchased");

    return { people, toBuy };
  }

  render() {
    const { people, toBuy } = this._derive();

    return html`
      <header class="page-header"><h1 data-testid="dashboard-heading">Welcome!</h1></header>

      <div role="status" aria-live="polite" data-testid="dashboard-loading">
        ${this.loading
          ? html`<cds-inline-loading
              status="active"
              assistive-text="Loading people and gifts"
            >
              Loading…
            </cds-inline-loading>`
          : nothing}
      </div>

      ${this.error
        ? html`<cds-inline-notification
            data-testid="dashboard-error-banner"
            kind="error"
            title="Could not load data"
            subtitle=${this.error}
            hide-close-button
          ></cds-inline-notification>`
        : nothing}

      <div class="live-region" aria-live="polite" data-testid="dashboard-live-region">
        ${this.toggleError
          ? html`<cds-inline-notification
              open
              role="group"
              data-testid="dashboard-toggle-error-banner" aria-label="Close notification"
              kind="error"
              title="Could not update gift"
              subtitle=${this.toggleError}
              @cds-notification-closed=${() => { this.toggleError = ""; }}
            ></cds-inline-notification>`
          : nothing}
        ${this.success
          ? html`<cds-inline-notification
              open
              role="group"
              data-testid="dashboard-success-banner" aria-label="Close notification"
              kind="success"
              title="Success"
              subtitle=${this.success}
              @cds-notification-closed=${() => { this.success = ""; this.focusAddButton(this.successCard); }}
            ></cds-inline-notification>`
          : nothing}
      </div>

      ${this.wishlistError
        ? html`<cds-inline-notification
            data-testid="dashboard-wishlist-error-banner"
            kind="error"
            title="Could not load your wishlist"
            subtitle=${this.wishlistError}
            hide-close-button
          ></cds-inline-notification>`
        : nothing}

      ${this.user && !this.loading && !this.error && people.length === 0
        ? html`<cds-inline-notification
            data-testid="dashboard-empty-banner"
            kind="info"
            title="No people found"
            subtitle="Add a person to start tracking gifts."
            hide-close-button
          ></cds-inline-notification>`
        : nothing}

      <div class="grid" data-testid="dashboard-grid">
        <dashboard-card
          data-testid="dashboard-people-card"
          test-id="dashboard-people"
          heading="People"
          view-all-href=${routes.people.path}
          view-all-label="People"
          description="View and manage your people"
          add-label="Add Person"
          .total=${people.length}
          @add-click=${() => this._emit("add-person")}
          ?disabled=${this.loading}
        >
          <svg slot="icon" width="32" height="32" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none">
            <rect width="32" height="32" fill="white" fill-opacity="0.01"/>
            <path d="M24.3606 31H23.6406V23.5C23.6406 19.948 21.2266 16.896 17.7686 16.076C17.6186 16.04 17.5076 15.913 17.4936 15.76C17.4786 15.606 17.5646 15.46 17.7056 15.397C19.2226 14.722 20.2016 13.216 20.2016 11.561C20.2016 9.24499 18.3176 7.35999 16.0016 7.35999C13.6856 7.35999 11.8006 9.24399 11.8006 11.561C11.8006 13.216 12.7806 14.723 14.2966 15.397C14.4376 15.46 14.5236 15.606 14.5086 15.76C14.4946 15.913 14.3836 16.041 14.2336 16.076C10.7756 16.896 8.36163 19.948 8.36163 23.5V31H7.64062V23.5C7.64062 19.908 9.89762 16.782 13.2256 15.621C11.8996 14.714 11.0796 13.2 11.0796 11.56C11.0796 9.59599 12.2366 7.89599 13.9056 7.10799C14.1016 6.61699 14.2006 6.09699 14.2006 5.56099C14.2006 3.24499 12.3166 1.35999 10.0006 1.35999C7.68462 1.35999 5.79962 3.24399 5.79962 5.56099C5.79962 7.21699 6.77962 8.72299 8.29563 9.39699C8.43763 9.45999 8.52163 9.60599 8.50763 9.75999C8.49363 9.91299 8.38263 10.041 8.23263 10.076C4.77463 10.896 2.36062 13.948 2.36062 17.5V25H1.64062V17.5C1.64062 13.908 3.89762 10.782 7.22563 9.62099C5.89962 8.71399 5.08063 7.19999 5.08063 5.56099C5.08063 2.84799 7.28762 0.640991 10.0006 0.640991C12.7136 0.640991 14.9206 2.84799 14.9206 5.56099C14.9206 5.98299 14.8686 6.39699 14.7636 6.79799C15.5546 6.59299 16.4466 6.59299 17.2366 6.79799C17.1326 6.39699 17.0796 5.98299 17.0796 5.56099C17.0796 2.84799 19.2876 0.640991 22.0006 0.640991C24.7136 0.640991 26.9216 2.84799 26.9216 5.56099C26.9216 7.20099 26.1016 8.71499 24.7756 9.62199C28.1046 10.783 30.3616 13.909 30.3616 17.501V25H29.6406V17.5C29.6406 13.948 27.2266 10.896 23.7686 10.076C23.6186 10.04 23.5076 9.91299 23.4936 9.75999C23.4786 9.60599 23.5646 9.45999 23.7056 9.39699C25.2216 8.72199 26.2006 7.21599 26.2006 5.56099C26.2006 3.24499 24.3166 1.35999 22.0006 1.35999C19.6846 1.35999 17.8006 3.24399 17.8006 5.56099C17.8006 6.09699 17.8996 6.61699 18.0956 7.10899C19.7646 7.89799 20.9216 9.59699 20.9216 11.561C20.9216 13.201 20.1016 14.715 18.7756 15.622C22.1046 16.783 24.3616 19.909 24.3616 23.501L24.3606 31Z" fill="white"/>
            </svg>
          </svg>
          ${people.slice(0, MAX_ROWS).map(
            (p, i) => html`
              <dashboard-row
                data-testid="dashboard-people-row-${i}"
                test-id="dashboard-people-row-${i}"
                heading=${p.fullName ?? "Unnamed person"}
                subtitle=${p.relationship ?? ""}
                @item-select=${() => this._emit("person-select", { person: p })}
              ></dashboard-row>
            `
          )}
        </dashboard-card>

        <dashboard-card
          data-testid="dashboard-gifts-card"
          test-id="dashboard-gifts"
          heading="Gifts to Buy"
          view-all-href=${routes.gifts.path}
          view-all-label="All Gifts"
          description="See what still needs to be purchased"
          add-label="Add Gift"
          .total=${toBuy.length}
          @add-click=${() => this._emit("add-gift")}
          ?disabled=${this.loading}
        >
          ${iconLoader(ShoppingCartPictogram, { slot: "icon", width: 32, height: 32, "aria-hidden": "true" , fill: "white"})}
          ${toBuy.slice(0, MAX_ROWS).map(
            (g, i) => html`
              <dashboard-row
                data-testid="dashboard-gifts-row-${i}"
                test-id="dashboard-gifts-row-${i}"
                variant="checkbox"
                .checked=${this.pendingGiftIds.includes(g.id)}
                ?disabled=${this.pendingGiftIds.includes(g.id)}
                heading=${g.name}
                subtitle=${formatDate(g.occasion?.date)}
                @item-toggle=${(e) =>
                  this._emit("gift-toggle", { gift: g, checked: e.detail.checked })}
              ></dashboard-row>
            `
          )}
        </dashboard-card>

        <dashboard-card
          data-testid="dashboard-wishlist-card"
          test-id="dashboard-wishlist"
          heading="My Wishlist"
          view-all-href=${routes.wishlist.path}
          view-all-label="My Wishlist"
          description="What items do I want?"
          add-label="Add Item"
          .total=${this.wishlistError ? "—" : this.wishlist.length}
          @add-click=${() => this._emit("add-item")}
          ?disabled=${this.loading}
        >
          ${iconLoader(GiftPictogram, { slot: "icon", width: 32, height: 32, "aria-hidden": "true", fill: "white" })}
          ${this.wishlist.slice(0, MAX_ROWS).map(
            (item, i) => html`
              <dashboard-row
                data-testid="dashboard-wishlist-row-${i}"
                test-id="dashboard-wishlist-row-${i}"
                heading=${item.giftName}
                subtitle=${item.status ?? ""}
                @item-select=${() => this._emit("wishlist-select")}
              ></dashboard-row>
            `
          )}
        </dashboard-card>
      </div>
    `;
  }
}

customElements.define("gift-dashboard", GiftDashboard);
