// Unit-test helpers for dialogs built on gift-modal, whose fields and buttons live in nested shadow
// roots.

/** The shadow root of the gift-modal inside `host` (or inside its gift-add-person-modal), or null. */
export function modalRoot(host) {
  const root = host.shadowRoot;
  const wrapper = root.querySelector("gift-add-person-modal");
  const modal = (wrapper?.shadowRoot ?? root).querySelector("gift-modal");
  return modal?.shadowRoot ?? null;
}

/** Waits for `host` and the dialog components nested in it to render. */
export async function modalRendered(host) {
  await host.updateComplete;
  const wrapper = host.shadowRoot.querySelector("gift-add-person-modal");
  await wrapper?.updateComplete;
  await (wrapper?.shadowRoot ?? host.shadowRoot).querySelector("gift-modal")?.updateComplete;
}

// jsdom has no ResizeObserver, which Carbon's modal body and dropdown items use.
export class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
