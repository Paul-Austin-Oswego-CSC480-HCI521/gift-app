import { describe, expect, it } from "vitest";
import {
  buildDateRows,
  buildGiftUpdate,
  categoryFor,
  findGift,
  statusChoice,
  summarize,
} from "./all-gifts-model.js";

const today = new Date("2026-10-14T12:00:00");
const gift = (name, date, stage = "updated", purchaseDate = null) => ({
  name,
  occasion: { name: "Birthday", date },
  status: { stage },
  purchaseDate,
});

describe("buildDateRows", () => {
  it("makes one row per gift with its name, status and purchase date", () => {
    const rows = buildDateRows(
      [
        { fullName: "Dad", gifts: [gift("Tie", "2026-11-08", "purchased", "2026-10-08")] },
        { fullName: "Mom", gifts: [gift("Scarf", "2026-10-19"), gift("Book", "2026-10-19")] },
      ],
      today
    );

    expect(rows.map((r) => [r.person, r.giftName, r.daysUntil])).toEqual([
      ["Mom", "Scarf", 5],
      ["Mom", "Book", 5],
      ["Dad", "Tie", 25],
    ]);
    expect(rows[0]).toMatchObject({
      status: "planned",
      editLabel: "Edit Scarf for Mom",
      occasion: { name: "Birthday", dateLabel: "Mon, Oct 19, 2026", category: "birthday" },
    });
    expect(rows[2]).toMatchObject({ status: "purchased", purchaseDateLabel: "Thu, Oct 8, 2026" });
    expect(new Set(rows.map((r) => r.id)).size).toBe(3);
  });

  it("keeps past and undated gifts: upcoming, then most recent past, then no date", () => {
    const rows = buildDateRows(
      [
        {
          fullName: "Mom",
          gifts: [
            { name: "Idea", status: {} },
            gift("Long ago", "2026-09-01"),
            gift("Soon", "2026-10-20"),
            gift("Recent", "2026-10-01"),
          ],
        },
      ],
      today
    );

    expect(rows.map((r) => [r.giftName, r.daysUntil])).toEqual([
      ["Soon", 6],
      ["Recent", -13],
      ["Long ago", -43],
      ["Idea", null],
    ]);
    expect(rows[3].occasion.dateLabel).toBe("No date");
  });
});

describe("summarize", () => {
  it("counts gifts in the next 30 days, left to buy and without a date", () => {
    const row = (daysUntil, status = "planned") => ({ daysUntil, status });

    expect(
      summarize([row(0), row(30, "purchased"), row(31), row(-1), row(null)])
    ).toEqual({ soon: 2, toBuy: 4, undated: 1 });
  });
});

describe("categoryFor", () => {
  it("reads the category from the occasion name", () => {
    expect(categoryFor("Mom's Birthday")).toBe("birthday");
    expect(categoryFor("Christmas")).toBe("holiday");
    expect(categoryFor("Graduation")).toBe("other");
  });
});

describe("findGift", () => {
  const people = [{ id: 1, fullName: "Mom", gifts: [{ id: 7, name: "Scarf" }, { name: "No id" }] }];

  it("returns the stored person and gift behind a row id", () => {
    expect(findGift(people, "1|7")).toEqual({ person: people[0], gift: people[0].gifts[0] });
  });

  it("does not match unknown ids or the position used for a gift without an id", () => {
    expect(findGift(people, "1|99")).toBeNull();
    expect(findGift(people, "1|1")).toBeNull();
  });
});

describe("buildGiftUpdate", () => {
  const stored = {
    id: 7,
    name: "Scarf",
    type: "clothing",
    status: { id: 3, stage: "gifted" },
    occasion: { id: 5, name: "Birthday", date: "2027-01-15" },
    purchaseDate: "2026-12-01",
    price: 25.5,
  };
  const unchanged = { name: "Scarf", occasionName: "Birthday", status: "need-to-buy" };

  it("sends the stored gift as it was when nothing was edited", () => {
    expect(buildGiftUpdate(stored, unchanged)).toEqual(stored);
  });

  it("changes only the edited values and keeps the status and occasion ids", () => {
    expect(
      buildGiftUpdate(stored, { name: "Hat", occasionName: "Holiday", status: "purchased" })
    ).toEqual({
      ...stored,
      name: "Hat",
      status: { id: 3, stage: "purchased" },
      occasion: { id: 5, name: "Holiday", date: "2027-01-15" },
    });
    expect(stored.name).toBe("Scarf");
  });

  it("marks a purchased gift as still to buy", () => {
    const purchased = { ...stored, status: { id: 3, stage: "purchased" } };
    expect(statusChoice(purchased)).toBe("purchased");
    expect(buildGiftUpdate(purchased, unchanged).status).toEqual({ id: 3, stage: "updated" });
  });

  it("keeps a stored date when the occasion name is cleared", () => {
    expect(buildGiftUpdate(stored, { ...unchanged, occasionName: "" }).occasion).toEqual({
      id: 5,
      name: null,
      date: "2027-01-15",
    });
  });

  it("drops an occasion with no date when its name is cleared", () => {
    const undated = { ...stored, occasion: { id: 5, name: "Birthday" } };
    expect(buildGiftUpdate(undated, { ...unchanged, occasionName: "" })).not.toHaveProperty("occasion");
  });

  it("adds a status and occasion to a gift that has neither only when they are edited", () => {
    const bare = { id: 8, name: "Idea" };
    const edits = { name: "Idea", occasionName: "", status: "need-to-buy" };

    expect(buildGiftUpdate(bare, edits)).toEqual(bare);
    expect(buildGiftUpdate(bare, { ...edits, occasionName: "Holiday", status: "purchased" })).toEqual({
      ...bare,
      status: { stage: "purchased" },
      occasion: { name: "Holiday" },
    });
  });
});
