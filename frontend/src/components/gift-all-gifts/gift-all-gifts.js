import { LitElement, css, html, nothing } from "lit";
import "@carbon/web-components/es/components/icon-button/index.js";
import "@carbon/web-components/es/components/inline-loading/index.js";
import "@carbon/web-components/es/components/notification/index.js";
import "@carbon/web-components/es/components/pagination/index.js";
import "@carbon/web-components/es/components/search/index.js";
import { iconLoader } from "@carbon/web-components/es/globals/internal/icon-loader.js";
import "@carbon/web-components/es/components/popover/index.js";
import "@carbon/web-components/es/components/radio-button/index.js";
import Filter16 from "@carbon/icons/es/filter/16.js";
import "../gift-dates-table/gift-dates-table.js";
import "../gift-tile/gift-tile.js";
import { notificationTheme } from "../../styles/notification-theme.js";
import { pageContentStyles } from "../../styles/page-content.js";
import { summarize } from "./all-gifts-model.js";

const PAGE_SIZES = [5, 10, 20];
const STATUS_FILTERS = {
  all: () => true,
  unpurchased: (date) => date.status !== "purchased",
  purchased: (date) => date.status === "purchased",
};

// Figma "Upcoming Dates" frame (5:25841): title, three metric tiles, a search + filter toolbar, then
// the gifts list with pagination. It renders what it is given (`dates`, `loading`, `error`, `success`) so
// stories and tests need no network; the page script builds `dates` from the API. Row `date-edit`
// events from the table bubble up unchanged.
export class GiftAllGifts extends LitElement {
  static properties = {
    dates: { type: Array },
    loading: { type: Boolean, reflect: true },
    error: { type: String },
    success: { type: String },
    _query: { state: true },
    _status: { state: true },
    _filterOpen: { state: true },
    _page: { state: true },
    _pageSize: { state: true },
  };

  static styles = [
    notificationTheme,
    pageContentStyles,
    css`
      .metrics {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 1.25rem; /* Figma: 20 between cards */
      }

      /* The tile caps itself at its Figma width; here the cards fill their grid column. */
      gift-tile {
        max-inline-size: none;
      }

      /* Tile text. The slotted elements belong to this shadow root, so these rules reach them. */
      .metric-title,
      .metric-value {
        margin: 0;
        font-weight: 400;
      }

      .metric-title {
        font-family: var(--font-family-heading);
        font-size: 1.625rem; /* Figma: Outfit 26 */
        line-height: normal;
        color: var(--card-heading);
      }

      .metric-value {
        font-family: var(--font-family-heading);
        font-size: 2rem; /* Figma: Outfit 32 */
        line-height: normal;
      }

      .toolbar {
        display: flex;
        align-items: center;
        gap: var(--cds-spacing-07, 2rem);
      }

      cds-search {
        flex: 1;
        min-inline-size: 0;
      }

      .filter {
        padding: var(--cds-spacing-05, 1rem);
        text-align: start;
        white-space: nowrap;
      }

      .list {
        display: flex;
        flex-direction: column;
      }

      @media (max-width: 66rem) {
        .metrics {
          grid-template-columns: 1fr;
        }
      }
    `,
  ];

  constructor() {
    super();
    this.dates = [];
    this.loading = false;
    this.error = "";
    this.success = "";
    this._lastEdit = "";
    this._query = "";
    this._status = "all";
    this._filterOpen = false;
    this._page = 1;
    this._pageSize = PAGE_SIZES[0];
  }

  willUpdate(changed) {
    // An edit can take a row out of the current filter; do not stay on a page that no longer exists.
    if (changed.has("dates")) {
      const pages = Math.max(1, Math.ceil(this._visibleDates().length / this._pageSize));
      this._page = Math.min(this._page, pages);
    }
  }

  /** Focuses a row's edit button, or the search box when that row is no longer listed. */
  async focusEdit(rowId) {
    this._lastEdit = rowId;
    await this.updateComplete;
    const table = this.renderRoot.querySelector("gift-dates-table");
    await table?.updateComplete;
    const button = [...(table?.shadowRoot.querySelectorAll("cds-icon-button") ?? [])].find(
      (item) => item.getAttribute("data-testid") === `dates-row-${rowId}-edit-button`
    );
    const target = button ?? this.renderRoot.querySelector("cds-search");
    await target?.updateComplete;
    target?.focus();
  }

  // The close button had focus and goes away with the message, so put focus back on the edited row.
  _dismissSuccess() {
    this.success = "";
    this.focusEdit(this._lastEdit);
  }

  _visibleDates() {
    const query = this._query.trim().toLowerCase();
    return this.dates.filter((date) => {
      if (!STATUS_FILTERS[this._status](date)) return false;
      if (!query) return true;
      return [date.giftName, date.person, date.occasion?.name, date.occasion?.dateLabel].some((field) =>
        field?.toLowerCase().includes(query)
      );
    });
  }

  _onSearch(event) {
    this._query = event.detail.value ?? "";
    this._page = 1;
  }

  updated(changed) {
    if (changed.has("_filterOpen")) this._syncFilterExpanded();
  }

  // cds-icon-button does not pass aria-expanded to its inner <button>, which is what screen readers
  // announce, so set it there once Carbon has rendered it.
  async _syncFilterExpanded() {
    const host = this.renderRoot.querySelector("cds-popover cds-icon-button");
    await host?.updateComplete;
    host?.shadowRoot?.querySelector("button")?.setAttribute("aria-expanded", String(this._filterOpen));
  }

  _closeFilter() {
    this._filterOpen = false;
    this.renderRoot.querySelector("cds-popover cds-icon-button")?.focus();
  }

  _onStatusChange(event) {
    this._status = event.detail.value;
    this._page = 1; // avoid landing on a page that no longer exists
  }

  // Arrow keys change the selection too, so only a pointer click (or Enter) closes the filter.
  // Keyboard-generated clicks have detail 0.
  _onStatusClick(event) {
    if (event.detail > 0) this._closeFilter();
  }

  _onFilterKeydown(event) {
    const fromOptions = event.composedPath().some((node) => node.localName === "cds-radio-button-group");
    if (this._filterOpen && (event.key === "Escape" || (event.key === "Enter" && fromOptions))) {
      event.preventDefault();
      this._closeFilter();
    }
  }

  _onPagination(event) {
    this._page = event.detail.page;
    this._pageSize = event.detail.pageSize;
  }

  _metric(testId, title, value) {
    return html`
      <gift-tile type="metric" data-testid="all-gifts-${testId}-metric">
        <h2 slot="title" class="metric-title">${title}</h2>
        <span slot="metric" class="metric-value">${value}</span>
      </gift-tile>
    `;
  }

  _renderList(visible) {
    if (this.loading || this.error) return nothing;
    if (visible.length === 0) {
      const filtered = this._query || this._status !== "all";
      return html`<cds-inline-notification
        data-testid="all-gifts-empty-banner"
        kind="info"
        title=${filtered ? "No matching gifts" : "No gifts"}
        subtitle=${filtered
          ? "Try a different search or clear the filter."
          : "Add a gift to see it here."}
        hide-close-button
      ></cds-inline-notification>`;
    }

    const start = (this._page - 1) * this._pageSize;
    return html`
      <div class="list">
        <gift-dates-table data-testid="all-gifts-table" .dates=${visible.slice(start, start + this._pageSize)}></gift-dates-table>
        <cds-pagination
          data-testid="all-gifts-pagination"
          items-per-page-text="Items per page:"
          .page=${this._page}
          .pageSize=${this._pageSize}
          .totalItems=${visible.length}
          @cds-pagination-changed-current=${this._onPagination}
          @cds-page-sizes-select-changed=${this._onPagination}
        >
          ${PAGE_SIZES.map((size) => html`<cds-select-item value=${size}>${size}</cds-select-item>`)}
        </cds-pagination>
      </div>
    `;
  }

  render() {
    const summary = summarize(this.dates);
    const visible = this._visibleDates();

    return html`
      <header class="page-header">
        <h1 data-testid="all-gifts-heading">All Gifts</h1>
        <!-- Always present, so screen readers announce what is added (WCAG 4.1.3). In the sticky
             header, so it is also in view when the edited row is far down the list. -->
        <div class="live-region" aria-live="polite" data-testid="all-gifts-live-region">
          ${this.success
            ? html`<cds-inline-notification
                open
                role="group"
                data-testid="all-gifts-success-banner"
                aria-label="Close notification"
                kind="success"
                title="Success"
                subtitle=${this.success}
                @cds-notification-closed=${this._dismissSuccess}
              ></cds-inline-notification>`
            : nothing}
        </div>
      </header>

      <div role="status" aria-live="polite" data-testid="all-gifts-loading">
        ${this.loading
          ? html`<cds-inline-loading status="active" assistive-text="Loading all gifts">
              Loading…
            </cds-inline-loading>`
          : nothing}
      </div>

      ${this.error
        ? html`<cds-inline-notification
            data-testid="all-gifts-error-banner"
            kind="error"
            title="Could not load all gifts"
            subtitle=${this.error}
            hide-close-button
          ></cds-inline-notification>`
        : nothing}

      <div class="metrics">
        ${this._metric("soon", "Gifts in next 30 days", summary.soon)}
        ${this._metric("to-buy", "Gifts still to buy", summary.toBuy)}
        ${this._metric("unplanned", "Gifts with no date", summary.undated)}
      </div>

      <div class="toolbar">
        <cds-search
          data-testid="all-gifts-search-input"
          autocomplete="off"
          close-button-label-text="Clear search input"
          label-text="Search gifts, dates or people"
          placeholder="Search gifts, dates or people"
          size="lg"
          @cds-search-input=${this._onSearch}
        ></cds-search>
        <cds-popover
          ?open=${this._filterOpen}
          align="bottom-right"
          @keydown=${this._onFilterKeydown}
          @cds-popover-closed=${() => { this._filterOpen = false; }}
        >
          <cds-icon-button
            data-testid="all-gifts-filter-button"
            kind=${this._status === "all" ? "ghost" : "primary"}
            size="lg"
            @click=${() => { this._filterOpen = !this._filterOpen; }}
          >
            ${iconLoader(Filter16, { slot: "icon" })}
            <span slot="tooltip-content">Filter by status</span>
          </cds-icon-button>
          <cds-popover-content>
            <div class="filter">
              <cds-radio-button-group
                data-testid="all-gifts-status-group"
                legend-text="Show"
                name="status"
                orientation="vertical"
                .value=${this._status}
                @cds-radio-button-group-changed=${this._onStatusChange}
                @click=${this._onStatusClick}
              >
                <cds-radio-button label-text="All gifts" value="all"></cds-radio-button>
                <cds-radio-button label-text="Purchased" value="purchased"></cds-radio-button>
                <cds-radio-button label-text="Not purchased" value="unpurchased"></cds-radio-button>
              </cds-radio-button-group>
            </div>
          </cds-popover-content>
        </cds-popover>
      </div>

      ${this._renderList(visible)}
    `;
  }
}

customElements.define("gift-all-gifts", GiftAllGifts);
