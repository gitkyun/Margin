import { recordBase, type ID, type Task, type WorkspaceData } from "./domain";

/**
 * 검토 항목 → 수정 결과 → 그 결과가 다룬 피드백. 교수 응답·댓글에서 만든 할 일을
 * 같은 피드백에 이어 주려고 써요 (QA-30, 항목 상세와 같은 연결).
 */
export function reviewFeedbackIds(
  data: Pick<WorkspaceData, "reviewItems" | "results">,
  itemId: ID | undefined,
): ID[] {
  const item = data.reviewItems.find((entry) => entry.id === itemId);
  const result = data.results.find((entry) => entry.id === item?.resultId);
  return result ? [...result.feedbackIds] : [];
}

/**
 * 피드백·교수 응답에서 할 일을 만들 때 저장할 값. 홈 알림·검토 화면·항목 상세가
 * 같은 모양으로 만들도록 한곳에 둬요.
 */
export function feedbackTask(
  researchId: ID,
  {
    title,
    description = "",
    feedbackIds = [],
    documentId,
  }: {
    title: string;
    description?: string;
    feedbackIds?: ID[];
    documentId?: ID;
  },
): Task {
  return {
    ...recordBase(researchId),
    origin: "manual",
    title: title.trim().slice(0, 80),
    description,
    status: "todo",
    dueDate: null,
    priority: "normal",
    visibility: "private",
    feedbackIds,
    ...(documentId ? { documentId } : {}),
  } as Task;
}
