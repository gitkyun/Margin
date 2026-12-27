import {
  feedbackLabels,
  type Feedback,
  type ReviewItem,
  type ReviewResponse,
  type ReviewRound,
  type RevisionPlan,
  type RevisionResult,
  type Task,
} from "./domain";
import { t } from "@/lib/i18n";

export type ProgressKey = "feedback" | "plans" | "tasks" | "results" | "review";

export interface ProgressStep {
  key: ProgressKey;
  label: string;
  /** 이 칸 자신의 상태. 다른 칸의 상태와 합치지 않습니다. */
  value: string;
  /** 이 칸에 기록이 있는지. 전체 완료율을 뜻하지 않습니다. */
  filled: boolean;
}

export interface FeedbackProgressInput {
  feedback: Feedback;
  /** 이 피드백의 수정 방법 */
  plans: RevisionPlan[];
  /** 이 피드백에 연결한 할 일 */
  tasks: Task[];
  /** 이 피드백의 수정 결과 */
  results: RevisionResult[];
  reviewItems: ReviewItem[];
  rounds: ReviewRound[];
  responses: ReviewResponse[];
}

const NONE = t("아직 없음");

/** 수정 결과 가운데 가장 최근 차수의 교수 응답 상태 */
function reviewStep(input: FeedbackProgressInput): ProgressStep {
  const resultIds = new Set(input.results.map((result) => result.id));
  const itemIds = new Set(
    input.reviewItems
      .filter((item) => item.resultId !== null && resultIds.has(item.resultId))
      .map((item) => item.id),
  );
  const rounds = input.rounds.filter((round) => itemIds.has(round.itemId));
  const step = (value: string, filled: boolean): ProgressStep => ({
    key: "review",
    label: t("교수 확인"),
    value,
    filled,
  });
  if (!itemIds.size) return step(t("요청 전"), false);
  // 검토 항목마다 최신 차수의 응답을 봅니다.
  const latestResponses = [...itemIds].map((itemId) => {
    const latest = rounds
      .filter((round) => round.itemId === itemId)
      .sort((a, b) => b.number - a.number)[0];
    if (!latest) return undefined;
    return input.responses
      .filter((response) => response.roundId === latest.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  });
  if (latestResponses.some((response) => !response))
    return step(t("검토 기다리는 중"), false);
  if (
    latestResponses.some((response) => response?.result === "changes_requested")
  )
    return step(t("추가 수정 필요"), true);
  return step(t("수정 내용 확인"), true);
}

/**
 * 피드백 상세의 진행 줄. 받은 피드백 → 수정 방법 → 할 일 → 수정 결과 → 교수 확인.
 * 칸마다 자기 상태만 보여 주고 전체 완료율은 만들지 않습니다
 * (작업 완료·학생 반영 기록·교수 결과를 합치지 않는다는 제품 조건).
 */
export function feedbackProgress(input: FeedbackProgressInput): ProgressStep[] {
  const plans = input.plans.filter((plan) => plan.status !== "cancelled");
  const done = input.tasks.filter((task) => task.status === "done").length;
  return [
    {
      key: "feedback",
      label: t("받은 피드백"),
      value: feedbackLabels[input.feedback.status],
      filled: true,
    },
    {
      key: "plans",
      label: t("수정 방법"),
      value: plans.length ? t("{count}개", { count: plans.length }) : NONE,
      filled: plans.length > 0,
    },
    {
      key: "tasks",
      label: t("할 일"),
      value: input.tasks.length
        ? t("완료 {done} / {total}", { done, total: input.tasks.length })
        : NONE,
      filled: input.tasks.length > 0,
    },
    {
      key: "results",
      label: t("수정 결과"),
      value: input.results.length
        ? t("{count}건", { count: input.results.length })
        : NONE,
      filled: input.results.length > 0,
    },
    reviewStep(input),
  ];
}

/** 칸을 얼마나 채울지(0~1). 할 일만 끝낸 만큼 차고, 나머지는 기록이 있으면 다 찹니다. */
export function stepShare(step: ProgressStep, tasks: Pick<Task, "status">[]): number {
  if (!step.filled) return 0;
  return step.key === "tasks"
    ? tasks.filter((task) => task.status === "done").length / tasks.length
    : 1;
}

/**
 * 지금 볼 칸. 교수님이 더 고쳐 달라고 했으면 그 칸, 아니면 마지막으로 채운 칸(할 일이 남았을 때)이나 그다음 칸.
 * 수정 방법은 건너뛸 수 있어서, 비어 있는 첫 칸이 아니라 마지막으로 채운 칸을 기준으로 봅니다.
 */
export function currentStep(
  steps: ProgressStep[],
  tasks: Pick<Task, "status">[],
): ProgressStep | undefined {
  const revise = steps.find((step) => step.key === "review" && step.value === t("추가 수정 필요"));
  if (revise) return revise;
  const last = steps.map((step) => step.filled).lastIndexOf(true);
  return steps[stepShare(steps[last], tasks) < 1 ? last : last + 1];
}

/** 교수 응답 계산에 쓰는 기록들 */
export interface ReviewLinks {
  results: RevisionResult[];
  reviewItems: ReviewItem[];
  rounds: ReviewRound[];
  responses: ReviewResponse[];
}

/**
 * 교수의 최신 차수 응답이 '추가 수정 필요'인 피드백 id.
 * 학생이 수정 결과를 남겨 상태가 '수정 결과 있음'이어도, 교수가 다시 고치라고 했으면
 * 남은 피드백으로 돌아와야 합니다(명세 2.3·7.1, 2026-12-05 통합 검수 QA-03).
 * 교수 결과는 학생 상태를 바꾸지 않고 따로 계산합니다(상태를 합치지 않는다는 제품 조건).
 */
export function feedbackNeedingRevision(
  feedback: Feedback[],
  links: ReviewLinks,
): Set<string> {
  const ids = new Set<string>();
  for (const item of feedback) {
    const results = links.results.filter(
      (result) => !result.archivedAt && result.feedbackIds.includes(item.id),
    );
    if (!results.length) continue;
    const step = reviewStep({
      feedback: item,
      plans: [],
      tasks: [],
      results,
      reviewItems: links.reviewItems,
      rounds: links.rounds,
      responses: links.responses,
    });
    if (step.value === t("추가 수정 필요")) ids.add(item.id);
  }
  return ids;
}

/** 남은 피드백: 시작 전·진행 중, 또는 교수가 '추가 수정 필요'로 돌려보낸 것 */
export function remainingFeedback(
  feedback: Feedback[],
  links: ReviewLinks,
): Feedback[] {
  const revise = feedbackNeedingRevision(feedback, links);
  return feedback.filter(
    (item) =>
      !item.archivedAt &&
      (item.status === "unprocessed" ||
        item.status === "in_progress" ||
        (item.status === "recorded" && revise.has(item.id))),
  );
}

/**
 * 전체 피드백 목록의 오른쪽 끝에 보여 주는 '다음에 할 일' 한 마디.
 * 다섯 칸 가운데 아직 비어 있는 첫 칸을 말로 옮긴 것이라 새 상태를 만들지 않습니다.
 */
export function feedbackNext(input: FeedbackProgressInput): string {
  const review = reviewStep(input).value;
  if (review !== t("요청 전")) return review;
  // 줄 끝의 회색 글자는 상태예요. 단추처럼 읽히는 ‘추가’·‘만들기’를 쓰지 않아요.
  if (input.results.length) return t("검토 요청 전");
  const open = input.tasks.filter((task) => task.status !== "done").length;
  if (open) return t("남은 할 일 {count}개", { count: open });
  if (input.tasks.length || input.feedback.status === "recorded")
    return t("수정 결과 작성 전");
  return t("시작 전");
}
