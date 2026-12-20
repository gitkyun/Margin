import { describe, expect, it } from "vitest";
import {
  barProgress,
  placeMarkers,
  spreadMarkers,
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

describe("spreadMarkers", () => {
  const px = (at: number[], width: number) => at.map((a) => Math.round(a * width));

  it("멀리 떨어진 표시는 그대로 두고, 폭을 모르면 손대지 않는다", () => {
    expect(px(spreadMarkers([0.1, 0.5, 0.9], 1000, 26), 1000)).toEqual([100, 500, 900]);
    expect(spreadMarkers([0.5, 0.5], 0, 26)).toEqual([0.5, 0.5]);
  });

  it("하루 차이로 겹치는 두 표시는 원래 가운데를 기준으로 누를 자리만큼 벌린다", () => {
    const [a, b] = spreadMarkers([0.5, 0.505], 1000, 26).map((v) => v * 1000);
    expect(b - a).toBeCloseTo(26);
    expect((a + b) / 2).toBeCloseTo(502.5);
  });

  it("셋 이상이 몰려도 날짜 순서를 지키고 입력 순서대로 돌려준다", () => {
    const out = px(spreadMarkers([0.51, 0.5, 0.52], 390, 40), 390);
    const sorted = [out[1], out[0], out[2]];
    expect(sorted[1] - sorted[0]).toBe(40);
    expect(sorted[2] - sorted[1]).toBe(40);
  });

  it("벌린 묶음이 앞 묶음과 다시 겹치면 하나로 합친다", () => {
    const out = px(spreadMarkers([0.1, 0.12, 0.15, 0.16], 300, 30), 300);
    for (let i = 1; i < out.length; i++) expect(out[i] - out[i - 1]).toBeGreaterThanOrEqual(30);
  });

  it("양 끝에서는 칸 안(edge)으로 들여 둔다", () => {
    expect(px(spreadMarkers([0, 1], 300, 40, 4), 300)).toEqual([4, 296]);
    const [a, b] = px(spreadMarkers([0.995, 1], 300, 40, 4), 300);
    expect([a, b]).toEqual([256, 296]);
  });
});

describe("placeMarkers", () => {
  it("셋까지는 벌려 놓고, 넷 이상 몰리면 원래 날짜들의 가운데에 한 자리로 묶는다", () => {
    const three = placeMarkers([0.5, 0.505, 0.51], 1000, 26);
    expect(three.map((slot) => slot.members)).toEqual([[0], [1], [2]]);
    const four = placeMarkers([0.5, 0.505, 0.51, 0.515, 0.9], 1000, 26);
    expect(four).toHaveLength(2);
    expect(four[0].members).toEqual([0, 1, 2, 3]);
    expect(four[0].at).toBeCloseTo(0.5075);
    expect(four[1]).toEqual({ members: [4], at: 0.9 });
  });

  it("좁은 칸에 여덟 개가 몰려도 칸 밖으로 넘치지 않는다", () => {
    const slots = placeMarkers(
      [0.4, 0.41, 0.42, 0.43, 0.44, 0.45, 0.46, 0.47],
      300,
      40,
      4,
    );
    expect(slots).toHaveLength(1);
    expect(slots[0].members).toHaveLength(8);
    expect(slots[0].at * 300).toBeGreaterThanOrEqual(4);
    expect(slots[0].at * 300).toBeLessThanOrEqual(296);
  });

  it("벌린 표시가 자기 날짜의 달 칸을 벗어나면 둘이라도 묶는다(좁은 달 칸)", () => {
    // 7달을 똑같이 나눈 칸. 0.56·0.565는 넷째 칸(0.4286~0.5714)의 끝 쪽.
    const cells = [0, 1, 2, 3, 4, 5, 6].map((i) => i / 7);
    // 324px, 표시 42px: 벌리면 뒤 것이 다섯째 칸으로 넘어간다 → 묶음.
    const narrow = placeMarkers([0.56, 0.565], 324, 42, 4, 3, cells);
    expect(narrow.map((slot) => slot.members)).toEqual([[0, 1]]);
    // 1000px, 표시 26px: 칸 안에 남으니 벌려 둔다.
    const wide = placeMarkers([0.5, 0.505], 1000, 26, 0, 3, cells);
    expect(wide.map((slot) => slot.members)).toEqual([[0], [1]]);
  });

  it("폭을 모르면 하나씩 원래 자리에 둔다", () => {
    expect(placeMarkers([0.2, 0.2], 0, 26)).toEqual([
      { members: [0], at: 0.2 },
      { members: [1], at: 0.2 },
    ]);
  });
});
