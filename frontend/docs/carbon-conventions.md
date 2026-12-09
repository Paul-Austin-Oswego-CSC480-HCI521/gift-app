# Carbon conventions

> **Wiki candidate:** This is a longer team convention guide. Keep the wiki as the source of truth
> for the rationale and shared Carbon decisions; keep this file focused on details needed while
> editing frontend code.

How we use [Carbon Design System](https://carbondesignsystem.com/) in this project. See the wiki's [ADR: Frontend Framework](../../../../wiki/ADR-Frontend-Framework) for why we picked this over React+Carbon or a framework.

## Package

We use `@carbon/web-components` (built on [Lit](https://lit.dev/)), not `@carbon/react` or any other framework binding. Components are plain custom elements — no framework runtime required to use them.

Import only what you use, from the specific component path, e.g.:

```js
import "@carbon/web-components/es/components/button/index.js";
```

```html
<cds-button kind="primary">Save</cds-button>
```

Don't import the whole library (`@carbon/web-components` with no subpath) — it pulls in every component and slows down the dev server and build.

Browse available components and their attributes/slots at [carbondesignsystem.com/components](https://carbondesignsystem.com/components/overview/) — pick the "Web Components" tab on each component's page for the actual usage syntax (the default tab is often React).

## Theming

Global styles come from the prebuilt CSS: `@carbon/styles/css/styles.css`, imported once in `src/index.js` (and separately in `.storybook/preview.js` for Storybook). Don't hand-write colors, spacing, or typography — use Carbon's tokens and components so contrast/spacing stay WCAG-compliant automatically.

### Applying the brand theme

The project's brand re-theme lives in `src/styles/brand-theme.css` (light) and `src/styles/brand-theme-dark.css` (dark). It only takes effect when the matching attribute is present, so **every page's HTML must put `data-carbon-theme="brand"` on the `<body>` tag**, alongside the Carbon base theme class:

```html
<body data-carbon-theme="brand">
```

For the dark variant, use `class="cds--g100" data-carbon-theme="brand-dark"` on `<body>` (both are required). You normally don't write this by hand: users choose with the sun (Light), moon (Dark) and auto (Auto: use your system settings) icon switcher at the bottom of the side nav (`gift-theme-switcher`), and the app sets the two body settings for them. **Light** is the default, even on a dark OS, so the look never changes until the user chooses. **Auto** follows the OS and updates live. Any explicit choice (Light, Dark or Auto) is remembered in `localStorage` under `theme`. The switcher is Carbon's icon-only `cds-content-switcher-item`: each item has a Carbon tooltip on hover and keyboard focus, and visually hidden text gives it its accessible name. Escape dismisses a tooltip and the pointer can move onto it (WCAG 1.4.13); `e2e/theme.spec.js` covers both. The logic lives in `src/theme/theme.js`, it is started by `src/app/boot.js`, and a small inline script in `pages/_partials/head.html` applies dark before first paint so there is no light flash. When adding a new page, copy the `<body>` tag from `pages/index.html` and leave the theme to those. Storybook stories apply the same attributes on their wrapper (see `.storybook/preview.js`).

The `white` theme is the default markup; `data-carbon-theme="brand"` on `<body>` is all a page needs, with no extra `cds--*` theme class. Changing the dark palette itself (`brand-theme-dark.css`) is a design decision, so loop in Shauna first.

**Checking dark.** `npm run test:storybook:dark` runs every story in the dark theme and fails on `color-contrast` violations, and `npm run test:e2e` runs the same axe rule on every page in both themes, with components composed on the real page background (`e2e/theme.spec.js`) (the normal `test:storybook` run does not fail on accessibility findings, so this is what protects dark contrast). Never hardcode a color in a component: a hex that works on a light surface is the usual cause of a dark failure, so use a token such as `var(--cds-layer-01)`. For a disabled control, exempt only that story as described in `AGENTS.md` ("Accessibility test exceptions"). Happo only captures the default light theme.

## Carbon first

Our `gift-*` components are compositions of Carbon components, not replacements for them. Order of
preference: use a Carbon component as-is, then configure it (attributes, slots, `::part()`, brand
tokens), then compose several into a `gift-*` component, and only then write a custom element for
something Carbon lacks. Custom elements must start with `// carbon-exempt: <reason>`.

`npm run lint:carbon` (also a CI check, `.github/workflows/frontend-checks.yml`) fails when a
component imports neither a Carbon component nor another `gift-*` component, or uses a raw `<button>`, `<input>`, `<select>`,
`<textarea>`, `<dialog>`, `<table>`, `<nav>` or `<a>`. The full guide, including the Carbon
component lookup table used by AI tools, is [`../AGENTS.md`](../AGENTS.md).

## Announcing status messages

Screen readers often miss a notification that is inserted into the page together with its text. So
keep a live region in the template at all times and add the notification inside it:

```js
html`<div class="live-region" aria-live="polite">
  ${this.error ? html`<cds-inline-notification open role="group" kind="error" ...></cds-inline-notification>` : nothing}
</div>`
```

- `role="group"` replaces Carbon's default `role="status"`, which would nest a second live region.
- `.live-region` is styled in `src/styles/page-content.js` to take no space while empty. Do not hide
  it with `display: none`, which stops it being announced.
- Leave messages until the user dismisses them, and if the dismissed or closed control had focus, move
  focus somewhere sensible.

## JavaScript, not TypeScript (for now)

Per the ADR, we're starting with plain JavaScript since the team is new to JS itself. `@carbon/web-components` works fine from JS — you just don't get compile-time type checking on component props. If in doubt about a component's expected attribute values, check its `.d.ts` file in `node_modules/@carbon/web-components` or the component's page on carbondesignsystem.com.

## Stories

Every component you build or customize should get a Storybook story, co-located in its own folder
under `src/components/<tag-name>/` alongside the component and its test — see
[frontend-structure.md](frontend-structure.md#componentsyour-tag-name) for the full layout. Use
`stories/CarbonComponents/Button.stories.js` as a template for the CSF3 format we use with
`@storybook/web-components-vite` and `lit`'s `html` tag. Stories for stock Carbon components and
token changes stay in the top-level `stories/` folder (`CarbonComponents/`, `Foundations/`); which
Storybook group a story belongs in is defined in [`../AGENTS.md`](../AGENTS.md#where-stories-go-storybook-organization).

Two worked examples of our own components, each co-located with its component and test:

- `src/components/shared/gift-nav-header/gift-nav-header.stories.js` — the standard `<cds-header>` configuration used on every page.
- `src/components/gift-image-container/gift-image-container.stories.js` — a story for a custom (non-Carbon) component.

## Interactive stories (`play` functions)

A story can include a `play` function that drives the component in a real browser (click, type,
press keys) and asserts the result. `npm run test:storybook` runs every `play` function along with the
render and accessibility checks, so a failed assertion fails the story.

**When to add one.** Add a `play` story when the component owns behavior a user triggers:
- it emits a domain event (`login-submit`, `add-gift`, `dashboard-reload`)
- it validates input or shows an error
- it changes state (open/close, enabled/disabled, selection)
- it depends on keyboard handling or focus

**When not to.** Skip it for static or purely visual stories (Foundations, Page Layouts, Nav Header,
Image Container) and for stock Carbon components with nothing of ours on top. A check there only tests
Carbon. Logic that doesn't need a browser (parsing, validation rules, formatting) belongs in the
`*.test.js` unit test, not a `play` story.

**How to write one:**
- Make it its own named story (`EmptySubmit`, `CloseWithX`), not a `play` on `Default`. Name it for the
  behavior. This is a real state, not a demo.
- Import from `storybook/test`: `import { expect, fn, userEvent, waitFor } from "storybook/test";`
- Capture events with `fn()` args and bind them in `render` (`@login-submit=${onSubmit}`), then assert
  on `args.onSubmit`. Hide the arg from the controls table with `argTypes: { onSubmit: { table: { disable: true } } }`.
- Wrap each phase in `await step("...", async () => {...})` so failures read like a sentence.
- Use the helpers in `stories/helpers/shadow.js` (`renderedForm`, `nativeInput`, `typeInto`) to get past
  shadow roots. Await `updateComplete` on the host and its Carbon children before interacting.
- Interact with `userEvent` on the real element (the `cds-button` host, or the native `<input>` inside a
  Carbon input). Assert with `waitFor` for anything async, such as Lit re-renders and `cds-modal-closed`.
- Assert on our component's own state (`host.open`, `invalidText`, `args.onX` calls), not only on
  Carbon's. Test the behavior `gift-*` adds.
- Reuse another story's render with `render: Default.render` when the interaction story needs the same markup.
- If axe flags Carbon's own markup in the story, scope the exemption to that story
  (see [frontend-testing.md](frontend-testing.md#accessibility-test-exceptions-disabled-states)).

Worked examples: `gift-login-form.stories.js` (validation, events, loading),
`gift-modal.stories.js` (close, Escape, Cancel, saving), `gift-add-gift-modal.stories.js` (fields and
submit inside a modal), `gift-dashboard.stories.js` (events, disabled while loading).

## Modals

Every dialog in the app is built on `gift-modal`
([source](../src/components/shared/gift-modal/gift-modal.js)). Do not put a `cds-modal` in a feature
component: the shell already handles the heading, close button, form, Enter to submit, the saving
lock and the Cancel button. (`stories/CarbonComponents/Modal.stories.js` stays plain `cds-modal`,
to review Carbon against our theme.)

| Use | For |
| --- | --- |
| `heading`, `submit-label`, `saving-label` | Title and button text |
| `.fields` | A Lit template with the dialog's content |
| `.saving` | Your save is in flight: buttons, X, Escape and outside clicks are all held |
| `cancel-label` | Adds a Cancel button |
| `danger` | Destructive confirmation: danger button, focus starts on Cancel (give it a `cancel-label`) |
| `hide-icon` | Drops the "add" icon, for example on "Save item" |
| `.testIds` | `{ dialog, form, submit, cancel, close }`: your own `data-testid` names (defaults `gift-modal-*`) |
| `item-submit` event | `detail.form` and `detail.complete()` |
| `modal-closed` event | The user closed it (X, Escape, outside click or Cancel) |

```js
html`<gift-modal open heading="Add item" submit-label="Save item" cancel-label="Cancel"
  .saving=${this.saving}
  .fields=${html`<cds-text-input name="item" label="Item" data-modal-primary-focus></cds-text-input>`}
  @item-submit=${(event) => { event.detail.complete(); this._save(event.detail.form); }}
  @modal-closed=${() => this._close()}></gift-modal>`;
```

Things that catch people out, because `fields` render inside the shell's shadow root:

- Your `static styles` do not reach them. Plain `<p>`, `.note` (helper text) and notifications are
  already styled by the shell.
- Listeners must be arrow functions. Lit binds a method reference (`@input=${this._onInput}`) to the
  shell, not to your component.
- `this.renderRoot.querySelector` cannot find an input. Use `event.detail.form`, or
  `this.renderRoot.querySelector("gift-modal").shadowRoot`.
- `form.checkValidity()` does not validate Carbon controls; validate in your submit handler.

Call `detail.complete()` and then guard with your own `saving` flag. Render the modal only while it is
open (`this._open ? html\`<gift-modal open ...>\` : nothing`) so each opening starts blank, and
return focus to the control that opened it when it closes.

A dialog used by more than one page gets its own component around the shell, which validates and
emits a domain event while the page script saves: see `gift-add-person-modal` (People and Dashboard)
and `gift-add-gift-modal` (Dashboard). The wish list item editor is the exception: it stays inside
`gift-wishlist-table`, and the Dashboard reuses it with `<gift-wishlist-table editor-only>`, which
renders no table. Call `openEditor()` to open it, and listen for `wishlist-save` (save, then call
`closeEditor()`) and `editor-closed` (return focus to your own button).

Tests reach into dialogs with `test/modal.js` (unit) and
`renderedModal` in `stories/helpers/shadow.js` (stories); Playwright finds the test ids directly.

## Test hooks (`data-testid`)

QA writes Playwright end-to-end tests against these components, so selectors need to survive styling
and copy changes. See [e2e/README.md](../e2e/README.md) for how the tests use them.

**Locator strategy: role or label first, `data-testid` as the fallback.** Playwright's `getByRole`,
`getByLabel` and `getByText` pierce open shadow roots, so they work with Carbon. Rule of thumb:
*role/label if the accessible name is stable, otherwise a test id.*

Add a `data-testid` to:

- repeated items (rows, cards, tiles) and anything a test must pick one of
- notifications and state regions (error banner, empty state, loading region)
- the modal host and its actions
- icon-only buttons, and controls whose copy is likely to change
- Carbon inputs whose accessible name is fragile (for example `cds-password-input`)
- each page's `<main>`

Do not put one on every element: roles already cover labelled buttons, links and headings.

**Naming:** `<page-or-component>-<element>-<type>`, kebab-case, for example `login-email-input`,
`login-submit-button`, `login-error-banner`. Repeated items use the data id, never the index:
`wishlist-row-${id}`. Only when the data has no id, fall back to the position (`dashboard-people-row-${i}`).
Names must be unique on a page; `npm run lint:test-ids` checks the format and duplicates.
Generic containers such as `gift-tile` get their hook from the component that uses them.

**Where it goes:** on the element a user acts on. For Carbon inputs that is the `cds-*` host, and the
real `<input>` is inside its shadow root, so tests reach it with `.locator('input')`:

```js
await page.getByTestId("login-email-input").locator("input").fill("a@b.co");
// or, when the label is stable, straight to the inner input:
await page.getByLabel("Email").fill("a@b.co");
```

`data-*` attributes are always allowed by `npm run lint:carbon`.

**Naming is an API.** Do not rename or remove a hook without telling QA. Changing one breaks their tests.

## Styling

Use Lit's `static styles = css\`...\`` (see `gift-image-container.js`), not a literal `<style>` tag
inside `render()`. `static styles` lets Lit share one constructed stylesheet across every instance
of the component; a `<style>` written into the template gets re-parsed per instance instead.

Don't add CSS Modules. Shadow DOM already gives each component its own style scope — CSS Modules
exist to solve global class-name collisions in regular (light) DOM, which isn't a problem we have
here, and it would mean introducing a second, competing styling convention plus a Vite plugin for
no real benefit.

Keep styles inline in the component file while they're small (as `gift-image-container.js` and
`gift-brand.js` do today). If a component's styles grow large enough to make the file
hard to read, extract them into a co-located `<tag-name>.styles.js` that exports the `css` tagged
template, and import it into the component file — still in the same `src/components/<tag-name>/`
folder, not a separate top-level styles directory.

## Using components in pages

Pages are ordinary HTML files in `pages/`, such as `pages/index.html`. They assemble reusable components with
custom element tags:

```html
<gift-nav-header product-name="Gift App"></gift-nav-header>
<gift-image-container>
	<h1>Page content</h1>
</gift-image-container>
```

The page file should describe the structure and content a teammate can see. The component file
should contain reusable behavior and styling. Use regular HTML for content that is only needed on
one page. Use a Web Component when a section is reusable or has its own behavior, and add a
Storybook story so it can be viewed on its own.

