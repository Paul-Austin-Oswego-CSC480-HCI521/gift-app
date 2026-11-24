import { defineConfig } from "happo";

// CI captures the static screenshots only. The accessibility target is run by hand, on demand
// (npm run happo:a11y sets HAPPO_A11Y=1), so it doesn't spend the shared screenshot quota on every
// PR. Accessibility is still checked in CI by the Storybook axe tests (test:storybook /
// test:storybook:dark) and the e2e contrast checks.
const accessibilityOnly = process.env.HAPPO_A11Y === "1";

export default defineConfig({
  apiKey: process.env.HAPPO_API_KEY,
  apiSecret: process.env.HAPPO_API_SECRET,
  project: "default",
  integration: {
    type: "storybook",
    // Not tracked in screenshots. The theme switcher is a control, not a visual state. Happo always
    // renders the default light theme, so the Storybook Theme toolbar never changes snapshots.
    skip: [{ component: "Custom Components/Theme Switcher" }],
  },
  targets: accessibilityOnly
    ? {
        accessibility: {
          type: "accessibility",
          viewport: "1024x768",
        },
      }
    : {
        "chrome-large": {
          type: "chrome",
          viewport: "1200x900",
        },
      },
});
