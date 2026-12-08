import { describe, expect, it } from "vitest";
import {
  claimVerdict,
  formatSentences,
  normalizeSupport,
  splitSourceSentences,
} from "./support";

const source = [
  "텍스트를 읽지 못한 쪽: 4. 이 쪽의 그림·내용은 확인되지 않았어요.",
  "",
  "[1쪽]",
  "Nanometre-scale thermometry in a living cell. We demonstrate sub-",
  "kelvin sensitivity (Kucsko et al. 2013). See Fig. 2 for details.",
  "",
  "[2쪽]",
  "In total, 68% of participants revised their drafts. 학생들은 수정했다.",
].join("\n");

describe("splitSourceSentences", () => {
  it("쪽 번호를 붙여 문장으로 나누고 안내 문구·줄바꿈 하이픈을 처리한다", () => {
    const { sentences, truncated } = splitSourceSentences(source);
    expect(truncated).toBe(false);
    expect(sentences.map((s) => [s.index, s.page, s.text])).toEqual([
      [1, 1, "Nanometre-scale thermometry in a living cell."],
      [2, 1, "We demonstrate sub-kelvin sensitivity (Kucsko et al. 2013)."],
      [3, 1, "See Fig. 2 for details."],
      [4, 2, "In total, 68% of participants revised their drafts."],
      [5, 2, "학생들은 수정했다."],
    ]);
  });

  it("PDF가 띄워 놓은 소수에서 문장을 나누지 않는다", () => {
    const { sentences } = splitSourceSentences(
      "[8쪽]\nTraining took 3 . 5 days on 8 P100 GPUs. We used Adam. It scored 28 . 4 BLEU.",
    );
    expect(sentences.map((s) => s.text)).toEqual([
      "Training took 3 . 5 days on 8 P100 GPUs.",
      "We used Adam.",
      "It scored 28 . 4 BLEU.",
    ]);
  });

  it("숫자로 끝나고 다음 문장이 숫자로 시작하면 나누고, PDF가 띄운 소수(3 . 5)는 유지한다", () => {
    expect(
      splitSourceSentences(
        "[1쪽]\nThe survey ran in 2024. 120 participants completed the study.",
      ).sentences.map((s) => s.text),
    ).toEqual([
      "The survey ran in 2024.",
      "120 participants completed the study.",
    ]);
    expect(
      splitSourceSentences(
        "[1쪽]\nTraining took 3 . 5 days. We used Adam.",
      ).sentences.map((s) => s.text),
    ).toEqual(["Training took 3 . 5 days.", "We used Adam."]);
    expect(
      splitSourceSentences(
        "[1쪽]\nThe score was 3 . 5. 120 participants completed the study.",
      ).sentences.map((s) => s.text),
    ).toEqual([
      "The score was 3 . 5.",
      "120 participants completed the study.",
    ]);
  });

  it("쪽 표식이 없으면 쪽을 비우고, 상한에서 자른다", () => {
    const { sentences, truncated } = splitSourceSentences(
      "First sentence here. Second sentence here. Third sentence here.",
      2,
    );
    expect(sentences.map((s) => s.page)).toEqual([null, null]);
    expect(truncated).toBe(true);
    expect(formatSentences(sentences)).toBe(
      "S1 First sentence here.\nS2 Second sentence here.",
    );
  });
});

describe("normalizeSupport", () => {
  const { sentences } = splitSourceSentences(source);
  const claims = [
    { id: "c1", text: "피드백을 받은 학생의 73%가 수정했다." },
    { id: "c2", text: "세포 안 온도를 측정했다." },
  ];

  it("근거 문장은 번호로 원문에서 꺼내고, 보내지 않은 번호와 주장은 버린다", () => {
    const result = normalizeSupport(
      {
        results: [
          {
            claimId: "c1",
            subclaims: [
              { text: "학생들이 수정했다", status: "supported", sentences: [4, 4, 99], note: "" },
              { text: "73%", status: "contradicted", sentences: [4], note: "원문 수치는 68%예요." },
            ],
          },
          { claimId: "c9", subclaims: [{ text: "x", status: "supported", sentences: [1], note: "" }] },
        ],
      },
      claims,
      sentences,
      false,
    );
    expect(result.scope).toBe("full");
    expect(result.claims).toHaveLength(2);
    const [first, second] = result.claims;
    expect(first.verdict).toBe("contradicted");
    expect(first.subclaims[0].evidence).toEqual([
      { index: 4, page: 2, text: "In total, 68% of participants revised their drafts." },
    ]);
    expect(second).toEqual({ claimId: "c2", verdict: "review", subclaims: [] });
  });

  it("근거 문장 없는 '뒷받침함'·'원문과 다름'은 '판단이 어려움'으로 내린다", () => {
    const result = normalizeSupport(
      {
        results: [
          {
            claimId: "c1",
            subclaims: [
              { text: "73%", status: "contradicted", sentences: [], note: "" },
              { text: "수정", status: "supported", sentences: [123], note: "" },
            ],
          },
        ],
      },
      claims,
      sentences,
      true,
    );
    expect(result.scope).toBe("partial");
    expect(result.claims[0].subclaims.map((s) => s.status)).toEqual([
      "unclear",
      "unclear",
    ]);
    expect(result.claims[0].verdict).toBe("review");
  });

  it("형식이 틀린 응답도 주장마다 '추가 검토 필요'로 돌려준다", () => {
    expect(normalizeSupport("oops", claims, sentences, false).claims.map((c) => c.verdict)).toEqual([
      "review",
      "review",
    ]);
  });
});

describe("claimVerdict", () => {
  const sub = (status: "supported" | "unsupported" | "unclear") => ({
    text: "a",
    status,
    note: "",
    evidence: [],
  });
  it("모두 뒷받침되면 확인됨, 일부면 일부만, 하나도 없으면 검토 필요", () => {
    expect(claimVerdict([sub("supported"), sub("supported")])).toBe("supported");
    expect(claimVerdict([sub("supported"), sub("unsupported")])).toBe("partial");
    expect(claimVerdict([sub("unsupported"), sub("unclear")])).toBe("review");
  });
});

describe("validateInput(citation_support)", () => {
  const base = {
    mode: "citation_support",
    researchId: "11111111-1111-4111-8111-111111111111",
    clientRunId: "22222222-2222-4222-8222-222222222222",
    versionId: "33333333-3333-4333-8333-333333333333",
    sourceText: "[1쪽]\nA sentence here.",
    claims: [{ id: "c1", text: " 주장 " }],
  };
  it("주장과 원문을 받아 정리한다", async () => {
    const { validateInput } = await import("./validation");
    expect(validateInput(base)).toMatchObject({
      mode: "citation_support",
      claims: [{ id: "c1", text: "주장" }],
    });
  });
  it("주장 번호 중복·빈 주장·웹 검색·원문 없음은 거절한다", async () => {
    const { validateInput } = await import("./validation");
    for (const bad of [
      { ...base, claims: [{ id: "c1", text: "a" }, { id: "c1", text: "b" }] },
      { ...base, claims: [{ id: "c1", text: " " }] },
      { ...base, claims: [] },
      { ...base, claims: [{ id: "x", text: "a" }] },
      { ...base, webSearch: true },
      { ...base, sourceText: "" },
      { ...base, versionId: "nope" },
    ])
      expect(() => validateInput(bad)).toThrow();
  });
});
