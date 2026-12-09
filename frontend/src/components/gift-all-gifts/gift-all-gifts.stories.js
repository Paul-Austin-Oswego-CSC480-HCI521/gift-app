import { html } from "lit";
import { expect, userEvent, waitFor } from "storybook/test";
import { allGifts } from "../../mocks/all-gifts.js";
import "./gift-all-gifts.js";

// Figma "Upcoming Dates" frame (5:25841): metric tiles, search + filter toolbar, dates list with
// pagination. Rows are passed in as a property, so no backend is needed here.
export default {
  title: "Custom Components/All Gifts",
  component: "gift-all-gifts",
  render: ({ dates, loading, error, success }) => html`
    <gift-all-gifts .dates=${dates} ?loading=${loading} error=${error} success=${success}></gift-all-gifts>
  `,
  args: { dates: allGifts, loading: false, error: "", success: "" },
};

export const Default = {};

export const Empty = { args: { dates: [] } };

export const Loading = { args: { dates: [], loading: true } };

export const LoadError = { args: { dates: [], error: "Network request failed" } };

export const GiftUpdated = { args: { success: '"Scarf" for Mom was updated.' } };

const settle = async (canvasElement) => {
  const host = canvasElement.querySelector("gift-all-gifts");
  await host.updateComplete;
  return host;
};

export const SearchFiltersRows = {
  play: async ({ canvasElement, step }) => {
    const host = await settle(canvasElement);
    const rowCount = () => host.shadowRoot.querySelector("gift-dates-table").dates.length;

    await step("search narrows the list", async () => {
      const search = host.shadowRoot.querySelector("cds-search");
      search.dispatchEvent(
        new CustomEvent("cds-search-input", { detail: { value: "alex" }, bubbles: true, composed: true })
      );
      await waitFor(() => expect(rowCount()).toBe(1));
    });

    await step("no match shows a message", async () => {
      host.shadowRoot
        .querySelector("cds-search")
        .dispatchEvent(
          new CustomEvent("cds-search-input", { detail: { value: "zzz" }, bubbles: true, composed: true })
        );
      await waitFor(() => expect(host.shadowRoot.querySelector("cds-inline-notification")).toBeTruthy());
    });
  },
};

export const FilterByStatus = {
  play: async ({ canvasElement, step }) => {
    const host = await settle(canvasElement);
    const people = () => host.shadowRoot.querySelector("gift-dates-table").dates.map((d) => d.person);

    await step("open the filter and pick Not purchased", async () => {
      await userEvent.click(host.shadowRoot.querySelector("cds-icon-button"));
      const radio = host.shadowRoot.querySelector('cds-radio-button[value="unpurchased"]');
      await userEvent.click(radio.shadowRoot.querySelector("label"));
      await waitFor(() => expect(people()).toEqual(["Mom"]));
    });
  },
};

export const DismissSuccess = {
  args: GiftUpdated.args,
  play: async ({ canvasElement, step }) => {
    const host = await settle(canvasElement);

    await step("closing the message removes it and leaves focus on the page", async () => {
      const banner = host.shadowRoot.querySelector('[data-testid="all-gifts-success-banner"]');
      await banner.updateComplete;
      await userEvent.click(banner.shadowRoot.querySelector("button"));
      await waitFor(() => expect(host.success).toBe(""));
      await waitFor(() => expect(host.shadowRoot.activeElement).toBeTruthy());
    });
  },
};
