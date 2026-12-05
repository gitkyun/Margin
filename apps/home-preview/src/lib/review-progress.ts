import type { WorkspaceData } from "./domain";

export type ReviewListState = "waiting" | "confirmed" | "changes" | "partial";

/**
 * 검토 목록 한 줄의 응답 수와 상태(QA-42). 항목마다 가장 최근 차수만 봐요.
 * 새 차수를 만들면 그 차수에 응답이 올 때까지 '응답 전'으로 셉니다.
 * - changes: 최근 차수에 '추가 수정 필요'가 하나라도 있음
 * - confirmed: 모든 항목의 최근 차수가 '수정 내용 확인'
 * - partial: 일부만 응답(모두 확인)
 * - waiting: 응답 없음
 */
export function reviewListProgress(
  data: Pick<WorkspaceData, "reviewItems" | "rounds" | "responses">,
  requestId: string,
): { answered: number; total: number; state: ReviewListState } {
  const items = data.reviewItems.filter((item) => item.requestId === requestId);
  let answered = 0;
  let changes = false;
  for (const item of items) {
    const latest = data.rounds
      .filter((round) => round.itemId === item.id)
      .sort((a, b) => b.number - a.number)[0];
    if (!latest) continue;
    const response = data.responses
      .filter((entry) => entry.roundId === latest.id)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
    if (!response) continue;
    answered += 1;
    if (response.result === "changes_requested") changes = true;
  }
  const total = items.length;
  const state: ReviewListState = changes
    ? "changes"
    : answered === 0
      ? "waiting"
      : answered === total
        ? "confirmed"
        : "partial";
  return { answered, total, state };
}
