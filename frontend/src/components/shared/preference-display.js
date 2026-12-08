// How preference values are shown, shared by the person profile and the My Wish List header.
// `source` is either a person (with `preferences` / `attributes`) or a preferences record.
import { html, css } from "lit";

const normalize = (value) =>
  String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

// Favorite color swatches: the text is split on "," ";" or "|", and each part gets a circle if it
// is a name listed here or a 3 or 6 digit hex code. See docs/person-preferences.md.
const COLOR_NAMES = {
  red: "#e53935",
  orange: "#fb8c00",
  yellow: "#fdd835",
  green: "#43a047",
  blue: "#1e88e5",
  purple: "#8e24aa",
  pink: "#ec407a",
  black: "#212121",
  white: "#ffffff",
  gray: "#9e9e9e",
  grey: "#9e9e9e",
  brown: "#795548",
  teal: "#00897b",
  navy: "#1a237e",
  gold: "#d4af37",
  silver: "#b0bec5",
  beige: "#d6c6a5",
  maroon: "#800000",
};

function displayValue(value) {
  if (value == null || value === "") {
    return "Not provided";
  }

  if (Array.isArray(value)) {
    const parts = value
      .map(displayValue)
      .filter((part) => part !== "Not provided");

    return parts.length ? parts.join(", ") : "Not provided";
  }

  if (typeof value === "object") {
    return displayValue(
      value.value ?? value.label ?? value.name ?? value.text
    );
  }

  return String(value).trim() || "Not provided";
}

const SIZE_FIELDS = [
  ["Shirt", "shirtSize"],
  ["Pants", "pantSize"],
  ["Shoe", "shoeSize"],
  ["Jacket", "jacketSize"],
  ["Dress", "dressSize"],
  ["Ring", "ringSize"],
];

function colorTokens(value) {
  if (value == null) return [];

  if (Array.isArray(value)) {
    return value.flatMap(colorTokens);
  }

  if (typeof value === "object") {
    return colorTokens(
      value.value ?? value.label ?? value.name
    );
  }

  return String(value)
    .split(/[,;|]/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function validColor(token) {
  const lower = token.toLowerCase().trim();

  if (Object.prototype.hasOwnProperty.call(COLOR_NAMES, lower)) {
    return COLOR_NAMES[lower];
  }

  return /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(lower)
    ? lower
    : null;
}

export function preferenceValue(source, ...keys) {
  const record = source ?? {};
  const objects = [record, record.preferences].filter(
    (object) => object && typeof object === "object"
  );

  for (const object of objects) {
    for (const [name, value] of Object.entries(object)) {
      if (
        keys.some((key) => normalize(key) === normalize(name)) &&
        value != null &&
        value !== ""
      ) {
        return value;
      }
    }
  }

  const attributes = Array.isArray(record.attributes) ? record.attributes : [];

  for (const attribute of attributes) {
    const name =
      attribute.attribute_name ??
      attribute.attributeName ??
      attribute.name ??
      attribute.key;

    if (keys.some((key) => normalize(key) === normalize(name))) {
      const value = attribute.value ?? attribute.attributeValue ?? attribute.values;
      if (value != null && value !== "") return value;
    }
  }

  return null;
}

export const preferenceText = (source, ...keys) => displayValue(preferenceValue(source, ...keys));

export function sizesText(source) {
  const parts = SIZE_FIELDS.map(([label, key]) => {
    const value = preferenceText(source, key);
    return value === "Not provided" ? null : `${label}: ${value}`;
  }).filter(Boolean);

  return parts.length ? parts.join(", ") : preferenceText(source, "sizes", "size", "clothingSize");
}

export function renderColors(source) {
  const colors = colorTokens(
    preferenceValue(source, "favoriteColors", "favorite colors", "favoriteColor", "colors", "color")
  );

  if (!colors.length) return html`<p>Not provided</p>`;

  return html`
    <div class="colors">
      ${colors.map((color) => {
        const swatch = validColor(color);
        return html`
          <span class="color-item">
            ${swatch
              ? html`<span class="swatch" style=${`background-color: ${swatch}`} role="img" aria-label=${color}></span>`
              : ""}
            <span class="color-name">${color}</span>
          </span>
        `;
      })}
    </div>
  `;
}

export const colorStyles = css`
    .colors {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .color-item {
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
    }

    .swatch {
      display: inline-block;
      width: 1.4rem;
      height: 1.4rem;
      border-radius: 50%;
      border: 1px solid #777;
      flex: none;
    }

    .color-name {
      font-size: 0.8rem;
    }
`;
