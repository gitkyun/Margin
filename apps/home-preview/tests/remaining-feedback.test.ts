import { describe, expect, it } from "vitest";
import {
  feedbackNeedingRevision,
  remainingFeedback,
  type ReviewLinks,
} from "../src/lib/feedback-progress";
import type { Feedback } from "../src/lib/domain";

const fb = (
  id: string,
  status: Feedback["status"],
  extra: Partial<Feedback> = {},
) =>
  ({ id, researchId: "r", title: id, body: "", status, ...extra }) as Feedback;

/** 피드백 f에 수정 결과 → 검토 항목 → 차수들 → 응답을 잇는 기록 */
function links(
  feedbackId: string,
  rounds: { number: number; result?: "confirmed" | "changes_requested" }[],
): ReviewLinks {
  return {
    results: [
      { id: "res", feedbackIds: [feedbackId] },
    ] as ReviewLinks["results"],
    reviewItems: [
      { id: "item", resultId: "res" },
    ] as ReviewLinks["reviewItems"],
    rounds: rounds.map((round) => ({
      id: `round-${round.number}`,
      itemId: "item",
      number: round.number,
    })) as ReviewLinks["rounds"],
    responses: rounds
      .filter((round) => round.result)
      .map((round) => ({
        id: `resp-${round.number}`,
        roundId: `round-${round.number}`,
        result: round.result,
        createdAt: `2026-12-0${round.number}T00:00:00Z`,
      })) as ReviewLinks["responses"],
  };
}

describe("remaining feedback (2026-12-05 QA-03)", () => {
  it("brings back '수정 결과 있음' feedback when the latest professor result is '추가 수정 필요'", () => {
    const list = [fb("f", "recorded")];
    const data = links("f", [{ number: 1, result: "changes_requested" }]);
    expect([...feedbackNeedingRevision(list, data)]).toEqual(["f"]);
    expect(remainingFeedback(list, data).map((item) => item.id)).toEqual(["f"]);
  });

  it("uses only the latest round: a confirmed recheck clears it, a pending recheck is not revision", () => {
    const list = [fb("f", "recorded")];
    expect(
      remainingFeedback(
        list,
        links("f", [
          { number: 1, result: "changes_requested" },
          { number: 2, result: "confirmed" },
        ]),
      ),
    ).toEqual([]);
    expect(
      remainingFeedback(
        list,
        links("f", [{ number: 1, result: "changes_requested" }, { number: 2 }]),
      ),
    ).toEqual([]);
  });

  it("keeps the student statuses as before and skips archived feedback", () => {
    const list = [
      fb("a", "unprocessed"),
      fb("b", "in_progress"),
      fb("c", "recorded"),
      fb("d", "held"),
      fb("e", "unchanged"),
      fb("x", "in_progress", { archivedAt: "2026-12-05T00:00:00Z" }),
    ];
    const empty: ReviewLinks = {
      results: [],
      reviewItems: [],
      rounds: [],
      responses: [],
    };
    expect(remainingFeedback(list, empty).map((item) => item.id)).toEqual([
      "a",
      "b",
    ]);
  });
});
