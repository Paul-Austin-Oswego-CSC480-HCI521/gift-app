// Turns the API's people-with-gifts into the display rows <gift-dates-table> renders, and the
// numbers on the three metric tiles. Pure functions, so they are tested without a browser.
const DAY_MS = 24 * 60 * 60 * 1000;
export const SOON_DAYS = 30;

// Date-only strings (2026-10-23) parse as UTC and can show up a day early locally, so pin them to
// local midnight.
export function toDate(value) {
  if (!value) return null;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

// "Mon, Oct 19, 2026", matching the Figma date entries.
export function formatDateLabel(date) {
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// The API has no occasion category, so it is read from the occasion name.
export function categoryFor(name = "") {
  if (/birthday/i.test(name)) return "birthday";
  if (/anniversary/i.test(name)) return "anniversary";
  if (/halloween/i.test(name)) return "halloween";
  if (/christmas|thanksgiving|easter|new year|valentine|holiday|hanukkah|diwali/i.test(name)) {
    return "holiday";
  }
  return "other";
}

// One row per gift, whatever its date: upcoming first (soonest first), then past (most recent
// first), then gifts with no date.
export function buildDateRows(people = [], today = new Date()) {
  const start = new Date(today);
  start.setHours(0, 0, 0, 0);
  const rows = [];

  for (const person of people) {
    (person.gifts ?? []).forEach((gift, index) => {
      const date = toDate(gift.occasion?.date);
      const name = gift.occasion?.name || "Occasion";
      const purchased = gift.status?.stage === "purchased";
      const purchasedOn = purchased ? toDate(gift.purchaseDate) : null;
      const giftName = gift.name || "Unnamed gift";

      rows.push({
        id: `${person.id ?? person.fullName}|${gift.id ?? index}`,
        daysUntil: date ? Math.round((date - start) / DAY_MS) : null,
        person: person.fullName,
        giftName,
        occasion: { name, dateLabel: date ? formatDateLabel(date) : "No date", category: categoryFor(name) },
        status: purchased ? "purchased" : "planned",
        purchaseDateLabel: purchasedOn ? formatDateLabel(purchasedOn) : null,
        editLabel: `Edit ${giftName} for ${person.fullName}`,
      });
    });
  }

  const group = (row) => (row.daysUntil === null ? 2 : row.daysUntil >= 0 ? 0 : 1);
  return rows.sort(
    (a, b) =>
      group(a) - group(b) ||
      (group(a) === 1 ? b.daysUntil - a.daysUntil : a.daysUntil - b.daysUntil)
  );
}

// The three metric tiles.
export function summarize(rows = []) {
  const soon = rows.filter(
    (row) => row.daysUntil !== null && row.daysUntil >= 0 && row.daysUntil <= SOON_DAYS
  );

  return {
    soon: soon.length,
    toBuy: rows.filter((row) => row.status !== "purchased").length,
    undated: rows.filter((row) => row.daysUntil === null).length,
  };
}

// The stored person and gift behind a row id ("<personId>|<giftId>"), or null. Only real ids match:
// buildDateRows falls back to a name or position, which the API cannot update.
export function findGift(people = [], rowId) {
  for (const person of people) {
    const gift = (person.gifts ?? []).find(
      (item) => person.id != null && item.id != null && `${person.id}|${item.id}` === rowId
    );
    if (gift) return { person, gift };
  }
  return null;
}

// The Edit Gift status radio for a stored gift, matching what its row shows.
export function statusChoice(gift) {
  return gift?.status?.stage === "purchased" ? "purchased" : "need-to-buy";
}

// The body for PUT /user/{uid}/gift/{gid}. The API replaces the whole gift, so this starts from the
// stored one and changes only what was edited.
export function buildGiftUpdate(gift, { name, occasionName, status }) {
  const update = { ...gift };

  if (name !== (gift.name ?? "").trim()) update.name = name;

  if (status !== statusChoice(gift)) {
    update.status = { ...gift.status, stage: status === "purchased" ? "purchased" : "updated" };
  }

  if (occasionName !== (gift.occasion?.name ?? "").trim()) {
    if (occasionName) update.occasion = { ...gift.occasion, name: occasionName };
    // A cleared name keeps a stored date; with no date there is nothing left to keep.
    else if (gift.occasion?.date) update.occasion = { ...gift.occasion, name: null };
    else delete update.occasion;
  }

  return update;
}

// The success message after a gift is saved, shared by All Gifts and the Dashboard.
export function giftUpdatedMessage(giftName, personName, markedPurchased) {
  return `"${giftName}" for ${personName} was updated${markedPurchased ? " as Purchased" : ""}.`;
}
