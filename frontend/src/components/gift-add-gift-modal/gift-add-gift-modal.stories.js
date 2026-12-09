import { html } from "lit";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { carbonRadioAriaReadonly } from "../../../stories/helpers/a11y.js";
import { clickButton, nativeInput, renderedModal, typeInto } from "../../../stories/helpers/shadow.js";
import "./gift-add-gift-modal.js";

const people = [{ id: "example-person", fullName: "Example Recipient" }];

export default {
  title: "Custom Components/Add Gift Modal",
  component: "gift-add-gift-modal",
  parameters: { layout: "fullscreen", ...carbonRadioAriaReadonly },
  args: { error: "", onSubmit: fn() },
  argTypes: { onSubmit: { table: { disable: true } } },
  render: ({ error, onSubmit }) =>
    html`<gift-add-gift-modal open .people=${people} .error=${error} @gift-submit=${onSubmit}></gift-add-gift-modal>`,
};

export const Default = {};

export const SaveFailed = { args: { error: "Could not add gift: API request failed: 500" } };

const opened = async (canvasElement) => {
  const host = canvasElement.querySelector("gift-add-gift-modal");
  return { host, ...(await renderedModal(host)) };
};

export const RequiresNameAndRecipient = {
  play: async ({ args, canvasElement, step }) => {
    const { named, testid } = await opened(canvasElement);
    await step("Submitting empty marks both fields and emits nothing", async () => {
      await clickButton(testid("gift-modal-submit-button"));
      await waitFor(() => expect(named("gift-name").invalid).toBe(true));
      expect(named("person-id").invalid).toBe(true);
      expect(args.onSubmit).not.toHaveBeenCalled();
    });
  },
};

export const SubmitGift = {
  play: async ({ args, canvasElement, step }) => {
    const { named, testid } = await opened(canvasElement);

    await step("Type a gift name", async () => {
      await typeInto(named("gift-name"), "Lego set");
    });

    await step("Enter the occasion date", async () => {
      await userEvent.type(await nativeInput(named("date")), "2027-01-15");
      await waitFor(() => expect(named("date").value).toBe("2027-01-15"));
    });

    await step("Choose a recipient", async () => {
      const dropdown = named("person-id");
      await userEvent.click(dropdown.shadowRoot.querySelector("[part='trigger-button']") ?? dropdown);
      await waitFor(() => expect(dropdown.open).toBe(true));
      await userEvent.click(dropdown.querySelector("cds-dropdown-item"));
      await waitFor(() => expect(dropdown.value).toBe("example-person"));
    });

    await step("Switch status to Purchased", async () => {
      const purchased = [...named("status").querySelectorAll("cds-radio-button")]
        .find((radio) => radio.value === "purchased");
      await purchased.updateComplete;
      await userEvent.click(purchased);
      await waitFor(() => expect(named("status").value).toBe("purchased"));
    });

    await step("Add Gift emits the gift without calling an API", async () => {
      await clickButton(testid("gift-modal-submit-button"));
      await waitFor(() => expect(args.onSubmit).toHaveBeenCalledTimes(1));
      expect(args.onSubmit.mock.calls[0][0].detail).toMatchObject({
        personId: "example-person",
        gift: { name: "Lego set", status: { stage: "purchased" }, occasion: { date: "2027-01-15" } },
      });
    });
  },
};
