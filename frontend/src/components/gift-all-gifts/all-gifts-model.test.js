import { describe, expect, it } from "vitest";
import { buildDateRows, categoryFor, summarize } from "./all-gifts-model.js";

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
