import { html } from "lit";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { user } from "../../mocks/dashboard-user.js";
import "./gift-dashboard.js";
import "../../styles/page-templates.css";

// The dashboard's page content: a tile per person with a structured list of their gifts.
// Composed from cds-tile, cds-structured-list, cds-tag, cds-button and the Carbon notification/loading
// components. Data is passed in as properties, so no backend is needed here.
export default {
  title: "Custom Components/Dashboard",
  component: "gift-dashboard",
  render: ({ user, wishlist, loading, error, onAddPerson, onAddGift, onAddItem }) => html`
    <gift-dashboard
      .user=${user}
      .wishlist=${wishlist}
      ?loading=${loading}
      error=${error}
      @add-person=${onAddPerson}
      @add-gift=${onAddGift}
      @add-item=${onAddItem}
    ></gift-dashboard>
  `,
  argTypes: {
    onAddPerson: { table: { disable: true } },
    onAddGift: { table: { disable: true } },
    onAddItem: { table: { disable: true } },
  },
  args: {
    user,
    wishlist: [{ id: 1, giftName: "Azul", status: "Wanted" }],
    loading: false,
    error: "",
    onAddPerson: fn(),
    onAddGift: fn(),
    onAddItem: fn(),
  },
};

// Waits for gift-dashboard and its Carbon children, then returns the action buttons by label.
const renderedDashboard = async (canvasElement) => {
  const host = canvasElement.querySelector("gift-dashboard");
  await host.updateComplete;
  const cards = [...host.shadowRoot.querySelectorAll("dashboard-card")];
  await Promise.all(cards.map((card) => card.updateComplete));
  const buttons = cards.map((card) => card.shadowRoot.querySelector("cds-button"));
  await Promise.all(buttons.map((button) => button.updateComplete));
  const [addPerson, addGift, addItem] = buttons;
  return { addPerson, addGift, addItem };
};

export const Default = {};
export const Loading = { args: { user: null, loading: true } };
export const NoPeople = { args: { user: { fullName: "Test User 1", people: [] } } };
export const LoadError = { args: { user: null, error: "API request to /user/1 failed: 500" } };

export const AddButtonsEmitEvents = {
  play: async ({ canvasElement, args, step }) => {
    const { addPerson, addGift, addItem } = await renderedDashboard(canvasElement);
    await step("Click Add Person", async () => {
      await userEvent.click(addPerson);
      await waitFor(() => expect(args.onAddPerson).toHaveBeenCalledTimes(1));
      expect(args.onAddGift).not.toHaveBeenCalled();
    });
    await step("Click Add Gift", async () => {
      await userEvent.click(addGift);
      await waitFor(() => expect(args.onAddGift).toHaveBeenCalledTimes(1));
      expect(args.onAddItem).not.toHaveBeenCalled();
    });
    await step("Click Add Item", async () => {
      await userEvent.click(addItem);
      await waitFor(() => expect(args.onAddItem).toHaveBeenCalledTimes(1));
    });
  },
};

export const LoadingBlocksActions = {
  args: { user: null, loading: true },
  play: async ({ canvasElement, args, step }) => {
    const { addPerson, addGift, addItem } = await renderedDashboard(canvasElement);
    await step("All three Add buttons are disabled while loading", async () => {
      for (const button of [addPerson, addGift, addItem]) expect(button.disabled).toBe(true);
    });
    await step("Clicking them emits nothing", async () => {
      for (const button of [addPerson, addGift, addItem]) await userEvent.click(button);
      expect(args.onAddPerson).not.toHaveBeenCalled();
      expect(args.onAddGift).not.toHaveBeenCalled();
      expect(args.onAddItem).not.toHaveBeenCalled();
    });
  },
};
