import { html } from "lit";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { carbonRadioAriaReadonly } from "../../../stories/helpers/a11y.js";
import { clickButton, nativeInput, renderedModal } from "../../../stories/helpers/shadow.js";
import "./gift-edit-gift-modal.js";

const gift = {
  id: 1,
  name: "Scarf",
  status: { id: 1, stage: "updated" },
  occasion: { id: 1, name: "Birthday", date: "2027-01-15" },
};

export default {
  title: "Custom Components/Edit Gift Modal",
  component: "gift-edit-gift-modal",
  parameters: { layout: "fullscreen", ...carbonRadioAriaReadonly },
  args: { error: "", onSubmit: fn() },
  argTypes: { onSubmit: { table: { disable: true } } },
  render: ({ error, onSubmit }) =>
    html`<gift-edit-gift-modal
      open
      person-name="Example Recipient"
      .gift=${gift}
      .error=${error}
      @gift-edit-submit=${onSubmit}
    ></gift-edit-gift-modal>`,
};

export const Default = {};

export const SaveFailed = { args: { error: "Could not save changes: API request failed: 500" } };

const opened = async (canvasElement) => {
  const host = canvasElement.querySelector("gift-edit-gift-modal");
  const dialog = await renderedModal(host);
  // The name field takes focus once the dialog has finished opening; typing before then fails.
  const name = dialog.named("gift-name");
  await waitFor(() => expect(dialog.root.activeElement).toBe(name));
  return { host, ...dialog };
};

// Selects the field's text and types over it. userEvent.clear() cannot see focus inside a shadow root.
const replaceText = async (carbonInput, text) => {
  await userEvent.tripleClick(await nativeInput(carbonInput));
  await userEvent.keyboard(text);
};

export const RequiresName = {
  play: async ({ args, canvasElement, step }) => {
    const { named, testid } = await opened(canvasElement);
    await step("Saving with an empty name marks the field and emits nothing", async () => {
      await replaceText(named("gift-name"), "{Backspace}");
      await clickButton(testid("edit-gift-modal-submit-button"));
      await waitFor(() => expect(named("gift-name").invalid).toBe(true));
      expect(args.onSubmit).not.toHaveBeenCalled();
    });
  },
};

export const SubmitEdit = {
  play: async ({ args, canvasElement, step }) => {
    const { named, testid } = await opened(canvasElement);

    await step("The stored gift is prefilled", async () => {
      expect((await nativeInput(named("gift-name"))).value).toBe("Scarf");
      await waitFor(() => expect(named("edit-gift-status").querySelector('[value="need-to-buy"]').checked).toBe(true));
    });

    await step("Change the name and mark it purchased", async () => {
      await replaceText(named("gift-name"), "Wool hat");
      const purchased = named("edit-gift-status").querySelector('[value="purchased"]');
      await purchased.updateComplete;
      await userEvent.click(purchased);
      await waitFor(() => expect(named("edit-gift-status").value).toBe("purchased"));
    });

    await step("Save changes emits the edits without calling an API", async () => {
      await clickButton(testid("edit-gift-modal-submit-button"));
      await waitFor(() => expect(args.onSubmit).toHaveBeenCalledTimes(1));
      expect(args.onSubmit.mock.calls[0][0].detail).toEqual({
        name: "Wool hat",
        occasionName: "Birthday",
        status: "purchased",
      });
    });
  },
};
