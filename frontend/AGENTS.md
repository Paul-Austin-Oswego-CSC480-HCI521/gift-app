# Frontend agent instructions (Codex, Claude, Copilot and other AI coding tools)

The frontend is a Vite app built on **IBM Carbon Design System web components**
(`@carbon/web-components`, built on Lit), plain JavaScript, with a project brand theme layered on
top. Our own `gift-*` components are almost always **compositions of Carbon  components**, not
replacements for them. Read this before creating or editing any component.

Why: Carbon provides the accessibility behavior (ARIA roles, keyboard handling, focus management,
contrast) that this course requires. A hand-built element throws that away. `<gift-side-nav>` was
originally built from raw `<nav>`/`<a>` and was rebuilt on `cds-side-nav` for exactly this reason.

## Adding a page

One HTML file in `pages/` and one script in `src/pages/`. The HTML includes the shared head and shell with
`<!-- @include head -->` and `<!-- @include app-shell active=<key> -->`, and the script starts with
`import "../app/boot-authed.js";` for logged-in pages. Do not copy a `<head>`, stylesheet links, theme
imports or `require-auth` into a page: they come from the partials and `src/app/`. Add the route to
`src/config/routes.js` if it appears in the side nav. Full recipe: `docs/frontend-structure.md`.

### How a page's content is composed

Copy `gift-dashboard`, `gift-people` and `gift-all-gifts`. They all follow one recipe, so a new
page should need **no page CSS file and no `<style>`**:

1. **The HTML is thin**: `<main class="page-main" aria-label="..."><gift-<page>></gift-<page>></main>`
   plus the page script. No layout markup, no `<link>` to a stylesheet. `.page-main` (from
   `page-templates.css`) supplies the padding and side-nav offset.
2. **One `gift-<page>` component owns the page content** (title, sections, toolbar, list, states) in
   `src/components/gift-<page>/`. Its `static styles` is
   `[notificationTheme, pageContentStyles, css\`...\`]`. Import both from `src/styles/`:
   - `pageContentStyles` (`page-content.js`): the full-width column with the Figma 32px gap and the
     page `h1` (title tokens). Render the title as a plain `<h1>`. Do not restyle it.
   - `notificationTheme` (`notification-theme.js`): needed whenever the component renders a
     `cds-*-notification`.
   The component's own `css` should be small: a grid for the section and a few Figma-specific sizes
   (comment each one with its Figma value). If a rule would help a second page, put it in a shared
   module in `src/styles/` instead, as above.
   Wrap the `<h1>` and the controls that should stay in view (search, Add button, breadcrumb, Save) in
   `<header class="page-header">`. `pageContentStyles` makes it sticky under the fixed `cds-header` and
   full width, so the title and controls do not scroll away. Do not restyle it per page; see
   `docs/frontend-structure.md#sticky-page-header`.
3. **The component only renders what it is given** (`loading`, `error`, and data as properties) and
   emits domain events. It does no `fetch`. This keeps stories and unit tests offline.
4. **The page script does the I/O**: `import "../app/boot-authed.js"`, fetch with `apiFetch`, assign
   properties, handle `401` with `clearAccessToken()` and a redirect to `/`, and set `error` for
   anything else. Copy `src/pages/people.js`.
5. **Standard states, always**: `cds-inline-loading` inside a `role="status"` region while loading,
   `cds-inline-notification kind="error"` for a failed load, `kind="info"` for empty or no search
   results. Do not invent your own.
6. **Reuse the building blocks**: summary cards are `gift-tile` (`type="metric"` / `section` /
   `person`) with `cds-link` for any action; lists and tables use `cds-table` / `cds-data-table`
   (see `gift-dates-table`); search is `cds-search`; paging is `cds-pagination` (its
   `cds-pagination-changed-current` and `cds-page-sizes-select-changed` events carry
   `{ page, pageSize }`). Navigation targets come from `src/config/routes.js`.
7. **Pure data shaping lives in a `<page>-model.js` next to the component** (API response to display
   rows, counts for metric tiles) with a Vitest test. Mock rows for stories and tests live in
   `src/mocks/` and use the same shape as the model's output.
8. **Add the page to `stories/PageLayouts/PageLayouts.stories.js`** (header, `gift-side-nav active=...`,
   `.page-main` with the component), a `Custom Components/<Name>` story with `play` stories for search
   or filter behavior, and a unit test.

### Pictograms and icons

Pictograms come from the **`@carbon/pictograms`** package (a devDependency). Never export a pictogram
from Figma as an SVG, paste SVG paths, or link a Figma asset URL.

- Find the pictogram by its Figma layer name (`birthday--cake`, `wedding--cake`, `bat--01`, `pencil`);
  the package folder has the same name. List them with `ls node_modules/@carbon/pictograms/es`.
- Import **one pictogram per path**, then render it with `iconLoader` like a Carbon icon:

  ```js
  import { iconLoader } from "@carbon/web-components/es/globals/internal/icon-loader.js";
  import BirthdayCakePictogram from "@carbon/pictograms/es/birthday--cake/index.js";

  iconLoader(BirthdayCakePictogram, { width: 32, height: 32, "aria-hidden": "true" });
  ```

  Never import the package root, `lib/`, or `svg/`. Pictograms are 64px by default, so pass the Figma
  size as `width` and `height`. They use `currentColor`, so set the color with a token (for example
  `color: var(--cds-icon-interactive)`), not a hex.
- Small UI glyphs (add, arrow, checkmark, filter) are icons: `@carbon/icons/es/<name>/<size>.js`.
- **Accessible names:** a pictogram has none of its own. If the meaning is already in nearby text, mark
  it decorative (`"aria-hidden": "true"`). If it stands alone, put the name on its container (a button's
  `tooltip-content` slot or `aria-label`), not on the SVG.

`npm run lint:carbon` runs `scripts/check-pictograms.mjs`. It fails on a pictogram import that is not
`@carbon/pictograms/es/<name>` (or `.../<name>/index.js`) or names a pictogram that does not exist, on a pictogram
rendered with neither `"aria-hidden": "true"` nor an `aria-label`, on any imported
`.svg` file, and on `<img>` pointing at an `.svg`. It only lists inline `<svg>` markup as a warning.

## The rule: Carbon first

Before writing any new element, work through these in order and stop at the first that works:

1. **Use a Carbon component as-is**, in the page HTML or in a story.
2. **Configure it**: attributes, slots, `::part()` selectors, and tokens in `src/styles/brand-theme.css`.
3. **Compose several Carbon components** into a `gift-*` component (see Composition below).
4. **Only then** write a custom element, and only for something Carbon genuinely lacks. The file
   must start with `// carbon-exempt: <specific reason Carbon has nothing suitable>`.

"Carbon doesn't look like the design" is not a reason to skip Carbon. Change the look through the
theme (step 2). A mockup that looks custom is usually a Carbon component plus tokens.

Never hand-roll these. Use the Carbon equivalent:

| Need | Use |
| --- | --- |
| button | `cds-button` |
| text / password / number / search input | `cds-text-input`, `cds-password-input`, `cds-number-input`, `cds-search` |
| checkbox, radio, toggle | `cds-checkbox`, `cds-radio-button`, `cds-toggle` |
| select / dropdown / combo box | `cds-select`, `cds-dropdown`, `cds-combo-box` |
| link | `cds-link` |
| header and top navigation | `cds-header`, `cds-header-nav`, `cds-header-nav-item` |
| side navigation | `cds-side-nav`, `cds-side-nav-items`, `cds-side-nav-link`, `cds-side-nav-divider` |
| modal / dialog | `gift-modal`, our shell around `cds-modal` ([how](docs/carbon-conventions.md#modals)) |
| card / surface | `cds-tile` |
| tag / badge | `cds-tag` |
| table | `cds-table`, `cds-data-table` |
| tabs, accordion, breadcrumb | `cds-tabs`, `cds-accordion`, `cds-breadcrumb` |
| inline errors / banners | `cds-inline-notification`, `cds-callout-notification` |
| loading | `cds-inline-loading`, `cds-loading` |

The full list is the folders in `node_modules/@carbon/web-components/es/components/`. Check there
(and the component's `.d.ts`) before concluding Carbon has nothing. Carbon's own usage docs:
<https://web-components.carbondesignsystem.com/> (use the Web Components tab, not React).

## Composition: how a `gift-*` component is built

A `gift-*` component is a Lit element whose template is mostly `cds-*` elements. See
`src/components/gift-login-form/` and `src/components/gift-create-account-form/`: they compose
`cds-text-input`, `cds-password-input`, `cds-checkbox`, `cds-button` and
`cds-inline-notification`, and add only what Carbon does not: validation rules, state, and a
domain event (`login-submit`).

- **Dialogs:** build every one on `gift-modal` (pass `heading`, `.fields`, `.saving`; listen for
  `item-submit` and `modal-closed`). Never put a `cds-modal` in a feature component. Fields render in
  the shell's shadow root, so read [docs/carbon-conventions.md#modals](docs/carbon-conventions.md#modals)
  first.
- Import each Carbon component from its own path (`@carbon/web-components/es/components/button/index.js`).
  Never import the package root.
- Put behavior in the component (validation, state, events). Put visual decisions in tokens.
- Forward accessible names (`label`, `aria-label`) to the Carbon element. Never drop them.
- Reach inside a Carbon component only through its documented slots and `::part()` names.
- Navigation that exists on every page belongs in one shared component, not copied per page. See
  `src/components/shared/gift-side-nav/`: it wraps Carbon's `cds-side-nav` and renders into the light DOM
  (`createRenderRoot() { return this; }`) so the page-level brand theme and overrides still reach
  it. Do this when theme rules target a Carbon element from outside a shadow root.

## Styling and theming

- Never hardcode colors, fonts, or spacing. Use Carbon tokens (`var(--cds-...)`) and the brand
  variables in `src/styles/brand-theme.css`. Add a new token there rather than a hex in a component.
- Every page `<body>` needs `data-carbon-theme="brand"` (dark: `cds--g100` and
  `brand-dark`), or the brand colors do not apply. Put the attribute on `<body>` itself: do not
  use a wrapping `<div data-carbon-theme>`. The light theme needs no `cds--white` class;
  `data-carbon-theme="brand"` alone supplies the brand tokens (page background and text color).
  Copy the body tag from `pages/dashboard.html`:
  `<body data-carbon-theme="brand">`. Stories are the exception: the decorator in
  `.storybook/preview.js` wraps each one in a `<div>` with the theme class and attribute (and the
  toolbar switches light/dark/system), so do not add them in a story. In the app the theme is set
  for you by `src/theme/theme.js` (sun / moon / auto icon switcher in the side nav; Light is the default, Auto follows the system): do not set
  `cds--g100` or `brand-dark` in a page or component.
- Headings use Outfit (`--font-family-heading`). `brand-theme.css` applies it to `h1`-`h6` and
  `cds--type-heading-*` in the page, but those rules cannot reach inside a shadow root: a `gift-*`
  component that renders its own heading must set `font-family: var(--font-family-heading)` (and
  size/weight from tokens) in its `static styles`. See `gift-dashboard`.
- Component styles use Lit `static styles = css\`...\``. No CSS Modules, no `<style>` in `render()`.
- Shared page layouts (`.page-auth`, `.page-main`, side nav footer) live in
  `src/styles/page-templates.css`. Reuse them. Do not add per-page layout CSS.
- `carbon-shape-overrides.js` and `carbon-font-overrides.js` exist because some Carbon styling
  cannot be reached from outside the shadow root. Read their header comments before adding another
  override, and extend them rather than adding a parallel mechanism.

## Where stories go (Storybook organization)

Storybook has exactly four top-level groups. Put every story in one of them. **Do not create any
other top-level group or folder**: no `Example/`, `Examples/`, `Demo/`, `Playground/`, `Misc/`,
`Test/` or one named after yourself or a feature. If a story seems to fit none, it fits one of
these four, or you should ask a maintainer before adding a fifth.

| Storybook group (`title:`) | Put here | File location |
| --- | --- | --- |
| `Foundations/...` | A **foundational override** of Carbon's variables, shown visually: color tokens, border radius, typography, spacing, and brand assets such as the logo (`gift-brand`). If you change a `--cds-*` token or add a brand variable in `brand-theme.css`, log it here so the team can see it. | `stories/Foundations/<Name>.stories.js` |
| `Carbon Components/...` | An **unchanged Carbon component with our theming applied**, e.g. Button, Tag, Tile, Modal. Plain `cds-*` markup only, no `gift-*` elements and no app-specific text. Used to review the brand theme against Carbon itself. | `stories/CarbonComponents/<Name>.stories.js` |
| `Custom Components/...` | A **component specific to our app**: any `gift-*` element, such as a side nav with our links, a login form, a nav header. Usually a composition of Carbon components with app-specific content and behavior. | `src/components/<tag-name>/<tag-name>.stories.js` (inside `shared/` for app-wide components), next to the component |
| `Page Layouts/...` | Whole-page templates assembled from the above (`.page-auth`, header + side nav + `.page-main`). | `stories/PageLayouts/<Name>.stories.js` |

Quick test: *Is it a token, variable or brand asset (logo, wordmark)?* Foundations. *Is it a stock Carbon component
and nothing else?* Carbon Components. *Does it contain our own `gift-*` element or our own
wording or behavior?* Custom Components.

Rules:
- Title format is `"<Group>/<Title Case Name>"`, e.g. `"Custom Components/Side Nav"`. The name
  matches the component (`gift-side-nav` becomes `Side Nav`).
- One component appears in one place. Never show the same `gift-*` component under both Carbon
  Components and Custom Components. Page Layouts may reuse it.
- Custom component stories are co-located and named `<tag-name>.stories.js`. Only Foundations,
  Carbon Components and Page Layouts stories go in the top-level `stories/` folder, even when the
  subject is a `gift-*` element that is a brand asset (the logo's story is
  `stories/Foundations/Brand.stories.js`).
- Default story export is `Default`. Add further stories only for real states (error, loading,
  active), not for demos.
- Don't import `brand-theme.css` or other global theme files in a story: `.storybook/preview.js`
  already loads them. Import only what the story itself needs, such as `page-templates.css`.
- Don't scatter new "example", "demo" or "template" files. Existing patterns to copy:
  `stories/CarbonComponents/Button.stories.js` (Carbon),
  `src/components/shared/gift-nav-header/gift-nav-header.stories.js` (custom),
  `stories/Foundations/BorderRadius.stories.js` (foundation; `Brand.stories.js` is the logo).

### Interactive stories (`play` functions)

Add a `play` story when a component owns behavior a user triggers: a domain event it emits, validation
or error display, state changes (open/close, disabled, selection), or keyboard/focus handling. Do not
add one for static or visual stories (Foundations, Page Layouts, Nav Header) or for stock Carbon
components with nothing of ours on top. Logic that needs no browser goes in `<tag-name>.test.js`.

- Make it a separate named story for the behavior (`CloseWithX`, `LoadingBlocksActions`), not a `play`
  on `Default`.
- Import `expect, fn, userEvent, waitFor` from `storybook/test`. Capture emitted events with `fn()` args
  bound in `render`, and hide those args with `argTypes: { onX: { table: { disable: true } } }`.
- Use `step("...")` per phase. Get through shadow roots with `stories/helpers/shadow.js`, and await
  `updateComplete` on the host and its Carbon children before interacting.
- Assert on our component's own state and events (`host.open`, `invalidText`, `args.onX`), not just Carbon's.
- Scope any axe exemption to the one story that needs it.

Copy from `gift-login-form.stories.js`, `gift-modal.stories.js`, `gift-add-gift-modal.stories.js` and
`gift-dashboard.stories.js`. Details:
`docs/carbon-conventions.md#interactive-stories-play-functions`.

## Required for every component

Each component lives in `src/components/<tag-name>/` (or in a group folder such as `src/components/shared/<tag-name>/`
for app-wide components) and the folder, file and tag share one name:

- `<tag-name>.js`: the component
- `<tag-name>.stories.js`: a Storybook story under `Custom Components/` (see above; required by the PR checklist). Add `play` stories for any user-triggered behavior (see Interactive stories)
- `<tag-name>.test.js`: Vitest + Testing Library test

Also: plain JavaScript (no TypeScript), keyboard operable, and every control has an accessible name.

## Verify before you say you are done

Run from `frontend/`:

```sh
npm run lint:carbon     # Carbon-first + Carbon attribute checks, also runs in CI and must pass to merge
npm run test:unit
npm run test:storybook  # runs every story and its play function in a browser
npm run test:storybook:dark  # the same in the dark theme, and fails on color-contrast violations
npm run test:e2e        # Playwright: the dark mode flow and axe color-contrast on every page in light and dark (e2e/theme.spec.js)
npm run build
```

### Accessibility test exceptions

Color-contrast rules do not apply to disabled elements (WCAG 1.4.3 exempts inactive components), so
never "fix" a contrast failure on a disabled control by restyling it. If axe still flags one (for
example Carbon's disabled password label, which isn't linked to its input), disable only the
`color-contrast` rule on that disabled-state story via `parameters.a11y.config.rules`, with a comment
saying why. See `gift-login-form.stories.js`. Don't turn off other rules or exempt enabled states.

**Carbon radios (`cds-radio-button-group` / `cds-radio-button`):** Carbon renders
`aria-readonly="false"` on the fieldset and each radio input, which axe's `aria-allowed-attr` rule
rejects (3 violations per group). We can't change it from outside the shadow root. In any story that
renders a radio group (including inside a `gift-modal`), disable only `aria-allowed-attr` with
`parameters.a11y.config.rules` **and** set `parameters.happo.targets: ["chrome-large"]`, because
Happo's `accessibility` target (run locally with `npm run happo:a11y`, not in CI) ignores the a11y config. Import `carbonRadioAriaReadonly` from
`stories/helpers/a11y.js`. Renaming or adding a story shows these as "new" violations in Happo until
the exemption is on it.

`npm run lint:carbon` fails if a component imports neither a Carbon component nor another `gift-*`
component (a page that only composes existing `gift-*` components needs no exemption), or renders a raw
`<button>`, `<input>`, `<select>`, `<textarea>`, `<dialog>`, `<table>`, `<nav>` or `<a>`. Fix the
design rather than adding an exemption. Exemptions are reviewed, and a vague reason will be
rejected.

It also fails if a `<cds-*>` element in a template uses an attribute Carbon does not declare for
it, or omits a required accessibility label (for example `aria-label` on `cds-side-nav`).
Attribute names differ per element: `cds-side-nav-link` uses `active`, `cds-header-nav-item` uses
`is-active`. Do not guess or copy the React prop name. Look the element up in
`node_modules/@carbon/web-components/custom-elements.json` (or the Web Components tab of the
Carbon docs), and mark the current page link with `aria-current="page"` as well as its active
attribute. The check is `scripts/check-carbon-attributes.mjs`.

## More context

- `docs/carbon-conventions.md`: how we use Carbon, theming, stories, styling
- `docs/frontend-structure.md`: folder layout and how to add a page
- `docs/frontend-testing.md`: testing approach
- `docs/carbon-conventions.md#test-hooks-data-testid`: add `data-testid` hooks to new UI (naming rules)
- `e2e/README.md`: Playwright end-to-end tests
- Wiki (rationale): ADR-Frontend-Framework, Carbon-Design-System-in-Figma, Storybook-Guide
- Per course policy, say in the PR that an AI tool was used and for what. You own the result.
