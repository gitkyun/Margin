import { describe, expect, it } from "vitest";
import {
  barProgress,
  compactMonthStep,
  roadmapLayout,
} from "./roadmap-timeline";

const bar = (
  id: string,
  startDate: string,
  endDate: string,
  tone: "planned" | "active" | "done" = "planned",
) => ({ id, title: id, startDate, endDate, tone });

describe("roadmapLayout", () => {
  it("returns nothing when no bar or marker has usable dates", () => {
    expect(
      roadmapLayout(
        [bar("뒤집힘", "2026-12-01", "2026-11-01")],
        [{ id: "m", label: "날짜 없음", date: "" }],
        "2026-12-20",
      ),
    ).toBeNull();
  });

  it("puts markers on their phase row and the rest on the top goal row, by date", () => {
    const layout = roadmapLayout(
      [bar("설계", "2026-11-10", "2027-01-15", "active")],
      [
        { id: "b", label: "파일럿", date: "2027-01-08", rowId: "설계" },
        { id: "a", label: "IRB", date: "2026-12-12", rowId: "설계" },
        { id: "c", label: "설문", date: "2026-12-28" },
        { id: "d", label: "다른 단계", date: "2026-12-01", rowId: "없는 단계" },
      ],
      "2026-12-20",
    )!;
    expect(layout.rows[0].markers.map((p) => p.marker.id)).toEqual(["a", "b"]);
    expect(layout.loose.map((p) => p.marker.id)).toEqual(["d", "c"]);
  });

  it("flags only unfinished past markers as overdue and counts days from today", () => {
    const layout = roadmapLayout(
      [],
      [
        { id: "late", label: "밀림", date: "2026-12-12" },
        { id: "done", label: "끝남", date: "2026-12-10", done: true },
        { id: "next", label: "다음", date: "2026-12-23" },
      ],
      "2026-12-20",
    )!;
    expect(layout.loose.map((p) => [p.marker.id, p.days, p.overdue])).toEqual([
      ["done", -10, false],
      ["late", -8, true],
      ["next", 3, false],
    ]);
  });

  it("places bars, today and markers on the same month scale", () => {
    const layout = roadmapLayout(
      [
        bar("가", "2026-11-01", "2026-11-30"),
        bar("나", "2026-12-01", "2026-12-31"),
      ],
      [{ id: "m", label: "목표", date: "2026-12-01", rowId: "나" }],
      "2026-11-16",
    )!;
    expect(layout.months.map((m) => [m.key, m.start])).toEqual([
      ["2026-11", 0],
      ["2026-12", 30 / 61],
    ]);
    expect(layout.rows[0].left).toBe(0);
    expect(layout.rows[0].width).toBeCloseTo(30 / 61);
    expect(layout.rows[1].markers[0].at).toBeCloseTo(30.5 / 61);
    expect(layout.today).toBeCloseTo(15.5 / 61);
  });

  it("hides today when it falls outside the shown months", () => {
    const layout = roadmapLayout(
      [bar("가", "2027-02-01", "2027-03-31")],
      [],
      "2026-12-20",
    )!;
    expect(layout.today).toBeNull();
  });

  it("shows the year on the first month and on January", () => {
    const layout = roadmapLayout(
      [bar("가", "2026-11-01", "2027-02-01")],
      [],
      "2026-12-20",
    )!;
    expect(layout.months.map((m) => [m.key, m.showYear])).toEqual([
      ["2026-11", true],
      ["2026-12", false],
      ["2027-01", true],
      ["2027-02", false],
    ]);
  });

  it("thins month names on narrow screens from January so January always shows", () => {
    const layout = roadmapLayout(
      [bar("가", "2026-09-01", "2027-06-30")],
      [],
      "2026-12-20",
    )!;
    expect(layout.months.filter((m) => m.compact).map((m) => m.key)).toEqual([
      "2026-09",
      "2026-11",
      "2027-01",
      "2027-03",
      "2027-05",
    ]);
  });
});

describe("compactMonthStep", () => {
  it("keeps about six month names or fewer", () => {
    expect([3, 6, 7, 12, 13, 18, 24, 40].map(compactMonthStep)).toEqual([
      1, 1, 2, 2, 3, 3, 6, 12,
    ]);
  });
});

describe("barProgress", () => {
  it("is 0 before the start, 1 after the end and counts to the middle of today", () => {
    expect(barProgress("2026-12-01", "2026-12-10", "2026-11-30")).toBe(0);
    expect(barProgress("2026-12-01", "2026-12-10", "2026-12-11")).toBe(1);
    expect(barProgress("2026-12-01", "2026-12-10", "2026-12-05")).toBeCloseTo(
      4.5 / 10,
    );
  });
});
