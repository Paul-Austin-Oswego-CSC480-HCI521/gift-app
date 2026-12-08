import { routes } from "../../config/routes.js";
import { LitElement, html, css } from "lit";
import "@carbon/web-components/es/components/tile/index.js";
import "@carbon/web-components/es/components/link/index.js";
import "@carbon/web-components/es/components/notification/index.js";
import { colorStyles, preferenceText, renderColors, sizesText } from "../shared/preference-display.js";
import { notificationTheme } from "../../styles/notification-theme.js";

// Summary of the signed-in user's saved preferences. `preferences` is the API record (null when
// none are saved yet); editing happens on the preferences page the arrows link to.
export class GiftPreferencesHeader extends LitElement {
  static properties = {
    preferences: { attribute: false },
    loading: { type: Boolean },
    error: { type: String },
  };

  static styles = [notificationTheme, colorStyles, css`
    :host { display: block; min-width: 0; }
    .panel { background: var(--cds-layer-01); border-radius: var(--radius-large); }
    h2 { margin: 0; font-family: var(--font-family-heading); font-size: var(--cds-heading-compact-01-font-size, 1rem); font-weight: var(--cds-heading-compact-01-font-weight, 600); }
    p { margin: var(--cds-spacing-03, .5rem) 0 var(--cds-spacing-05, 1rem); }
    .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 10rem), 1fr)); gap: var(--cds-spacing-05, 1rem); }
    .card { position: relative; padding-inline-end: var(--cds-spacing-07, 2rem); background: var(--card-background); border-radius: var(--radius-small); }
    h3 { margin: 0 0 var(--cds-spacing-03, .5rem); font-family: var(--font-family-heading); font-size: var(--cds-label-01-font-size, .75rem); font-weight: var(--cds-heading-compact-01-font-weight, 600); }
    cds-link { position: absolute; inset-inline-end: var(--cds-spacing-04, .75rem); inset-block-end: var(--cds-spacing-05, 1rem); }
    .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
    .card { overflow-wrap: anywhere; }
    /* Free text can be long and this header is sticky; the arrow link shows the full value. */
    .card p { margin: 0; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; }
  `];

  constructor() {
    super();
    this.preferences = null;
    this.loading = false;
    this.error = "";
  }

  _slug(label) { return label.toLowerCase().replaceAll(" ", "-"); }
  _preferenceLink(label) {
    return html`<cds-link data-testid="preferences-${this._slug(label)}-link" href=${routes.preferences.path}><span class="sr-only">${label} preferences</span><span aria-hidden="true">→</span></cds-link>`;
  }
  _card(label, content) {
    return html`<cds-tile class="card" data-testid="preferences-${this._slug(label)}-card"><h3>${label}</h3>
      ${this.loading ? html`<p>Loading…</p>` : content()}
      ${this._preferenceLink(label)}
    </cds-tile>`;
  }

  render() {
    const record = this.preferences;
    return html`<section aria-labelledby="preferences-title" data-testid="preferences-header"><cds-tile class="panel">
      <h2 id="preferences-title">Preferences</h2>
      <p>Things you like, your go-to sizes, favorite colors, and more</p>
      ${this.error
        ? html`<cds-inline-notification data-testid="preferences-error-banner" kind="error" hide-close-button
            title="Could not load preferences" subtitle=${this.error}></cds-inline-notification>`
        : html`<div class="cards">
            ${this._card("Favorite Colors", () => renderColors(record))}
            ${this._card("Sizes", () => html`<p>${sizesText(record)}</p>`)}
            ${this._card("Interests", () => html`<p>${preferenceText(record, "interests")}</p>`)}
            ${this._card("Dislikes", () => html`<p>${preferenceText(record, "dislikes")}</p>`)}
          </div>`}
    </cds-tile></section>`;
  }
}
customElements.define("gift-preferences-header", GiftPreferencesHeader);
