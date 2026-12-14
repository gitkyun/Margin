import { describe, expect, it } from "vitest";
import { mergeSuggestions } from "../src/lib/organize-suggestions";
import type { AICandidate, SavedAICandidate } from "../src/lib/domain";

const suggestion = (id: string, candidate: AICandidate): SavedAICandidate =>
  ({
    id,
    researchId: "r1",
    runId: `run-${id}`,
    title: candidate.title,
    candidate,
    status: "pending",
    createdAt: "2026-12-12T00:00:00Z",
    updatedAt: "2026-12-12T00:00:00Z",
  }) as SavedAICandidate;

describe("mergeSuggestions (D14)", () => {
  it("같은 원문에서 나온 같은 제안만 하나로 합친다", () => {
    const quote = "비교 기준이 표에 드러나야 합니다";
    const groups = mergeSuggestions([
      suggestion("a", {
        title: "비교 기준 정리",
        category: "task",
        sourceQuote: quote,
      }),
      suggestion("b", {
        title: "비교  기준 정리",
        category: "task",
        sourceQuote: ` ${quote}`,
      }),
      suggestion("c", {
        title: "비교 기준 정리",
        category: "decision",
        sourceQuote: quote,
      }),
      suggestion("d", {
        title: "표 다시 그리기",
        category: "task",
        sourceQuote: quote,
      }),
    ]);
    expect(
      groups.map((g) => [g.lead.id, g.duplicates.map((d) => d.id)]),
    ).toEqual([
      ["a", ["b"]],
      ["c", []],
      ["d", []],
    ]);
  });

  it("인용이 없거나 출처 종류가 다르면 합치지 않는다", () => {
    const groups = mergeSuggestions([
      suggestion("a", { title: "질문지 보완", category: "task" }),
      suggestion("b", { title: "질문지 보완", category: "task" }),
      suggestion("c", {
        title: "질문지 보완",
        category: "task",
        sourceQuote: "질문지",
        sourceKind: "memo",
      }),
      suggestion("d", {
        title: "질문지 보완",
        category: "task",
        sourceQuote: "질문지",
        sourceKind: "transcript",
      }),
    ]);
    expect(groups).toHaveLength(4);
  });
});
