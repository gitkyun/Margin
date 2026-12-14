import { describe, expect, it } from "vitest";
import {
  addDays,
  clockKey,
  dateKey,
  daysBetween,
  formatDate,
  formatDateTime,
  fromWallClock,
  relativeDay,
  todayKey,
  weekdayOf,
} from "@/lib/datetime";

// D24 예시: UTC 11월 17일 15:03은 한국 시간 11월 18일(수) 0:03
const LATE_UTC = "2026-11-17T15:03:00Z";

describe("날짜·시간 한 모듈(D24)", () => {
  it("기록 시각은 한국 시간 날짜로, 날짜만 있는 값은 그 날짜로 읽는다", () => {
    expect(dateKey(LATE_UTC)).toBe("2026-11-18");
    expect(dateKey("2026-11-17")).toBe("2026-11-17");
    expect(dateKey("not-a-date")).toBe("");
    expect(todayKey(new Date(LATE_UTC))).toBe("2026-11-18");
    expect(clockKey(LATE_UTC)).toBe("00:03");
  });

  it("같은 기록은 날짜 표기와 날짜·시각 표기가 같은 날을 가리킨다", () => {
    expect(formatDate(LATE_UTC)).toBe("11월 18일 (수)");
    expect(formatDate("2026-11-18")).toBe("11월 18일 (수)");
    expect(formatDateTime(LATE_UTC)).toMatch(
      /^(2026년 )?11월 18일 \(수\) 00:03$/,
    );
    expect(formatDate(undefined)).toBe("날짜 미정");
    expect(formatDate("not-a-date")).toBe("");
  });

  it("오늘·내일·지남은 한국 시간 오늘을 기준으로 센다", () => {
    const now = new Date(LATE_UTC);
    expect(relativeDay("2026-11-18", now)).toBe("오늘");
    expect(relativeDay("2026-11-19", now)).toBe("내일");
    expect(relativeDay("2026-11-21", now)).toBe("3일 뒤");
    expect(relativeDay("2026-11-16", now)).toBe("2일 지남");
    expect(relativeDay(LATE_UTC, now)).toBe("오늘");
  });

  it("날짜 계산은 달력으로만 해 달·해가 바뀌어도 밀리지 않는다", () => {
    expect(addDays("2026-11-30", 1)).toBe("2026-12-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(daysBetween("2026-12-30", "2027-01-02")).toBe(3);
    expect(daysBetween("2026-11-17", LATE_UTC)).toBe(1);
    expect(daysBetween("", "2026-11-17")).toBeNull();
    expect(weekdayOf("2026-11-18")).toBe(3);
  });

  it("사람이 고른 시각은 기기와 관계없이 한국 시간으로 읽는다", () => {
    expect(fromWallClock("2026-12-01T10:00")?.toISOString()).toBe(
      "2026-12-01T01:00:00.000Z",
    );
    expect(fromWallClock("2026-12-01T10:00:00Z")?.toISOString()).toBe(
      "2026-12-01T10:00:00.000Z",
    );
    expect(fromWallClock("내일 10시")).toBeNull();
  });
});
