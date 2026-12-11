import { isHandled } from "./doc-margin";
import type {
  Feedback,
  Meeting,
  Question,
  ReviewRequest,
  Task,
  WorkspaceData,
} from "./domain";
import { reviewListProgress } from "./review-progress";

/**
 * 홈 한 장 요약(피그마 프레임 993:285)에 쓰는 순수 계산입니다.
 * 화면은 "다음 미팅까지 며칠 · 가져갈 것 · 지난번 말씀" 세 가지만 보여 줍니다.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

/** 오늘(YYYY-MM-DD)부터 미팅 날까지 남은 날. 날짜가 없으면 null. */
export function daysUntil(
  date: string | null | undefined,
  today: string,
): number | null {
  if (!date) return null;
  const target = Date.parse(`${date.slice(0, 10)}T00:00:00Z`);
  const base = Date.parse(`${today.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(target) || Number.isNaN(base)) return null;
  return Math.round((target - base) / DAY_MS);
}

/** 다음 미팅 바로 전에 끝난 기록. 다음 미팅이 없으면 가장 최근에 끝난 기록입니다. */
export function previousMeeting(
  meetings: Meeting[],
  next: Meeting | undefined,
): Meeting | undefined {
  return meetings
    .filter(
      (meeting) =>
        meeting.id !== next?.id &&
        meeting.status === "recorded" &&
        !meeting.archivedAt &&
        !!meeting.date &&
        (!next?.date || meeting.date <= next.date),
    )
    .sort((a, b) =>
      `${b.date}${b.time ?? ""}`.localeCompare(`${a.date}${a.time ?? ""}`),
    )[0];
}

/**
 * 말씀 번호 앞자리. 제목에 "제6차"(일본어 "第6回")가 있으면 6, 없으면 날짜 순으로 몇 번째 기록인지.
 */
export function meetingOrdinal(meeting: Meeting, meetings: Meeting[]): number {
  // 전각 숫자(第５回)도 반각으로 바꿔 읽어요.
  const named = /(?:제|第)\s*(\d+)\s*(?:차|回)/.exec(meeting.title.normalize("NFKC"));
  if (named) return Number(named[1]);
  const ordered = meetings
    .filter(
      (item) => !item.archivedAt && item.status !== "cancelled" && item.date,
    )
    .sort((a, b) =>
      `${a.date}${a.time ?? ""}`.localeCompare(`${b.date}${b.time ?? ""}`),
    );
  const index = ordered.findIndex((item) => item.id === meeting.id);
  return index < 0 ? ordered.length + 1 : index + 1;
}

export type CarryItem =
  | { kind: "task"; id: string; title: string; done: boolean; task: Task }
  | {
      kind: "question";
      id: string;
      title: string;
      done: boolean;
      question: Question;
    };

/** 다음 미팅에 가져갈 것: 이어 둔 할 일과 여쭤볼 질문. 보관한 것은 뺍니다. */
export function carryItems(
  next: Meeting,
  tasks: Task[],
  questions: Question[],
): CarryItem[] {
  const items: CarryItem[] = [];
  for (const id of next.taskIds) {
    const task = tasks.find((item) => item.id === id && !item.archivedAt);
    if (task)
      items.push({
        kind: "task",
        id,
        title: task.title,
        done: task.status === "done",
        task,
      });
  }
  for (const id of next.questionIds) {
    const question = questions.find(
      (item) => item.id === id && !item.archivedAt,
    );
    if (question)
      items.push({
        kind: "question",
        id,
        title: question.text,
        done: question.status === "resolved",
        question,
      });
  }
  return items;
}

export type SaidState = "reflected" | "held" | "unchanged" | "left";

export interface SaidItem {
  feedback: Feedback;
  /** "6-1"처럼 미팅 번호-순서 */
  label: string;
  state: SaidState;
}

/** 지난번 미팅에서 나온 피드백(지난번 말씀)과 처리 상태. */
export function lastSaid(
  previous: Meeting | undefined,
  feedback: Feedback[],
  meetings: Meeting[],
): SaidItem[] {
  if (!previous) return [];
  const ordinal = meetingOrdinal(previous, meetings);
  return feedback
    .filter((item) => item.meetingId === previous.id && !item.archivedAt)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((item, index) => ({
      feedback: item,
      label: `${ordinal}-${index + 1}`,
      state: saidState(item.status),
    }));
}

function saidState(status: Feedback["status"]): SaidState {
  if (!isHandled(status)) return "left";
  if (status === "held") return "held";
  if (status === "unchanged") return "unchanged";
  return "reflected";
}

/** 홈 '할 일' 카드: 가져갈 것에 이미 든 할 일은 빼고 기한 가까운 순(기한 없는 것은 뒤). */
export function homeTasks(tasks: Task[], carryIds: string[]): Task[] {
  return tasks
    .filter((task) => !carryIds.includes(task.id))
    .sort(
      (a, b) =>
        (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999") ||
        a.createdAt.localeCompare(b.createdAt),
    );
}

export type SentState =
  "reply" | "changes" | "confirmed" | "partial" | "read" | "waiting";

export interface SentItem {
  request: ReviewRequest;
  /** 가장 최근에 보낸 때(최근 차수, 없으면 요청을 만든 때) */
  sentAt: string;
  state: SentState;
  /** 내가 아직 안 본 교수님 응답·댓글 수 */
  replies: number;
}

/**
 * 홈 '교수님께 보낸 것' 카드(프레임 993:285 아래 카드). 초안은 빼고 최근에 보낸 순.
 * 안 본 답장이 있으면 답장, 그다음 응답 결과(추가 수정 · 확인함 · 일부 응답), 응답이 없으면
 * 교수님이 열어 봤는지(읽음)로 나눕니다.
 */
export function sentReviews(
  data: Pick<
    WorkspaceData,
    "reviews" | "reviewItems" | "rounds" | "responses" | "reads"
  >,
  researchId: string,
  userId: string,
  unread: { requestId: string }[],
): SentItem[] {
  return data.reviews
    .filter(
      (request) =>
        request.researchId === researchId &&
        !request.archivedAt &&
        request.status !== "draft",
    )
    .map((request) => {
      const rounds = data.rounds.filter(
        (round) => round.requestId === request.id,
      );
      const sentAt =
        rounds
          .map((round) => round.createdAt)
          .sort()
          .at(-1) ?? request.createdAt;
      const replies = unread.filter(
        (event) => event.requestId === request.id,
      ).length;
      const progress = reviewListProgress(data, request.id);
      const read = data.reads.some(
        (entry) =>
          entry.userId !== userId &&
          rounds.some((round) => round.id === entry.roundId),
      );
      const state: SentState = replies
        ? "reply"
        : progress.state === "changes"
          ? "changes"
          : progress.state === "confirmed"
            ? "confirmed"
            : progress.state === "partial"
              ? "partial"
              : read
                ? "read"
                : "waiting";
      return { request, sentAt, state, replies };
    })
    .sort((a, b) => b.sentAt.localeCompare(a.sentAt));
}

/**
 * 홈 카드에 보일 줄을 고릅니다(가져갈 것·지난번 말씀은 3줄까지).
 * 남은 것(open)을 먼저 채우고, 자리가 남으면 끝난 것으로 채운 뒤 원래 순서를 지킵니다.
 */
export function topRows<T>(
  items: T[],
  max: number,
  isOpen: (item: T) => boolean,
): T[] {
  if (items.length <= max) return items;
  const picked = new Set<T>(items.filter(isOpen).slice(0, max));
  for (const item of items) {
    if (picked.size >= max) break;
    picked.add(item);
  }
  return items.filter((item) => picked.has(item));
}
