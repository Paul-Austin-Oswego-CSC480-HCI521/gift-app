import { html } from "lit";
import "./gift-theme-switcher.js";
import "../../../styles/page-templates.css";

// The Sun / moon / auto control at the bottom of the side nav. A composition of Carbon's
// cds-content-switcher. Choosing an option changes the app's theme and is remembered; Light is the default and "Auto"
// follows the OS setting. In Storybook the Theme toolbar controls the story's theme instead, so
// this story only shows the control itself.
export default {
  title: "Custom Components/Theme Switcher",
  render: () => html`<div class="page-sidenav-footer" style="inline-size: 12rem;"><gift-theme-switcher></gift-theme-switcher></div>`,
};

export const Default = {};
