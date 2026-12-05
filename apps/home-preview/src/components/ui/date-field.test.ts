import { describe, expect, it } from "vitest";
import {
  fromDateKey,
  fromTimeKey,
  isSavableDateKey,
  toDateKey,
  toTimeKey,
} from "./date-field";

describe("date field value keys", () => {
  it("keeps the local calendar day when converting a date key both ways", () => {
    const date = fromDateKey("2026-11-12");
    expect(date?.getDate()).toBe(12);
    expect(toDateKey(date)).toBe("2026-11-12");
  });

  it("round-trips a 24-hour time key", () => {
    expect(toTimeKey(fromTimeKey("14:05"))).toBe("14:05");
  });

  it("returns an empty key for an empty or invalid value", () => {
    expect(toDateKey(null)).toBe("");
    expect(toDateKey("not a date")).toBe("");
    expect(fromDateKey("")).toBeNull();
    expect(fromTimeKey("")).toBeNull();
  });

  it("does not turn a two-digit year into the 1900s (2026-12-05 QA-01)", () => {
    expect(fromDateKey("0020-12-15")?.getFullYear()).toBe(20);
  });

  it("only saves complete dates between 1970 and 2199", () => {
    expect(isSavableDateKey("2026-12-15")).toBe(true);
    expect(isSavableDateKey("0020-12-15")).toBe(false);
    expect(isSavableDateKey("1900-12-23")).toBe(false);
    expect(isSavableDateKey("2026-12")).toBe(false);
    expect(isSavableDateKey("")).toBe(false);
  });
});
