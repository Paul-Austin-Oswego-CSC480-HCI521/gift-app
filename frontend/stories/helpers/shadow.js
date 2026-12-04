import { userEvent, waitFor } from "storybook/test";

// Testing Library can't see into shadow roots, and Carbon inputs nest a second shadow root
// inside our forms. These helpers reach the real elements a user interacts with.

/** Finds a form host in the canvas and waits for it and its Carbon children to render. */
export async function renderedForm(canvasElement, tag) {
  const host = canvasElement.querySelector(tag);
  await host.updateComplete;
  const root = host.shadowRoot;
  await Promise.all(
    [...root.querySelectorAll("*")].map((el) => el.updateComplete),
  );
  return {
    host,
    root,
    named: (name) => root.querySelector(`[name="${name}"]`),
    button: root.querySelector("cds-button"),
  };
}

/** The native <input> inside a Carbon input, once it has rendered. */
export async function nativeInput(carbonEl) {
  await carbonEl.updateComplete;
  return carbonEl.shadowRoot.querySelector("input");
}

/** Types into a Carbon input the way a user would. */
export async function typeInto(carbonEl, text) {
  const input = await nativeInput(carbonEl);
  await userEvent.click(input);
  await userEvent.type(input, text);
}

/** Waits for Lit to re-render a form after an interaction. */
export const settled = (host) => waitFor(() => host.updateComplete);

/**
 * The gift-modal at or inside `host` (wrappers such as gift-add-person-modal nest it), once it and
 * its fields have rendered.
 */
export async function renderedModal(host) {
  const find = (el) => {
    if (el.localName === "gift-modal") return el;
    const root = el.shadowRoot;
    if (!root) return null;
    const wrapper = root.querySelector("gift-add-person-modal");
    return root.querySelector("gift-modal") ?? (wrapper ? find(wrapper) : null);
  };
  const modal = await waitFor(() => {
    const found = find(host);
    if (!found?.shadowRoot) throw new Error("gift-modal has not rendered yet");
    return found;
  });
  await modal.updateComplete;
  const root = modal.shadowRoot;
  await Promise.all([...root.querySelectorAll("*")].map((el) => el.updateComplete));
  return {
    modal,
    root,
    dialog: root.querySelector("cds-modal"),
    named: (name) => root.querySelector(`[name="${name}"]`),
    testid: (id) => root.querySelector(`[data-testid="${id}"]`),
  };
}

/** Clicks a cds-button the way a user would. */
export async function clickButton(button) {
  await button.updateComplete;
  await userEvent.click(button.shadowRoot.querySelector("button"));
}
