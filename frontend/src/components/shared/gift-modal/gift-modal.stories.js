import { html } from "lit";
import Add16 from "@carbon/icons/es/add/16.js";
import { iconLoader } from "@carbon/web-components/es/globals/internal/icon-loader.js";
import "@carbon/web-components/es/components/date-picker/index.js";
import "@carbon/web-components/es/components/dropdown/index.js";
import "@carbon/web-components/es/components/link/index.js";
import "@carbon/web-components/es/components/radio-button/index.js";
import "@carbon/web-components/es/components/text-input/index.js";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { carbonRadioAriaReadonly } from "../../../../stories/helpers/a11y.js";
import { clickButton, nativeInput, renderedModal } from "../../../../stories/helpers/shadow.js";
import "./gift-modal.js";

export default {
  title: "Custom Components/Modal",
  component: "gift-modal",
  parameters: {
    layout: "fullscreen",
  },
};

const nameField = html`<cds-text-input data-modal-primary-focus name="name" label="Name" size="sm"></cds-text-input>`;

export const Default = {
  args: { onClose: fn() },
  argTypes: { onClose: { table: { disable: true } } },
  render: ({ onClose }) =>
    html`<gift-modal heading="Add Item" open .fields=${nameField} @modal-closed=${onClose}></gift-modal>`,
};

const opened = async (canvasElement) => {
  const host = canvasElement.querySelector("gift-modal");
  return { host, ...(await renderedModal(host)) };
};

const expectClosed = async (host, args) => {
  await waitFor(() => expect(host.open).toBe(false));
  expect(args.onClose).toHaveBeenCalledTimes(1);
};

export const CloseWithX = {
  ...Default,
  play: async ({ args, canvasElement, step }) => {
    const { host, dialog } = await opened(canvasElement);
    await step("Modal starts open", async () => {
      expect(host.open).toBe(true);
      expect(dialog.open).toBe(true);
    });
    await step("Click the X button", async () => {
      const closeButton = dialog.querySelector("cds-modal-close-button");
      await closeButton.updateComplete;
      await userEvent.click(closeButton);
    });
    await step("gift-modal closes and tells the caller", async () => {
      await expectClosed(host, args);
      expect(dialog.open).toBe(false);
    });
  },
};

export const CloseWithEscape = {
  ...Default,
  play: async ({ args, canvasElement, step }) => {
    const { host } = await opened(canvasElement);
    await step("Press Escape", async () => {
      await userEvent.keyboard("{Escape}");
    });
    await step("gift-modal closes and tells the caller", () => expectClosed(host, args));
  },
};

export const CloseWithCancel = {
  args: { onClose: fn() },
  argTypes: Default.argTypes,
  render: ({ onClose }) =>
    html`<gift-modal heading="Edit item" submit-label="Save item" cancel-label="Cancel" hide-icon open
      .fields=${nameField} @modal-closed=${onClose}></gift-modal>`,
  play: async ({ args, canvasElement, step }) => {
    const { host, testid } = await opened(canvasElement);
    await step("Click Cancel", () => clickButton(testid("gift-modal-cancel-button")));
    await step("gift-modal closes and tells the caller", () => expectClosed(host, args));
  },
};

export const Saving = {
  render: () =>
    html`<gift-modal heading="Edit item" submit-label="Save item" saving-label="Saving…" cancel-label="Cancel"
      hide-icon saving open .fields=${nameField}></gift-modal>`,
  // Carbon's disabled button text is exempt from contrast rules (WCAG 1.4.3).
  parameters: { a11y: { config: { rules: [{ id: "color-contrast", enabled: false }] } } },
  play: async ({ canvasElement }) => {
    const { dialog, testid } = await opened(canvasElement);
    expect(testid("gift-modal-submit-button").disabled).toBe(true);
    expect(testid("gift-modal-cancel-button").disabled).toBe(true);
    await userEvent.keyboard("{Escape}");
    expect(dialog.open).toBe(true);
  },
};

export const DestructiveConfirmation = {
  render: () =>
    html`<gift-modal heading="Delete Sam Rivera?" submit-label="Delete person" cancel-label="Cancel" danger open
      .fields=${html`<p>This also deletes every gift on their list. It cannot be undone.</p>`}></gift-modal>`,
};

export const FullForm = {
  parameters: carbonRadioAriaReadonly,
  render: () => html`
    <gift-modal
      heading="Add Gift"
      submit-label="Add gift"
      open
      .fields=${html`
        <cds-dropdown data-testid="gift-modal-example-list" name="list" title-text="Choose a list" label="Choose a list" size="sm">
          <cds-dropdown-item value="holiday">Holiday gifts</cds-dropdown-item>
        </cds-dropdown>
        <cds-link data-testid="gift-modal-example-create-list" href="#create-list" size="sm">
          Create a list ${iconLoader(Add16, { slot: "icon", "aria-hidden": "true" })}
        </cds-link>
        <cds-text-input data-testid="gift-modal-example-name" data-modal-primary-focus name="gift-name" label="Gift Name" placeholder="Add Name" size="sm"></cds-text-input>
        <cds-text-input data-testid="gift-modal-example-link" name="product-link" label="Product Link" placeholder="Insert link" size="sm" type="url"></cds-text-input>
        <cds-dropdown data-testid="gift-modal-example-recipient" name="recipient" title-text="Recipient" label="Choose recipient" size="sm">
          <cds-dropdown-item value="sam">Sam Rivera</cds-dropdown-item>
        </cds-dropdown>
        <cds-dropdown data-testid="gift-modal-example-occasion" name="occasion" title-text="Occasion" label="Choose Occasion" size="sm">
          <cds-dropdown-item value="birthday">Birthday</cds-dropdown-item>
        </cds-dropdown>
        <cds-date-picker data-testid="gift-modal-example-date" name="date" allow-input>
          <cds-date-picker-input kind="single" label-text="Date" placeholder="mm/dd/yyyy" size="sm" is-fluid></cds-date-picker-input>
        </cds-date-picker>
        <cds-dropdown data-testid="gift-modal-example-reminder" name="reminder" title-text="Set a reminder" label="No Reminder" size="sm">
          <cds-dropdown-item value="none">No Reminder</cds-dropdown-item>
          <cds-dropdown-item value="week">One week before</cds-dropdown-item>
        </cds-dropdown>
        <cds-radio-button-group data-testid="gift-modal-example-status" name="status" legend-text="Select a status" orientation="vertical" label-position="right">
          <cds-radio-button value="need-to-buy" label-text="Need to buy"></cds-radio-button>
          <cds-radio-button value="purchased" label-text="Purchased"></cds-radio-button>
        </cds-radio-button-group>
      `}
    ></gift-modal>
  `,
};

export const SubmitCustomForm = {
  parameters: carbonRadioAriaReadonly,
  args: { onItemSubmit: fn() },
  argTypes: { onItemSubmit: { table: { disable: true } } },
  render: ({ onItemSubmit }) => html`
    <gift-modal
      heading="Add Person"
      submit-label="Save Person"
      open
      @item-submit=${onItemSubmit}
      .fields=${html`
        <cds-text-input
          data-testid="gift-modal-custom-name-input"
          data-modal-primary-focus
          name="full-name"
          label="Full Name"
        ></cds-text-input>
        <cds-dropdown name="relationship" title-text="Relationship" label="Choose relationship">
          <cds-dropdown-item value="friend">Friend</cds-dropdown-item>
        </cds-dropdown>
        <cds-radio-button-group name="contact-method" legend-text="Contact method">
          <cds-radio-button value="email" label-text="Email"></cds-radio-button>
          <cds-radio-button value="phone" label-text="Phone"></cds-radio-button>
        </cds-radio-button-group>
      `}
    ></gift-modal>
  `,
  play: async ({ args, canvasElement, step }) => {
    const host = canvasElement.querySelector("gift-modal");
    const { named } = await renderedModal(host);
    const name = named("full-name");

    await step("Fill in the supplied field", async () => {
      await userEvent.type(await nativeInput(name), "Sam Rivera");
    });

    await step("Select dropdown and radio values", async () => {
      const dropdown = named("relationship");
      await userEvent.click(dropdown.shadowRoot.querySelector("[part='trigger-button']") ?? dropdown);
      await userEvent.click(dropdown.querySelector("cds-dropdown-item"));
      await userEvent.click(named("contact-method").querySelector('[value="email"]'));
    });

    await step("Submit the custom form", async () => {
      await clickButton(host.shadowRoot.querySelector('[data-testid="gift-modal-submit-button"]'));
      await waitFor(() => expect(args.onItemSubmit).toHaveBeenCalledTimes(1));
      const [{ detail }] = args.onItemSubmit.mock.calls[0];
      const data = new FormData(detail.form);
      expect(data.get("full-name")).toBe("Sam Rivera");
      expect(data.get("relationship")).toBe("friend");
      expect(data.get("contact-method")).toBe("email");
      detail.form.requestSubmit();
      expect(args.onItemSubmit).toHaveBeenCalledTimes(1);
      detail.complete();
      expect(host.open).toBe(true);
    });
  },
};
