import { expect, it } from "vitest";
import { toGiftStatus, toStatusLabel } from "./gift-status.js";

it("maps UI labels to backend stages", () => {
  expect(toGiftStatus("Received")).toEqual({ stage: "purchased" });
  expect(toGiftStatus("Wanted")).toEqual({ stage: "updated" });
  expect(toGiftStatus(undefined)).toEqual({ stage: "updated" });
});

it("maps backend statuses back to UI labels", () => {
  for (const status of [{ stage: "purchased" }, { stage: "Gifted" }, "received", "Received"]) {
    expect(toStatusLabel(status)).toBe("Received");
  }
  for (const status of [{ stage: "updated" }, "Wanted", {}, null, undefined]) {
    expect(toStatusLabel(status)).toBe("Wanted");
  }
});
