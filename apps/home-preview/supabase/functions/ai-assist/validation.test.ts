import { describe, expect, it } from "vitest";
import { normalizeCandidates, validateInput, verifySource } from "./validation";
const researchId = "11111111-1111-4111-8111-111111111111",
  meetingId = "22222222-2222-4222-8222-222222222222";
describe("AI source and citation boundaries", () => {
  it("requires a persisted meeting revision", () => {
    expect(() =>
      validateInput({
        mode: "organize_meeting",
        researchId,
        meetingId,
        sourceText: "메모",
      }),
    ).toThrow();
  });
  it("rejects stale source text and revision", () => {
    const input = validateInput({
      mode: "organize_meeting",
      researchId,
      meetingId,
      sourceText: "원문",
      sourceRevision: 2,
    });
    expect(() =>
      verifySource(input, { memo: "수정 원문", memoRevision: 3 }),
    ).toThrow();
    expect(() =>
      verifySource(input, { memo: "원문", memoRevision: 1 }),
    ).toThrow();
  });
  it("rejects a fabricated citation", () => {
    expect(() =>
      normalizeCandidates(
        {
          candidates: [
            {
              title: "수정",
              body: "수정한다",
              category: "feedback",
              sourceQuote: "없는 교수 지시",
            },
          ],
        },
        "organize_meeting",
        "기준을 보완해 주세요.",
      ),
    ).toThrow();
  });
  it("recomputes UTF-16 positions including emoji", () => {
    const source = "📌 비교 기준을 보완해 주세요.";
    const [v] = normalizeCandidates(
      {
        candidates: [
          {
            title: "기준 보완",
            body: "비교 기준 보완",
            category: "feedback",
            sourceQuote: "비교 기준",
            sourceStart: 999,
          },
        ],
      },
      "organize_meeting",
      source,
    );
    expect(v.sourceStart).toBe(3);
    expect(source.slice(v.sourceStart, v.sourceEnd)).toBe("비교 기준");
  });
  it("distinguishes a proposed method from original evidence", () => {
    const [v] = normalizeCandidates(
      {
        candidates: [
          {
            title: "관점 추가",
            method: "비교 열을 추가한다",
            expectedResult: "기준 차이를 읽을 수 있다",
            assumptions: "각 논문의 목적 확인 필요",
            requiredMaterials: "선행연구 표",
            suggestedTasks: ["관점 정리"],
            sourceQuote: "기준을 보완",
          },
        ],
      },
      "suggest_revisions",
      "표를 고쳐 주세요.",
      "비교 기준을 보완해 주세요.",
    );
    expect(v.sourceQuote).toBe("기준을 보완");
    expect(v.sourceStart).toBeUndefined();
    expect(v.method).toContain("추가");
  });
  it("rejects missing proposal fields", () => {
    expect(() =>
      normalizeCandidates(
        {
          candidates: [
            {
              title: "방법",
              method: "변경",
              expectedResult: "결과",
              suggestedTasks: [],
            },
          ],
        },
        "suggest_revisions",
        "원문",
      ),
    ).toThrow();
  });
  it("validates inline_edit input limits and contexts", () => {
    const docId = "33333333-3333-4333-8333-333333333333",
      clientRunId = "44444444-4444-4444-8444-444444444444";
    const valid = validateInput({
      mode: "inline_edit",
      researchId,
      question: "더 간결하게",
      sourceText: "원문 문장입니다.",
      contexts: [
        {
          kind: "documents",
          id: docId,
          title: "초안",
          text: "원문 문장입니다.",
        },
      ],
      clientRunId,
    });
    expect(valid.mode).toBe("inline_edit");
    expect(() =>
      validateInput({
        mode: "inline_edit",
        researchId,
        question: "가".repeat(2001),
        sourceText: "원문",
        contexts: [{ kind: "documents", id: docId, title: "초안" }],
        clientRunId,
      }),
    ).toThrow();
    expect(() =>
      validateInput({
        mode: "inline_edit",
        researchId,
        question: "간결하게",
        sourceText: "가".repeat(50001),
        contexts: [{ kind: "documents", id: docId, title: "초안" }],
        clientRunId,
      }),
    ).toThrow();
  });
});
describe("web search boundaries", () => {
  const input = {
    mode: "ask_research",
    researchId,
    clientRunId: meetingId,
    question: "공개 표준 검색",
    sourceText: "",
    webSearch: true,
  };
  it("accepts an explicit public-question-only search", () => {
    expect(validateInput(input).webSearch).toBe(true);
  });
  it("rejects mode spoofing and private source/history leakage", () => {
    expect(() => validateInput({ ...input, webSearch: "true" })).toThrow();
    expect(() => validateInput({ ...input, mode: "review_writing" })).toThrow();
    expect(() => validateInput({ ...input, calendar: true })).toThrow();
    expect(() => validateInput({ ...input, sourceText: "private" })).toThrow();
    expect(() =>
      validateInput({ ...input, history: [{ role: "user", text: "private" }] }),
    ).toThrow();
    expect(() =>
      validateInput({
        ...input,
        contexts: [{ id: meetingId, kind: "meetings", title: "private" }],
      }),
    ).toThrow();
  });
});

describe("punctuate_transcript and translate_paper validation", () => {
  const clientRunId = "55555555-5555-4555-8555-555555555555";
  const versionId = "66666666-6666-4666-8666-666666666666";

  it("accepts non-empty transcript for punctuate_transcript and rejects empty or webSearch", () => {
    const valid = validateInput({
      mode: "punctuate_transcript",
      researchId,
      clientRunId,
      sourceText: "교수님이 연구 질문을 조금 더 구체화하자고 하셨어요",
    });
    expect(valid.mode).toBe("punctuate_transcript");
    expect(() =>
      validateInput({
        mode: "punctuate_transcript",
        researchId,
        clientRunId,
        sourceText: "   ",
      }),
    ).toThrow();
    expect(() =>
      validateInput({
        mode: "punctuate_transcript",
        researchId,
        clientRunId,
        sourceText: "전사문",
        webSearch: true,
      }),
    ).toThrow();
  });

  it("accepts translate_paper with versionId (both extracted text and empty scanned fallback)", () => {
    const textMode = validateInput({
      mode: "translate_paper",
      researchId,
      clientRunId,
      versionId,
      sourceText: "[1쪽]\nAbstract: We study...",
      question: "1쪽 번역·요약",
    });
    expect(textMode.versionId).toBe(versionId);
    const scannedMode = validateInput({
      mode: "translate_paper",
      researchId,
      clientRunId,
      versionId,
      sourceText: "",
    });
    expect(scannedMode.sourceText).toBe("");
  });
});
