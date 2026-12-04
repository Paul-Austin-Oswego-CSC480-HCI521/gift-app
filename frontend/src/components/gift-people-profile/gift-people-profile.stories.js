import { html } from "lit";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { clickButton, renderedForm, renderedModal } from "../../../stories/helpers/shadow.js";
import "./gift-people-profile.js";

const person = {
  id: 1,
  fullName: "Vanessa Maike",
  attributes: [],
  gifts: [{ id: 1, name: "Headphones", status: { stage: "updated" } }],
};

export default {
  title: "Custom Components/Person Profile",
  component: "gift-people-profile",
  render: ({ error, onDelete }) => html`
    <gift-people-profile
      .person=${person}
      .loading=${false}
      .error=${error}
      @person-delete=${onDelete}
    ></gift-people-profile>
  `,
  args: { error: "", onDelete: fn() },
  argTypes: { onDelete: { table: { disable: true } } },
};

export const Default = {};

export const RefreshFailed = {
  args: { error: "Could not load this person's profile. Please try again." },
};

export const DeletePerson = {
  play: async ({ canvasElement, args, step }) => {
    const { host, root } = await renderedForm(canvasElement, "gift-people-profile");
    await step("Delete asks for confirmation first", async () => {
      await clickButton(root.querySelector('[data-testid="people-profile-delete-button"]'));
      const { dialog } = await renderedModal(host);
      expect(dialog.textContent).toContain("Delete Vanessa Maike?");
      expect(args.onDelete).not.toHaveBeenCalled();
    });
    await step("Confirming emits person-delete", async () => {
      const { dialog, testid } = await renderedModal(host);
      await waitFor(() => expect(dialog).toBeVisible());
      await clickButton(testid("people-profile-delete-confirm-button"));
      await waitFor(() => expect(args.onDelete).toHaveBeenCalledTimes(1));
    });
  },
};
