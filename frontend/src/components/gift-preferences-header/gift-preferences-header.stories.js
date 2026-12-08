import { html } from "lit";
import { preferencesRecord } from "../../mocks/preferences.js";
import "./gift-preferences-header.js";

export default {
  title: "Custom Components/Preferences Header",
  component: "gift-preferences-header",
  render: ({ preferences, loading, error }) => html`<gift-preferences-header
    .preferences=${preferences} ?loading=${loading} .error=${error}></gift-preferences-header>`,
  args: { preferences: preferencesRecord, loading: false, error: "" },
};
export const Default = {};
export const NothingSaved = { args: { preferences: null } };
export const Loading = { args: { preferences: null, loading: true } };
export const LoadError = { args: { preferences: null, error: "Check your connection and reload the page." } };
