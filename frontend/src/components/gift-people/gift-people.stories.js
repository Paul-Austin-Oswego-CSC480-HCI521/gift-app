import { html } from "lit";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { clickButton, renderedForm, renderedModal, typeInto } from "../../../stories/helpers/shadow.js";
import { people } from "../../mocks/people.js";
import "./gift-people.js";

export default {
  title: "Custom Components/People",
  render: ({ people, onPersonSubmit }) =>
    html`<gift-people .people=${people} @person-submit=${onPersonSubmit}></gift-people>`,
  args: { people, onPersonSubmit: fn() },
  argTypes: { onPersonSubmit: { table: { disable: true } } },
};

export const Default = {};

const tileNames = (root) =>
  [...root.querySelectorAll("gift-tile[type='person']")].map((tile) => tile.textContent.trim());

export const Search = {
  play: async ({ canvasElement, step }) => {
    const { root } = await renderedForm(canvasElement, "gift-people");
    await step("Search limits the people shown", async () => {
      await typeInto(root.querySelector("cds-search"), "river");
      await waitFor(() => expect(tileNames(root)).toEqual(["River Stone"]));
    });
    await step("A search with no match shows the info message", async () => {
      const input = root.querySelector("cds-search").shadowRoot.querySelector("input");
      await userEvent.type(input, "zzz");
      await waitFor(() => expect(root.querySelector(".message").textContent).toContain("No matching people"));
    });
  },
};

export const AddPerson = {
  play: async ({ canvasElement, args, step }) => {
    const { host, root } = await renderedForm(canvasElement, "gift-people");
    await step("Add Person opens the dialog", async () => {
      await clickButton(root.querySelector(".toolbar cds-button"));
      const { dialog } = await renderedModal(host);
      await waitFor(() => expect(dialog).toBeVisible());
    });
    await step("Saving a name emits person-submit", async () => {
      const { named, testid } = await renderedModal(host);
      await typeInto(named("firstName"), "Ada");
      await typeInto(named("lastName"), "Lovelace");
      await clickButton(testid("people-save-button"));
      await waitFor(() => expect(args.onPersonSubmit).toHaveBeenCalledTimes(1));
      expect(args.onPersonSubmit.mock.calls[0][0].detail).toEqual({ firstName: "Ada", lastName: "Lovelace", email: "" });
    });
    await step("Cancel closes it and returns focus to Add Person", async () => {
      host.saving = true;
      await host.updateComplete;
      host.saving = false;
      await host.updateComplete;
      const { testid } = await renderedModal(host);
      await clickButton(testid("people-cancel-button"));
      await waitFor(() => expect(root.activeElement).toBe(root.querySelector(".toolbar cds-button")));
      expect(host.showForm).toBe(false);
    });
  },
};

export const LoadFailed = {
  render: () => html`<gift-people .people=${[]} .loadFailed=${true} .error=${"Could not load your people."}></gift-people>`,
  play: async ({ canvasElement }) => {
    const { root } = await renderedForm(canvasElement, "gift-people");
    expect(root.querySelector('[data-testid="people-retry-button"]')).not.toBeNull();
    expect(root.querySelector('[data-testid="people-empty-message"]')).toBeNull();
  },
};
