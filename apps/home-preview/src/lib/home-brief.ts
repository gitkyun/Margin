import type { ReviewNotification } from "./notifications";
import { commentDisplayText } from "./comment-display";
import { daysBetween } from "./datetime";
import { isHandled } from "./doc-margin";
import type {
  Feedback,
  Meeting,
  Question,
  ResearchPhase,
  ReviewRequest,
  ReviewRound,
  Task,
  WorkspaceData,
} from "./domain";
import { reviewListProgress, type ReviewListState } from "./review-progress";

/**
 * 홈 한 장 요약(피그마 프레임 993:285)에 쓰는 순수 계산입니다.
 * 화면은 "다음 미팅까지 며칠 · 가져갈 것 · 지난번 말씀" 세 가지만 보여 줍니다.
 */

/** 오늘(YYYY-MM-DD)부터 미팅 날까지 남은 날. 날짜가 없으면 null. */
export function daysUntil(
  date: string | null | undefined,
  today: string,
): number | null {
  if (!date) return null;
  return daysBetween(today, date);
}

/** 홈 머리의 단계 칸은 여덟 개까지. 더 많으면 지금 단계 앞뒤를 보여요. */
const STEP_MAX = 8;
export function phaseWindow<T>(phases: T[], currentIndex: number): T[] {
  const start = Math.max(
    0,
    Math.min(currentIndex - Math.floor(STEP_MAX / 2), phases.length - STEP_MAX),
  );
  return phases.slice(start, start + STEP_MAX);
}

/** 이 단계 기간 가운데 오늘까지 지난 만큼(0.1~1). 기간을 적지 않았으면 1입니다. */
export function phaseShare(
  phase: Pick<ResearchPhase, "startDate" | "dueDate">,
  today: string,
): number {
  if (!phase.startDate || !phase.dueDate) return 1;
  const whole = daysBetween(phase.startDate, phase.dueDate) ?? 0;
  const spent = daysBetween(phase.startDate, today) ?? 0;
  if (whole <= 0) return 1;
  return Math.min(1, Math.max(0.1, spent / whole));
}

/**
 * 다음 미팅 바로 전에 끝난 미팅. 다음 미팅이 없으면 가장 최근에 끝난 미팅입니다.
 * 붙여 넣은 서면 피드백은 미팅이 아니라서, 끝난 미팅이 하나도 없을 때만 대신 고릅니다.
 */
export function previousMeeting(
  meetings: Meeting[],
  next: Meeting | undefined,
): Meeting | undefined {
  const recorded = meetings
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
    );
  return (
    recorded.find((meeting) => meeting.recordType !== "written") ?? recorded[0]
  );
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
      (item) =>
        !item.archivedAt &&
        item.status !== "cancelled" &&
        item.date &&
        (item.recordType !== "written" || item.id === meeting.id),
    )
    .sort((a, b) =>
      `${a.date}${a.time ?? ""}`.localeCompare(`${b.date}${b.time ?? ""}`),
    );
  const index = ordered.findIndex((item) => item.id === meeting.id);
  return index < 0 ? ordered.length + 1 : index + 1;
}

/** 가져갈 것 한 줄. `ready`는 준비함 표시(미팅의 preparedIds)이고 할 일 완료와는 따로예요. */
export type CarryItem =
  | { kind: "task"; id: string; title: string; ready: boolean; task: Task }
  | {
      kind: "question";
      id: string;
      title: string;
      ready: boolean;
      question: Question;
    };

/** 다음 미팅에 가져갈 것: 이어 둔 할 일과 여쭤볼 질문. 보관한 것은 뺍니다. */
export function carryItems(
  next: Meeting,
  tasks: Task[],
  questions: Question[],
): CarryItem[] {
  const prepared = new Set(next.preparedIds ?? []);
  const items: CarryItem[] = [];
  for (const id of next.taskIds) {
    const task = tasks.find((item) => item.id === id && !item.archivedAt);
    if (task)
      items.push({
        kind: "task",
        id,
        title: task.title,
        ready: prepared.has(id),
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
        ready: prepared.has(id),
        question,
      });
  }
  return items;
}

/** 준비함 표시를 켜거나 끈 미팅. 가져갈 목록에서 빠진 id는 함께 지웁니다. */
export function togglePrepared(meeting: Meeting, id: string): Meeting {
  const live = new Set([...meeting.taskIds, ...meeting.questionIds]);
  const current = (meeting.preparedIds ?? []).filter((item) => live.has(item));
  return {
    ...meeting,
    preparedIds: current.includes(id)
      ? current.filter((item) => item !== id)
      : [...current, id],
  };
}

export type SaidState = "reflected" | "held" | "unchanged" | "left";

export interface SaidItem {
  feedback: Feedback;
  /** "6-1"처럼 미팅 번호-순서 */
  label: string;
  state: SaidState;
}

/** 교수님이 이 검토에 남긴 말 한 건(홈 '교수님께 보낸 것'의 말풍선) */
export interface SentAnswer {
  text: string;
  at: string;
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
  "reply" | "changes" | "confirmed" | "partial" | "waiting";

export interface SentItem {
  request: ReviewRequest;
  /** 가장 최근에 보낸 때(최근 차수, 없으면 요청을 만든 때) */
  sentAt: string;
  /** 안 본 답장이 있으면 답장, 없으면 검토 결과(휴대폰 홈의 한 단어) */
  state: SentState;
  /** 답장을 봤는지와 관계없는 검토 결과 */
  result: ReviewListState;
  /** 내가 아직 안 본 교수님 응답·댓글 수 */
  replies: number;
  /** 가장 최근 차수(없으면 1). 응답 문구가 차수에 따라 달라요(responseLabelsFor). */
  round: number;
}

/**
 * 홈 '교수님께 보낸 것' 카드(프레임 993:285 아래 카드). 초안은 빼고 최근에 보낸 순.
 * 안 본 답장이 있으면 답장, 그다음 응답 결과(추가 수정 · 확인함 · 일부 응답), 응답이 없으면
 * 열람 여부와 관계없이 응답 전으로 표시합니다.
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
      const state: SentState = replies
        ? "reply"
        : progress.state === "changes"
          ? "changes"
          : progress.state === "confirmed"
            ? "confirmed"
            : progress.state === "partial"
              ? "partial"
              : "waiting";
      const round = Math.max(1, ...rounds.map((item) => item.number));
      return { request, sentAt, state, result: progress.state, replies, round };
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

/**
 * 홈 말풍선에 보일 교수님 말. 항목마다 가장 최근 차수만 보고, 더 고쳐야 하는 의견을 먼저, 그다음 최근에 남긴 것을 고릅니다.
 * 글 없이 결과만 남겼으면 보일 말이 없습니다(결과는 오른쪽 상태 글자가 말해요).
 */
export function sentAnswer(
  data: Pick<WorkspaceData, "rounds" | "responses" | "comments">,
  request: Pick<ReviewRequest, "id" | "professorId">,
): SentAnswer | undefined {
  const latest = new Map<string, ReviewRound>();
  for (const round of data.rounds) {
    if (round.requestId !== request.id) continue;
    const seen = latest.get(round.itemId);
    if (!seen || round.number > seen.number) latest.set(round.itemId, round);
  }
  const rounds = new Set([...latest.values()].map((round) => round.id));
  const words = [
    ...data.responses
      .filter((entry) => rounds.has(entry.roundId))
      .map((entry) => ({
        text: entry.comment.trim(),
        at: entry.updatedAt,
        again: entry.result === "changes_requested",
      })),
    ...data.comments
      .filter(
        (entry) =>
          rounds.has(entry.roundId) &&
          !entry.deletedAt &&
          !!request.professorId &&
          entry.userId === request.professorId,
      )
      .map((entry) => ({
        text: commentDisplayText(entry.body).trim(),
        at: entry.createdAt,
        again: false,
      })),
  ].filter((entry) => entry.text);
  words.sort(
    (a, b) => Number(b.again) - Number(a.again) || b.at.localeCompare(a.at),
  );
  return words[0] && { text: words[0].text, at: words[0].at };
}

/** 현재 차수에서 읽을 의견이 하나로 특정될 때에만 바로 갑니다. */
export function homeReply(
  item: Pick<SentItem, "request" | "round">,
  events: ReviewNotification[],
): ReviewNotification | undefined {
  const replies = events.filter((e) =>
    e.requestId === item.request.id && e.kind !== "round",
  );
  const unread = replies.filter((e) => !e.readAt);
  const candidates = unread.length ? unread : replies.filter((e) => e.roundNumber === item.round);
  if (candidates.length === 1 && candidates[0].roundNumber === item.round)
    return candidates[0];
}
