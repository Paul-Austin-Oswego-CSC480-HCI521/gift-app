import { html } from "lit";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { renderedForm } from "../../../stories/helpers/shadow.js";
import { preferences } from "../../mocks/preferences.js";
import "./gift-full-preferences.js";
export default {
  title: "Custom Components/Full Preferences",
  args: { values: preferences, onSave: fn(), loading: false, saving: false, loadFailed: false, error: "" },
  argTypes: { onSave: { table: { disable: true } } },
  render: args => html`<gift-full-preferences .values=${args.values} ?loading=${args.loading} ?saving=${args.saving} .loadFailed=${args.loadFailed} .error=${args.error} @preferences-save=${args.onSave}></gift-full-preferences>`,
};
export const Default = {};
// WCAG 1.4.3 exempts inactive (disabled) components from contrast requirements, but axe can't tell
// that Carbon's disabled textarea counter label belongs to a disabled textarea. These states disable
// the form, and the dark accessibility run (npm run test:storybook:dark) checks color-contrast, so
// exempt only these stories. Happo's accessibility target ignores the a11y config, so they skip it.
const disabledContrastExempt = {
  a11y: { config: { rules: [{ id: "color-contrast", enabled: false }] } },
  happo: { targets: ["chrome-large"] },
};

export const Loading = { args: { loading: true }, parameters: disabledContrastExempt };
export const LoadError = {
  args: { loadFailed: true, error: "Check your connection and retry." },
  parameters: disabledContrastExempt,
};
export const Saving = { args: { saving: true }, parameters: disabledContrastExempt };
export const EditAndSave = {
  play: async ({ canvasElement, args, step }) => {
    const { host, root } = await renderedForm(canvasElement, "gift-full-preferences");
    await step("Enter colors freely", async () => {
      const colors = root.querySelector('cds-text-input[label="Favorite Colors"]').shadowRoot.querySelector("input");
      await userEvent.click(colors);
      await userEvent.keyboard("{Control>}a{/Control}{Backspace}");
      await userEvent.type(colors, "Teal and copper");
      expect(host.values["Favorite Colors"]).toBe("Teal and copper");
    });
    await step("Edit a prefilled preference and save", async () => {
      const likes = root.querySelector('cds-textarea[label="Likes"]');
      await likes.updateComplete;
      await userEvent.click(likes.shadowRoot.querySelector("textarea"));
      await userEvent.keyboard("{Control>}a{/Control}{Backspace}");
      await userEvent.type(likes.shadowRoot.querySelector("textarea"), "Books and puzzles");
      await userEvent.click(root.querySelector("cds-button").shadowRoot.querySelector("button"));
      await waitFor(() => expect(args.onSave).toHaveBeenCalled());
      expect(host.values.Likes).toBe("Books and puzzles");
      expect(args.onSave.mock.calls.at(-1)[0].detail["Favorite Colors"]).toBe("Teal and copper");
    });
  },
};
