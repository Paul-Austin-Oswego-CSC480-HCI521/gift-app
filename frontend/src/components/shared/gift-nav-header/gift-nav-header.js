import { LitElement, html, css, nothing } from "lit";
import "@carbon/web-components/es/components/ui-shell/index.js";
import "@carbon/web-components/es/components/button/index.js";
import "@carbon/web-components/es/components/notification/index.js";
import { apiFetch } from "../../../api/client.js";
import { getUserId, clearAccessToken } from "../../../auth/token-store.js";
import { notificationTheme } from "../../../styles/notification-theme.js";

// Shared cds-header shell. Navigation markup is supplied by the page through the default
// slot, keeping page composition in HTML instead of a JavaScript data structure.
export class NavHeader extends LitElement {
  // Maps the product-name attribute in HTML to this.productName.
  static properties = {
    productName: { type: String, attribute: "product-name" },
    signingOut: { state: true },
    logoutError: { state: true },
  };

  static styles = [notificationTheme, css`
      .actions {
        display: flex;
        align-items: center;
        margin-inline-start: auto;
        padding-inline-end: var(--cds-spacing-05, 1rem);
      }
    `];

  constructor() {
    super();
    this.productName = "Gift App";
  }

  async _logout() {
    if (this.signingOut) return;
    this.signingOut = true;
    this.logoutError = false;

    try {
      await apiFetch("/auth/logout", { method: "POST" });
      clearAccessToken();
      window.location.replace("/");
    } catch {
      this.logoutError = true;
    } finally {
      this.signingOut = false;
    }
  }

  render() {
    // We use a variable for this because the header is used in login and registration page, but we
    // dont need the logout button there
    const signedIn = Boolean(getUserId());

    return html`
          <cds-header data-testid="nav-header" aria-label="${this.productName} header">
            <cds-header-name prefix=""
              >${this.productName}</cds-header-name>
            <!-- Slot for slotted navigation content; pages can supply custom nav or leave empty -->
            <slot></slot>
            ${signedIn ? html`
                  <div class="actions">
                    <cds-button
                      data-testid="nav-header-logout-button"
                      type="button"
                      kind="primary"
                      size="sm"
                      ?disabled=${this.signingOut}
                      @click=${this._logout}
                      >Log out</cds-button>
                  </div>`
              : nothing}
          </cds-header>
          ${this.logoutError ? html`
            <cds-inline-notification
              open
              kind="error"
              title="Could not sign out"
              subtitle="Please try again."
              hide-close-button
            ></cds-inline-notification>
          ` : nothing}
        `;
      }
    }

// This connects the HTML tag to the class above. Import this file before using the tag.
customElements.define("gift-nav-header", NavHeader);
