import { t } from "./i18n";
import { addDays, daysBetween, weekdayOf } from "./datetime";
import {
  kstDateKey,
  kstToday,
  type Feedback,
  type Meeting,
  type ResearchMember,
  type ReviewRound,
  type ReviewRequest,
  type ReviewResponse,
  type Task,
} from "./domain";

export type TaskGroupKey = "overdue" | "today" | "week" | "later" | "undated";

export interface TaskGroup {
  key: TaskGroupKey;
  label: string;
  tasks: Task[];
}

/** 참여 중인 사람이 둘 이상인 연구인지(초대 대기는 세지 않음) */
export function isCollaborative(
  members: Pick<ResearchMember, "researchId" | "status">[],
  researchId: string,
): boolean {
  return (
    members.filter(
      (member) =>
        member.researchId === researchId && member.status === "active",
    ).length > 1
  );
}

/**
 * 내 남은 할 일: 끝내지 않았고 보관하지 않은 할 일입니다. 함께 쓰는 연구에서는 나에게 맡겼거나
 * 맡은 사람이 없는 것만 셉니다. 연구 카드·메뉴 미리보기·홈 카드가 이 함수 하나로 셉니다.
 */
export function myRemainingTasks(
  data: {
    tasks: Task[];
    members: Pick<ResearchMember, "researchId" | "status">[];
  },
  researchId: string,
  userId: string,
): Task[] {
  const collaborative = isCollaborative(data.members, researchId);
  return data.tasks.filter(
    (task) =>
      task.researchId === researchId &&
      task.status !== "done" &&
      !task.archivedAt &&
      (!collaborative || !task.assigneeId || task.assigneeId === userId),
  );
}

/** 이번 주의 마지막 날(토요일). 주간 띠와 같이 일요일에 주가 시작합니다. */
export function endOfWeek(today: string): string {
  return addDays(today, 6 - weekdayOf(today));
}

export function taskGroupKey(task: Task, today: string): TaskGroupKey {
  if (!task.dueDate) return "undated";
  if (task.dueDate < today) return "overdue";
  if (task.dueDate === today) return "today";
  if (task.dueDate <= endOfWeek(today)) return "week";
  return "later";
}

const ORDER: TaskGroupKey[] = ["overdue", "today", "week", "later", "undated"];

export function groupLabel(key: TaskGroupKey): string {
  return {
    overdue: t("기한 지남"),
    today: t("오늘"),
    week: t("이번 주"),
    later: t("나중"),
    undated: t("기한 없음"),
  }[key];
}

/**
 * 할 일을 기한 묶음(기한 지남 / 오늘 / 이번 주 / 나중 / 기한 없음)으로 나눕니다(IA v2 06 §3.1).
 * 묶음 안은 기한 가까운 순, 같으면 우선순위 높은 순입니다. 빈 묶음은 빼고 돌려줍니다.
 */
export function groupTasks(tasks: Task[], today: string): TaskGroup[] {
  const rank = { high: 0, normal: 1, low: 2 } as const;
  const sorted = [...tasks].sort(
    (a, b) =>
      (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999") ||
      rank[a.priority] - rank[b.priority] ||
      a.createdAt.localeCompare(b.createdAt),
  );
  return ORDER.map((key) => ({
    key,
    label: groupLabel(key),
    tasks: sorted.filter((task) => taskGroupKey(task, today) === key),
  })).filter((group) => group.tasks.length > 0);
}

/** 오늘 끝낸 할 일(마지막으로 고친 날이 오늘인 완료 할 일, KST 기준) */
export function doneToday(tasks: Task[], today = kstToday()): Task[] {
  return tasks.filter(
    (task) => task.status === "done" && kstDateKey(task.updatedAt) === today,
  );
}

/** 줄 오른쪽의 기한 글자: "오늘", "내일", "2일 지남", "11월 19일" */
export function dueLabel(
  dueDate: string | null,
  today: string,
): { text: string; overdue: boolean } | null {
  if (!dueDate) return null;
  if (dueDate === today) return { text: t("오늘"), overdue: false };
  if (dueDate === addDays(today, 1)) return { text: t("내일"), overdue: false };
  if (dueDate < today) {
    const days = daysBetween(dueDate, today) ?? 0;
    return { text: t("{count}일 지남", { count: days }), overdue: true };
  }
  const [, month, day] = dueDate.split("-").map(Number);
  return { text: t("{month}월 {day}일", { month, day }), overdue: false };
}

/** 할 일 행 메타 줄의 기한 글자(시안 A): 지난 기한은 "기한 지남 · 12월 8일", 그 밖은 "오늘"·"내일"·"12월 15일". */
export function taskDueLabel(
  dueDate: string | null,
  today: string,
): { text: string; overdue: boolean } | null {
  if (!dueDate) return null;
  if (dueDate === today) return { text: t("오늘"), overdue: false };
  if (dueDate === addDays(today, 1)) return { text: t("내일"), overdue: false };
  const [, month, day] = dueDate.split("-").map(Number);
  if (dueDate < today) {
    return {
      text: t("기한 지남 · {month}월 {day}일", { month, day }),
      overdue: true,
    };
  }
  return { text: t("{month}월 {day}일", { month, day }), overdue: false };
}

export type DueView = { text: string; overdue: boolean; soon: boolean; hidden?: string };

/**
 * 기한 글자(부분 시안 `due`). 0은 지금 모양, 1은 남은 날(‘3일 남음’·‘5일 지남’),
 * 2는 날짜 그대로에 늦으면 빨강·사흘 안이면 진하게, 3은 짧은 날짜(12.13)입니다.
 * 늦었다는 뜻은 색만으로 전하지 않도록 화면 읽기 프로그램에 ‘기한 지남’을 함께 읽힙니다.
 */
export function taskDueView(dueDate: string | null, today: string, look: number): DueView | null {
  if (!look) {
    const base = taskDueLabel(dueDate, today);
    return base && { ...base, soon: false };
  }
  if (!dueDate) return null;
  const diff = daysBetween(today, dueDate) ?? 0;
  const [, month, day] = dueDate.split("-").map(Number);
  const overdue = diff < 0;
  const soon = diff >= 0 && diff <= 3;
  const hidden = overdue ? t("기한 지남") : undefined;
  if (diff === 0) return { text: t("오늘"), overdue, soon };
  if (diff === 1) return { text: t("내일"), overdue, soon };
  if (look === 1) {
    if (overdue) return { text: t("{count}일 지남", { count: -diff }), overdue, soon };
    if (diff <= 7) return { text: t("{count}일 남음", { count: diff }), overdue, soon };
    return { text: t("{month}월 {day}일", { month, day }), overdue, soon };
  }
  if (look === 3) {
    const short = `${month}.${String(day).padStart(2, "0")}`;
    return { text: short, overdue, soon, hidden };
  }
  return { text: t("{month}월 {day}일", { month, day }), overdue, soon, hidden };
}

/** 기록에서 만든 항목의 출처를 우선하고, 예전 항목의 연결도 읽습니다. */
export function taskRecordId(
  task: Pick<Task, "id" | "feedbackIds" | "sourceRecordId">,
  feedback: Pick<Feedback, "id" | "meetingId">[],
  meetings: Pick<Meeting, "id" | "taskIds">[],
): string | undefined {
  return task.sourceRecordId ??
    feedback.find((item) => task.feedbackIds.includes(item.id) && item.meetingId)?.meetingId ??
    meetings.find((item) => item.taskIds.includes(task.id))?.id;
}

export function taskSource(
  task: Task,
  feedback: Pick<Feedback, "id" | "meetingId">[],
  meetings: Pick<Meeting, "id" | "title" | "taskIds">[],
  context?: ReviewOrigin,
): string {
  const ref = task.reviewRef;
  if (ref) {
    const round = context && reviewOrigin(task, context);
    if (!round) return t("검토 의견");
    return ref.page
      ? t("{number}차 검토 · {page}쪽", { number: round.number, page: ref.page })
      : t("{number}차 검토", { number: round.number });
  }
  const id = taskRecordId(task, feedback, meetings);
  if (!id) return t("직접 추가");
  return meetings.find((item) => item.id === id)?.title ?? t("기록을 열 수 없어요.");
}

interface ReviewOrigin {
  reviews: Pick<ReviewRequest, "id" | "researchId" | "archivedAt">[];
  rounds: Pick<ReviewRound, "id" | "number" | "requestId">[];
}

function reviewOrigin(task: Task, context: ReviewOrigin) {
  const ref = task.reviewRef;
  if (!ref) return;
  const request = context.reviews.find((entry) =>
    entry.id === ref.requestId && entry.researchId === task.researchId && !entry.archivedAt,
  );
  return request && context.rounds.find((entry) =>
    entry.id === ref.roundId && entry.requestId === request.id,
  );
}

/** 넓은 할 일 창의 발췌는 연결된 응답 원문만 쓴다. 제목과 같으면 한 번만 읽는다. */
export function taskReviewExcerpt(task: Task, context: ReviewOrigin & {
  responses: Pick<ReviewResponse, "id" | "roundId" | "comment">[];
}) {
  const round = reviewOrigin(task, context);
  if (!round) return;
  const comment = context.responses.find((entry) =>
    entry.id === task.reviewRef?.responseId && entry.roundId === round.id,
  )?.comment.trim();
  if (comment && comment !== task.title.trim()) return comment;
}
