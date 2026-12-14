import { describe, expect, it } from "vitest";
import {
  POLL_EMAIL_LIMIT,
  POLL_OPTION_LIMIT,
  validatePollDraft,
} from "./meeting-poll";

describe("validatePollDraft (POL-01)", () => {
  it("종료 시각이 시작 시각보다 이르거나 같으면 해당 후보 칸에 오류를 반환한다", () => {
    const result = validatePollDraft({
      title: "제6차 논문 지도",
      emails: "professor@margin.com",
      options: [
        { id: "slot-1", start: "2026-12-03T14:00", end: "2026-12-03T13:00" },
        { id: "slot-2", start: "2026-12-04T10:00", end: "2026-12-04T11:00" },
      ],
    });
    expect(result.valid).toBe(false);
    expect(result.slotErrors["slot-1"]).toContain("종료 시각");
    expect(result.slotErrors["slot-2"]).toBeUndefined();
  });

  it("이메일 20개 초과와 잘못된 이메일 형식을 거부한다", () => {
    const tooMany = Array.from(
      { length: POLL_EMAIL_LIMIT + 1 },
      (_, i) => `user${i}@margin.com`,
    ).join(", ");
    const over = validatePollDraft({
      title: "정기 미팅",
      emails: tooMany,
      options: [
        { id: "slot-1", start: "2026-12-03T10:00", end: "2026-12-03T11:00" },
      ],
    });
    expect(over.valid).toBe(false);
    expect(over.emailError).toContain("20");

    const invalid = validatePollDraft({
      title: "정기 미팅",
      emails: "not-an-email",
      options: [
        { id: "slot-1", start: "2026-12-03T10:00", end: "2026-12-03T11:00" },
      ],
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.emailError).toContain("not-an-email");
  });

  it("정상 후보와 참석자를 ISO 문자열과 중복 제거된 이메일로 반환한다", () => {
    const result = validatePollDraft({
      title: "  제7차 논문 지도 ",
      emails: "professor@margin.com, student@margin.com, professor@margin.com",
      options: Array.from({ length: POLL_OPTION_LIMIT }, (_, i) => ({
        id: `slot-${i + 1}`,
        start: `2026-12-${String(i + 1).padStart(2, "0")}T10:00`,
        end: `2026-12-${String(i + 1).padStart(2, "0")}T11:00`,
      })),
    });
    expect(result.valid).toBe(true);
    expect(result.parsedEmails).toEqual([
      "professor@margin.com",
      "student@margin.com",
    ]);
    expect(result.parsedOptions).toHaveLength(POLL_OPTION_LIMIT);
    // 고른 시각은 기기 시간대와 관계없이 한국 시간(D24): 12월 1일 10:00 → UTC 01:00
    expect(result.parsedOptions[0]).toMatchObject({
      start: "2026-12-01T01:00:00.000Z",
      end: "2026-12-01T02:00:00.000Z",
    });
  });
});
