import { css } from "lit";

// Shared base for a `gift-*` component that is a page's content (gift-dashboard, gift-people,
// gift-upcoming-dates): a full-width column with the Figma 32px gap, and the page title. Page padding
// comes from .page-main, so the host adds none. The page title is also the `.page-title` rule in
// brand-theme.css, but a descendant selector there cannot cross a shadow boundary, so each page
// component adds this to its `static styles` (same reason as notification-theme.js).
export const pageContentStyles = css`
  :host {
    display: flex;
    inline-size: 100%;
    flex-direction: column;
    gap: var(--cds-spacing-07, 2rem);
    color: var(--cds-text-primary);
  }

  /* Page title and its controls stay in view under the fixed cds-header (3rem) while the page
     scrolls. The negative margin and matching padding pull the opaque background up over
     .page-main's 2rem padding, so the box starts exactly where .page-main's content area
     would, 3rem down. top: 3rem equals that resting position, so the header never shifts when
     it sticks: the title keeps its 2rem of room below the cds-header. */
  .page-header {
    position: sticky;
    top: 3rem;
    z-index: 100; /* above Carbon controls scrolling underneath (the search icon uses a small z-index), below cds-header and cds-side-nav (8000) */
    display: flex;
    flex-direction: column;
    gap: var(--cds-spacing-07, 2rem);
    margin-block: -2rem -0.5rem; /* the host's own gap supplies the space below at rest */
    padding-block: 2rem 0.5rem;
    /* Full-bleed: extend over .page-main's 2rem side padding so scrolling content never shows
       beside the header. The extra width stays inside .page-main, so no horizontal scroll. */
    margin-inline: -2rem;
    padding-inline: 2rem;
    box-sizing: border-box;
    background: var(--page-background, var(--cds-background));
  }

  h1 {
    margin: 0;
    font-family: var(--font-family-heading);
    font-size: var(--page-title-font-size);
    line-height: var(--page-title-line-height);
    font-weight: var(--page-title-font-weight);
    letter-spacing: 0;
  }
`;
