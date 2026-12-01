import { describe, expect, it } from "vitest";
import {
  attemptTimeoutFor,
  effectiveThinking,
  maxOutputFor,
  MODEL_BUDGET_MS,
  serverTiming,
  shouldRetry,
  stageClock,
  thinkingLevel,
} from "./tuning";

describe("생각 단계별 출력 상한", () => {
  it("minimal·low·medium·high·xhigh 각각에 맞는 출력 상한을 쓴다", () => {
    expect(maxOutputFor("ask_research", "minimal")).toBe(6144);
    expect(maxOutputFor("ask_research", "low")).toBe(8192);
    expect(maxOutputFor("ask_research", "medium")).toBe(16384);
    expect(maxOutputFor("ask_research", "high")).toBe(32768);
    expect(maxOutputFor("ask_research", "xhigh")).toBe(49152);
  });
  it("이어쓰기·부분 수정은 최대 low 상한을 쓰고 minimal은 그대로 지킨다", () => {
    expect(maxOutputFor("continue_writing", "minimal")).toBe(2048);
    expect(maxOutputFor("continue_writing", "low")).toBe(4096);
    expect(maxOutputFor("inline_edit", "high")).toBe(4096);
    expect(maxOutputFor("inline_edit", "xhigh")).toBe(4096);
  });
  it("생각 단계를 보내지 않으면 모델 기본값(high)으로 보고 minimal과 xhigh를 구분한다", () => {
    expect(thinkingLevel(undefined)).toBe("high");
    expect(thinkingLevel("minimal")).toBe("minimal");
    expect(thinkingLevel("xhigh")).toBe("xhigh");
    expect(maxOutputFor("ask_research", undefined)).toBe(32768);
  });
});

describe("작업별·모델별 Thinking 보정 (effectiveThinking)", () => {
  it("원고 검토·로드맵·피드백 점검은 최소 medium으로 보장해 품질을 지킨다", () => {
    expect(effectiveThinking("review_writing", "minimal")).toBe("medium");
    expect(effectiveThinking("review_writing", "low")).toBe("medium");
    expect(effectiveThinking("review_writing", "medium")).toBe("medium");
    expect(effectiveThinking("review_writing", "xhigh")).toBe("xhigh");
    expect(effectiveThinking("propose_roadmap", "low")).toBe("medium");
    expect(effectiveThinking("check_feedback", "low")).toBe("medium");
  });
  it("이어쓰기와 인라인 수정은 최대 low로 제한해 속도를 지킨다", () => {
    expect(effectiveThinking("continue_writing", "xhigh")).toBe("low");
    expect(effectiveThinking("continue_writing", "high")).toBe("low");
    expect(effectiveThinking("continue_writing", "medium")).toBe("low");
    expect(effectiveThinking("continue_writing", "low")).toBe("low");
    expect(effectiveThinking("continue_writing", "minimal")).toBe("minimal");
    expect(effectiveThinking("inline_edit", "high")).toBe("low");
  });
  it("모델이 지원하지 않는 effort는 가장 가까운 지원 단계로 맞춘다", () => {
    expect(
      effectiveThinking("ask_research", "xhigh", ["low", "medium", "high"]),
    ).toBe("high");
    expect(
      effectiveThinking("ask_research", "minimal", [
        "low",
        "medium",
        "high",
        "xhigh",
      ]),
    ).toBe("low");
  });
  it("미디어 추출 작업은 기본 low, 최대 medium으로 제한하고 출력 상한을 넉넉히 둔다", () => {
    expect(effectiveThinking("transcribe_recording", undefined)).toBe("low");
    expect(effectiveThinking("transcribe_recording", "xhigh")).toBe("medium");
    expect(maxOutputFor("transcribe_recording", "low")).toBe(32768);
    expect(maxOutputFor("extract_document", "low")).toBe(32768);
  });
});

describe("제한 시간과 한 번 재시도", () => {
  it("생각 수준에 맞는 제한 시간을 둔다", () => {
    expect(attemptTimeoutFor("minimal")).toBe(30_000);
    expect(attemptTimeoutFor("low")).toBe(45_000);
    expect(attemptTimeoutFor("medium")).toBe(60_000);
    expect(attemptTimeoutFor("high")).toBe(90_000);
    expect(attemptTimeoutFor("xhigh")).toBe(125_000);
  });
  it("작업 mode를 전달하면 보정된 effectiveThinking 기준 제한 시간을 쓴다", () => {
    expect(attemptTimeoutFor("low", "review_writing")).toBe(60_000);
    expect(attemptTimeoutFor("high", "continue_writing")).toBe(45_000);
    expect(attemptTimeoutFor("low", "transcribe_recording")).toBe(125_000);
    expect(attemptTimeoutFor("low", "punctuate_transcript")).toBe(125_000);
    expect(
      attemptTimeoutFor("xhigh", "ask_research", ["low", "medium", "high"]),
    ).toBe(90_000);
  });
  const base = {
    attempt: 1,
    cancelled: false,
    elapsedMs: 45_000,
    nextTimeoutMs: 45_000,
  };
  it("시간 초과만 한 번 다시 시도한다", () => {
    expect(shouldRetry({ ...base, outcome: "timeout" })).toBe(true);
    expect(shouldRetry({ ...base, outcome: "network" })).toBe(false);
    expect(shouldRetry({ ...base, outcome: 503 })).toBe(false);
    expect(shouldRetry({ ...base, attempt: 2, outcome: "timeout" })).toBe(
      false,
    );
  });
  it("사용 한도·모델 없음·요청 오류는 다시 보내지 않는다", () => {
    for (const status of [400, 404, 429])
      expect(shouldRetry({ ...base, outcome: status })).toBe(false);
  });
  it("사용자가 중단했으면 다시 보내지 않는다", () => {
    expect(shouldRetry({ ...base, cancelled: true, outcome: "timeout" })).toBe(
      false,
    );
  });
  it("남은 시간이 모자라면(high 90초 뒤) 다시 보내지 않는다", () => {
    expect(
      shouldRetry({
        ...base,
        elapsedMs: 90_000,
        nextTimeoutMs: 90_000,
        outcome: "timeout",
      }),
    ).toBe(false);
    expect(
      shouldRetry({
        ...base,
        elapsedMs: 60_000,
        nextTimeoutMs: 60_000,
        outcome: "timeout",
      }),
    ).toBe(60_000 + 60_000 <= MODEL_BUDGET_MS);
  });
});

describe("구간 시간", () => {
  it("구간마다 앞 구간이 끝난 뒤부터 잰다", () => {
    let now = 0;
    const clock = stageClock(() => now);
    now = 120;
    clock.mark("auth");
    now = 450;
    clock.mark("context");
    now = 9450;
    clock.mark("model");
    expect(clock.marks).toEqual({ auth: 120, context: 330, model: 9000 });
    expect(clock.total()).toBe(9450);
  });
  it("Server-Timing 값으로 바꾸고 이상한 이름은 뺀다", () => {
    expect(serverTiming({ auth: 12.4, model: 900, "bad name": 1 })).toBe(
      "auth;dur=12, model;dur=900",
    );
  });
});
