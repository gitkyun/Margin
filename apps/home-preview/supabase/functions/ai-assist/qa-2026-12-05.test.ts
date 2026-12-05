import { describe, expect, it } from "vitest";
import {
  buildSystemPrompt,
  buildUserPayload,
  kstToday,
  type PromptMode,
} from "./prompts";
import {
  normalizeOrganize,
  organizeSchema,
  retryAfterSeconds,
} from "./validation";

// 2026-12-05 통합 검수(연구 도우미 묶음)의 서버 쪽 회귀 테스트. 실제 모델은 부르지 않습니다.

describe("오늘 날짜(한국 시간)를 모델에 보낸다", () => {
  it("UTC 저녁은 한국의 다음 날이고, 이번 주는 월~일이다", () => {
    // 2026-12-05(토) 15:30 UTC = 2026-12-06(일) 00:30 KST
    expect(kstToday(new Date("2026-12-05T15:30:00Z"))).toEqual({
      date: "2026-12-06",
      weekday: "일요일",
      weekStart: "2026-11-30",
      weekEnd: "2026-12-06",
    });
    // 2026-12-07(월) 00:10 KST
    expect(kstToday(new Date("2026-12-06T15:10:00Z"))).toMatchObject({
      date: "2026-12-07",
      weekday: "월요일",
      weekStart: "2026-12-07",
      weekEnd: "2026-12-13",
    });
  });

  it("연구 대화 지침이 today로 '이번 주'를 계산하게 하고, 질문 바로 앞에 today를 넣는다", () => {
    const today = kstToday(new Date("2026-12-05T03:00:00Z"));
    const prompt = buildSystemPrompt({ mode: "ask_research" });
    expect(prompt).toContain("today는 한국 시간");
    expect(prompt).toContain("이번 주");
    expect(prompt).toContain("오늘 날짜를 모른다고 말하지 않는다");
    const payload = buildUserPayload({
      mode: "ask_research",
      sourceText: "[근거 1] 할 일 · 표 고치기\n기한: 2026-12-04",
      question: "이번 주에 끝낼 일",
      history: [],
      today,
    });
    const parsed = JSON.parse(payload);
    expect(parsed.today).toEqual({
      date: "2026-12-05",
      weekday: "토요일",
      weekStart: "2026-11-30",
      weekEnd: "2026-12-06",
    });
    // 캐시가 맞도록 바뀌는 값(today)은 이번 질문 바로 앞에 둡니다.
    expect(Object.keys(parsed).slice(-2)).toEqual(["today", "question"]);
  });

  it("날짜를 다루지 않는 작업에는 today 규칙과 값을 넣지 않는다", () => {
    const today = kstToday(new Date("2026-12-05T03:00:00Z"));
    for (const mode of [
      "inline_edit",
      "continue_writing",
      "translate_paper",
    ] as PromptMode[]) {
      expect(buildSystemPrompt({ mode })).not.toContain("today는 한국 시간");
      expect(
        JSON.parse(buildUserPayload({ mode, sourceText: "x", today })).today,
      ).toBeUndefined();
    }
    expect(buildSystemPrompt({ mode: "organize_meeting" })).toContain(
      "today는 한국 시간",
    );
  });
});

describe("미팅 정리: 애매하면 학생에게 확인(QA-35)", () => {
  it("지침이 애매한 후보에 needsConfirmation·confirmNote를 쓰게 한다", () => {
    const prompt = buildSystemPrompt({ mode: "organize_meeting" });
    expect(prompt).toContain("needsConfirmation을 true로");
    expect(prompt).toContain("confirmNote");
    expect(prompt).toContain("단정하지 않는다");
  });

  it("응답 스키마에 확인 필요 표시가 있다(필수는 아님)", () => {
    const item = organizeSchema.properties.candidates.items;
    expect(item.properties.needsConfirmation).toEqual({ type: "BOOLEAN" });
    expect(item.properties.confirmNote).toEqual({ type: "STRING" });
    expect(item.required).not.toContain("needsConfirmation");
    expect(item.properties.category.enum).toEqual([
      "summary",
      "feedback",
      "decision",
      "question",
      "task",
    ]);
  });

  it("확인 필요 표시는 true일 때만 남기고 확인할 점은 길이를 자른다", () => {
    const { candidates } = normalizeOrganize(
      {
        candidates: [
          {
            title: "표 다시 그리기",
            category: "task",
            body: "표를 다시",
            sourceQuote: "표를 다시 그려",
            needsConfirmation: true,
            confirmNote: "누가 할 일인지 확인해 주세요." + "가".repeat(400),
          },
          {
            title: "기준 보완",
            category: "feedback",
            body: "기준",
            sourceQuote: "비교 기준",
            needsConfirmation: "yes",
            confirmNote: "무시",
          },
          {
            title: "범위 결정",
            category: "decision",
            body: "범위",
            sourceQuote: "범위를 좁히기로",
            needsConfirmation: false,
          },
        ],
      },
      [
        {
          kind: "memo",
          id: "44444444-4444-4444-8444-444444444444",
          text: "비교 기준을 보완하고 표를 다시 그려 보기. 범위를 좁히기로 함.",
        },
      ],
    );
    expect(candidates[0]).toMatchObject({
      title: "표 다시 그리기",
      needsConfirmation: true,
    });
    expect(candidates[0].confirmNote?.startsWith("누가 할 일인지")).toBe(true);
    expect(candidates[0].confirmNote!.length).toBeLessThanOrEqual(300);
    expect(candidates[1].needsConfirmation).toBeUndefined();
    expect(candidates[1].confirmNote).toBeUndefined();
    expect(candidates[2].needsConfirmation).toBeUndefined();
  });
});

describe("분당 요청 제한의 대기 시간(Retry-After)", () => {
  it("초와 HTTP 날짜를 읽고 모르는 값은 버린다", () => {
    const now = Date.parse("2026-12-05T00:00:00Z");
    expect(retryAfterSeconds("30", now)).toBe(30);
    expect(retryAfterSeconds("Sat, 05 Dec 2026 00:01:30 GMT", now)).toBe(90);
    expect(retryAfterSeconds("99999", now)).toBe(3600);
    expect(retryAfterSeconds("0", now)).toBeUndefined();
    expect(retryAfterSeconds("soon", now)).toBeUndefined();
    expect(retryAfterSeconds(null, now)).toBeUndefined();
  });
});
