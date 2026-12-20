// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  aiErrorMessage,
  rateLimitMessage,
  readRetryAfter,
} from "../src/lib/ai-errors";

// 2026-12-05 검수: 분당 요청 제한에 이번 달 한도가 95% 남았는데 "AI 사용 한도에 도달했어요"가 떠
// 이번 달 한도를 다 쓴 것처럼 읽혔다. 요청 제한과 월 한도 소진을 다른 문구로 보여 준다.
// 2026-12-20(D-PRD-29): 사용자 문구에서 '크레딧'을 쓰지 않고 '사용량'·'한도'로 말한다.

describe("AI 오류 문구", () => {
  it("분당 제한은 대기 시간과 함께, 이번 요청이 사용량에 들어가지 않았다고 알린다", () => {
    expect(rateLimitMessage(30)).toBe(
      "요청이 많아요. 30초 뒤에 다시 보낼 수 있어요. 이번 요청은 사용량에 들어가지 않았어요.",
    );
    expect(rateLimitMessage(90)).toBe(
      "요청이 많아요. 약 2분 뒤에 다시 보낼 수 있어요. 이번 요청은 사용량에 들어가지 않았어요.",
    );
    expect(rateLimitMessage()).toBe(
      "요청이 많아요. 잠시 뒤에 다시 보낼 수 있어요. 이번 요청은 사용량에 들어가지 않았어요.",
    );
  });

  it("RATE_LIMITED는 서버 문구('한도에 도달')를 쓰지 않는다", () => {
    const message = aiErrorMessage(
      "RATE_LIMITED",
      "AI 사용 한도에 도달했습니다. 잠시 뒤 다시 시도해 주세요.",
      60,
    );
    expect(message).not.toContain("한도");
    expect(message).toContain("1분 뒤");
  });

  it("월 한도 소진은 서버 문구를 '크레딧' 없이 한도 문구로 바꿔 보여 준다", () => {
    expect(
      aiErrorMessage(
        "CREDITS_EXHAUSTED",
        "남은 AI 크레딧이 부족합니다. 입력을 줄이거나 다음 지급일을 확인해 주세요.",
      ),
    ).toBe(
      "이번 달 AI 사용 한도가 모자라요. 입력을 줄이거나 설정 › 사용량에서 초기화 시각을 확인해 주세요.",
    );
  });

  it("대기 시간은 양의 정수 초만 읽는다", () => {
    expect(readRetryAfter(60)).toBe(60);
    expect(readRetryAfter("45")).toBe(45);
    expect(readRetryAfter(0)).toBeUndefined();
    expect(readRetryAfter("soon")).toBeUndefined();
    expect(readRetryAfter(null)).toBeUndefined();
    expect(readRetryAfter(99999)).toBe(3600);
  });
});

vi.mock("../src/lib/supabase", () => ({
  configured: true,
  supabase: null,
  assertConnected: () => ({
    auth: {
      getSession: async () => ({ data: { session: { access_token: "t" } } }),
    },
  }),
  friendlyError: (error: unknown) => String(error),
}));

describe("연구 도우미 요청이 분당 제한에 걸렸을 때", () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.resetModules();
  });
  afterEach(() => vi.unstubAllGlobals());

  it("서버가 준 retryAfter로 남은 시간을 보여 주고 오류 코드를 남긴다", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              error: {
                code: "RATE_LIMITED",
                message:
                  "AI 사용 한도에 도달했습니다. 잠시 뒤 다시 시도해 주세요.",
                retryAfter: 40,
              },
            }),
            { status: 429 },
          ),
      ),
    );
    const { executeAI } = await import("../src/lib/repository");
    const error = await executeAI({
      mode: "ask_research",
      researchId: "r1",
      question: "q",
      sourceText: "",
    } as never).catch((e) => e);
    expect(error.code).toBe("RATE_LIMITED");
    expect(error.message).toBe(
      "요청이 많아요. 40초 뒤에 다시 보낼 수 있어요. 이번 요청은 사용량에 들어가지 않았어요.",
    );
  });
});
