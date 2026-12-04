import { html } from "lit";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { clickButton, renderedModal, typeInto } from "../../../../stories/helpers/shadow.js";
import "./gift-add-person-modal.js";

export default {
  title: "Custom Components/Add Person Modal",
  component: "gift-add-person-modal",
  parameters: { layout: "fullscreen" },
  args: { error: "", onSubmit: fn() },
  argTypes: { onSubmit: { table: { disable: true } } },
  render: ({ error, onSubmit }) =>
    html`<gift-add-person-modal open .error=${error} @person-submit=${onSubmit}></gift-add-person-modal>`,
};

export const Default = {};

export const SaveFailed = { args: { error: "Could not add Ada Lovelace: API request failed: 500" } };

const opened = async (canvasElement) => {
  const host = canvasElement.querySelector("gift-add-person-modal");
  return { host, ...(await renderedModal(host)) };
};

export const ValidateAndSave = {
  play: async ({ args, canvasElement, step }) => {
    const { named, testid } = await opened(canvasElement);
    await step("Saving without a name shows an error and emits nothing", async () => {
      await clickButton(testid("people-save-button"));
      await waitFor(() => expect(testid("people-form-error")).not.toBeNull());
      expect(args.onSubmit).not.toHaveBeenCalled();
    });
    await step("Saving a name emits person-submit", async () => {
      await typeInto(named("firstName"), "Ada");
      await typeInto(named("lastName"), "Lovelace");
      await clickButton(testid("people-save-button"));
      await waitFor(() => expect(args.onSubmit).toHaveBeenCalledTimes(1));
      expect(args.onSubmit.mock.calls[0][0].detail).toEqual({ firstName: "Ada", lastName: "Lovelace", email: "" });
    });
  },
};

export const CloseWithCancel = {
  play: async ({ canvasElement, step }) => {
    const { host, testid } = await opened(canvasElement);
    await step("Cancel closes the dialog", async () => {
      await clickButton(testid("people-cancel-button"));
      await waitFor(() => expect(host.open).toBe(false));
    });
  },
};

export const EnterSaves = {
  play: async ({ args, canvasElement, step }) => {
    const { named } = await opened(canvasElement);
    await step("Enter in a field saves the person", async () => {
      await typeInto(named("firstName"), "Ada");
      await typeInto(named("lastName"), "Lovelace");
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(args.onSubmit).toHaveBeenCalledTimes(1));
    });
  },
};
