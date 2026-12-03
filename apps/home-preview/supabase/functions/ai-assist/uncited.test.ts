import { describe, expect, it } from "vitest";
import { normalizeUncited, validateUncited } from "./uncited.ts";
import { UNCITED_LIMIT } from "./uncited-shared.ts";

const ids = {
  researchId: "11111111-1111-4111-8111-111111111111",
  clientRunId: "22222222-2222-4222-8222-222222222222",
};

describe("citation_uncited", () => {
  it("caps candidates in manuscript order and preserves the checked range in the result", () => {
    const sentences = Array.from({ length: 82 }, (_, index) => ({
      index: index + 1,
      text: `문장 ${index + 1}이에요.`,
    }));
    const input = validateUncited({
      ...ids,
      sentences,
      sourceText: "전체 원고",
    });
    expect(input.sentences).toEqual(sentences.slice(0, UNCITED_LIMIT));
    expect(JSON.parse(input.sourceText)).toEqual({
      task: "citation_uncited",
      sentences: sentences.slice(0, 80),
    });
    expect(
      normalizeUncited(
        {
          results: [
            {
              index: 80,
              reason: "statistic",
              note: "수치의 출처를 확인해 보세요.",
            },
            { index: 81, reason: "causal", note: "보내지 않은 문장" },
          ],
        },
        input.sentences,
        input.totalCount,
      ),
    ).toEqual({
      scope: "partial",
      sentenceCount: 80,
      totalCount: 82,
      rows: [
        {
          ...sentences[79],
          reason: "statistic",
          note: "수치의 출처를 확인해 보세요.",
        },
      ],
    });
    expect(
      validateUncited({
        ...ids,
        sentences: sentences.slice(0, 80),
        totalCount: 82,
      }).totalCount,
    ).toBe(82);
  });

  it.each([0, -1, 1.5, "1", 2, Number.MAX_SAFE_INTEGER + 1])(
    "rejects input numbers that are invalid or duplicate (%s)",
    (index) => {
      expect(() =>
        validateUncited({
          ...ids,
          sentences: [
            { index: 2, text: "원고 문장" },
            { index, text: "다음 문장" },
          ],
        }),
      ).toThrow("확인할 원고 문장");
    },
  );

  it("ignores unknown reasons, wrong IDs and duplicates and uses the original text verbatim", () => {
    const sentences = [{ index: 4, text: "원고의  실제 문장." }];
    const result = normalizeUncited(
      {
        results: [
          { index: 4, reason: "invalid", note: "알 수 없는 이유" },
          { index: "4", reason: "definition", note: "문자열 번호" },
          { index: 7, reason: "prior_work", note: "보내지 않은 문장" },
          {
            index: 4,
            reason: "definition",
            note: " 개념의 출처가 필요할 수 있어요. ",
            text: "만든 문장",
          },
          { index: 4, reason: "causal", note: "중복" },
        ],
      },
      sentences,
      1,
    );
    expect(result).toEqual({
      scope: "full",
      sentenceCount: 1,
      totalCount: 1,
      rows: [
        {
          ...sentences[0],
          reason: "definition",
          note: "개념의 출처가 필요할 수 있어요.",
        },
      ],
    });
    expect(normalizeUncited({ results: [] }, sentences, 1).rows).toEqual([]);
    expect(() => normalizeUncited({}, sentences, 1)).toThrow(
      "결과를 읽지 못했어요",
    );
  });
});
