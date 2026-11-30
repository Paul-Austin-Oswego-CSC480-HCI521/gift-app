import { LitElement, html } from "lit";
import "@carbon/web-components/es/components/content-switcher/index.js";
import { iconLoader } from "@carbon/web-components/es/globals/internal/icon-loader.js";
import Sun16 from "@carbon/icons/es/light/16.js";
import Moon16 from "@carbon/icons/es/moon/16.js";
import Automatic16 from "@carbon/icons/es/automatic/16.js";
import { THEME_CHANGE_EVENT, getPreference, setPreference } from "../../../theme/theme.js";

// [value, icon, tooltip text, tooltip alignment]. The tooltip text is also the accessible name of the
// icon-only tab. The last item's tooltip is long and the switcher sits against the side nav's right
// edge, so it is aligned to the trigger's right edge and grows leftwards instead of being clipped.
const options = [
  ["light", Sun16, "Light", "top"],
  ["dark", Moon16, "Dark", "top"],
  ["system", Automatic16, "Auto: use your system settings", "top-right"],
];

// Sun / moon / auto control, composed from Carbon's cds-content-switcher so it keeps Carbon's
// tab roles, arrow-key handling and focus styles. Each item is icon-only (Carbon's `icon` attribute)
// and shows a Carbon tooltip on hover and keyboard focus. "Auto" follows the OS setting and is the default.
//
// The theme itself lives in src/theme/theme.js; this element only reads and sets the preference. It
// listens for THEME_CHANGE_EVENT so it stays correct if the theme changes elsewhere.
//
// It renders into the light DOM (no shadow root), like gift-side-nav, so page-level styles reach it.
export class ThemeSwitcher extends LitElement {
  static properties = {
    preference: { state: true },
  };

  constructor() {
    super();
    this.preference = getPreference();
    this._sync = () => {
      this.preference = getPreference();
    };
  }

  createRenderRoot() {
    return this;
  }

  connectedCallback() {
    super.connectedCallback();
    this._sync();
    window.addEventListener(THEME_CHANGE_EVENT, this._sync);
  }

  disconnectedCallback() {
    window.removeEventListener(THEME_CHANGE_EVENT, this._sync);
    super.disconnectedCallback();
  }

  _select(event) {
    setPreference(event.detail.item.value);
  }

  render() {
    return html`
      <cds-content-switcher data-testid="theme-switcher" size="sm"
        selected-index=${options.findIndex(([value]) => value === this.preference)}
        aria-label="Color theme" @cds-content-switcher-selected=${(event) => this._select(event)}>
        ${options.map(
          ([value, icon, label, align]) => html`
            <cds-content-switcher-item data-testid="theme-switcher-${value}-item" value=${value} align=${align} icon>
              ${iconLoader(icon, { "aria-hidden": "true" })}
              <span class="visually-hidden">${label}</span>
              <span slot="tooltip-content">${label}</span>
            </cds-content-switcher-item>
          `
        )}
      </cds-content-switcher>
    `;
  }
}
customElements.define("gift-theme-switcher", ThemeSwitcher);
