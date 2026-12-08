// Display-ready rows matching the Figma "Upcoming Dates" frame (5:25841), for stories and tests.
// The page builds the same shape from the API with buildDateRows() in
// components/gift-all-gifts/all-gifts-model.js.
const row = (id, daysUntil, person, giftName, name, category, dateLabel, purchaseDateLabel) => ({
  id,
  daysUntil,
  person,
  giftName,
  occasion: { name, dateLabel, category },
  status: purchaseDateLabel ? "purchased" : "planned",
  purchaseDateLabel,
  editLabel: `Edit ${giftName} for ${person}`,
});

export const allGifts = [
  row("mom-birthday", 5, "Mom", "Scarf", "Birthday", "birthday", "Mon, Oct 19, 2026", null),
  row("alex-anniversary", 10, "Alex Rivera", "Concert tickets", "Anniversary", "anniversary", "Sat, Oct 24, 2026", "Sat, Oct 10, 2026"),
  row("sam-halloween", 17, "Sam", "Costume", "Halloween", "halloween", "Sat, Oct 31, 2026", "Mon, Oct 12, 2026"),
  row("dad-birthday", 25, "Dad", "Fishing rod", "Birthday", "birthday", "Sun, Nov 8, 2026", "Thu, Oct 8, 2026"),
  row("lee-birthday", 43, "Lee Johnson", "Cookbook", "Birthday", "birthday", "Thu, Nov 26, 2026", "Mon, Oct 5, 2026"),
];
