import { html } from "lit";
import { expect, waitFor } from "storybook/test";
import { toStatusLabel } from "../../api/gift-status.js";
import { wishlistItems } from "../../mocks/wishlist.js";
import "./gift-my-wishlist.js";

// The mocks are shaped like the API; the component takes the status as a label.
const items = wishlistItems.map((item) => ({ ...item, status: toStatusLabel(item.status) }));

export default {
  title: "Custom Components/My Wishlist",
  render: ({ items, saveSuccess }) => html`<gift-my-wishlist .items=${items} .saveSuccess=${saveSuccess}></gift-my-wishlist>`,
  args: { items, saveSuccess: "" },
};

export const Default = {};

export const Saved = {
  args: { saveSuccess: '"Azul" was saved with High priority.' },
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector("gift-my-wishlist");
    await waitFor(() => expect(host.shadowRoot.querySelector('[data-testid="my-wishlist-save-success"]')).not.toBeNull());
  },
};
