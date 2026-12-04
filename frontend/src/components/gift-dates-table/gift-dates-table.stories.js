import { html } from "lit";
import { allGifts } from "../../mocks/all-gifts.js";
import "./gift-dates-table.js";

export default {
  title: "Custom Components/Dates Table",
  component: "gift-dates-table",
  render: ({ dates }) => html`<gift-dates-table .dates=${dates}></gift-dates-table>`,
  args: { dates: allGifts },
};

export const Default = {};

export const Purchased = {
  args: { dates: [allGifts[1]] },
};

export const NotPurchased = {
  args: { dates: [allGifts[0]] },
};
