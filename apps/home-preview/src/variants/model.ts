import { useMemo, useRef } from "react";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import { fromWallClock, formatDate, formatTime } from "@/lib/datetime";
import { recordBase, type Meeting, type Question, type Task } from "@/lib/domain";
import { friendlyError } from "@/lib/supabase";
import { canEditResearch } from "@/lib/review-permissions";
import { useWorkspace } from "@/lib/workspace";
import { useTaskCompletion } from "@/lib/use-task-completion";
import { usePreparedToggle } from "@/lib/use-prepared-toggle";
import { myRemainingTasks, taskDueLabel } from "@/lib/task-groups";
import { seoulNowTime, seoulToday, selectNextMeeting } from "@/lib/home-meeting";
import { selectHomeAction, type HomeAction } from "@/lib/home-action";
import { notificationHref, unreadReviewNotifications } from "@/lib/notifications";
import { useOptionalRecorder } from "@/components/recording/RecordingProvider";
import {
  carryItems,
  daysUntil,
  homeTasks,
  lastSaid,
  previousMeeting,
  sentReviews,
  type CarryItem,
  type SaidState,
} from "@/lib/home-brief";

/**
 * 세 시안이 함께 쓰는 연구 하나의 하루. 화면마다 계산을 새로 짜지 않고
 * 지금 홈·달력이 쓰는 계산(home-brief·home-action·task-groups)을 그대로 부릅니다.
 */

export type DayKind = "meeting" | "task" | "phase" | "milestone" | "submission";

export interface DayItem {
  key: string;
  kind: DayKind;
  title: string;
  date: string;
  /** "14:00". 하루 종일이면 없음 */
  time?: string;
  done?: boolean;
  href: string;
  task?: Task;
  meeting?: Meeting;
}

const KIND_ORDER: Record<DayKind, number> = { submission: 0, milestone: 1, phase: 2, task: 4, meeting: 3 };

export function kindLabel(kind: DayKind): string {
  return {
    meeting: t("미팅"),
    task: t("할 일"),
    phase: t("단계 목표일"),
    milestone: t("주요 목표"),
    submission: t("투고 또는 제출 목표일"),
  }[kind];
}

export function saidLabel(state: SaidState): string {
  return {
    reflected: t("반영"),
    held: t("보류"),
    unchanged: t("그대로 둠"),
    left: t("남음"),
  }[state];
}

/** "14:00" → 시각 표기 설정에 맞춘 글자 */
export function clockLabel(date: string, time?: string | null): string {
  const at = time ? fromWallClock(`${date}T${time}`) : null;
  return at ? formatTime(at) : "";
}

/** "12월 20일 (일) 오후 2:00". 시각이 없으면 날짜만 */
export function meetingWhen(meeting: Meeting): string {
  if (!meeting.date) return t("날짜 미정");
  return [formatDate(meeting.date), clockLabel(meeting.date, meeting.time)].filter(Boolean).join(" ");
}

/** 가져갈 것 한 줄의 덧붙임: 할 일은 기한, 질문은 '질문'. 모든 줄에 같은 '할 일'을 반복하지 않습니다. */
export function carryNote(item: CarryItem, today: string): { text: string; late: boolean } | null {
  if (item.kind === "question") return { text: t("질문"), late: false };
  const due = item.ready ? null : taskDueLabel(item.task.dueDate, today);
  return due ? { text: due.text, late: due.overdue } : null;
}

export function compareItems(a: DayItem, b: DayItem): number {
  return (
    a.date.localeCompare(b.date) ||
    (a.time ?? "").localeCompare(b.time ?? "") ||
    KIND_ORDER[a.kind] - KIND_ORDER[b.kind] ||
    a.title.localeCompare(b.title)
  );
}

export function useResearch(researchId: string) {
  const { data, user, save, remove } = useWorkspace();
  const recorder = useOptionalRecorder();
  const completion = useTaskCompletion(save);
  const today = seoulToday();
  const base = `/r/${researchId}`;
  const research = data.researches.find((item) => item.id === researchId);

  const meetings = useMemo(
    () =>
      data.meetings.filter(
        (item) => item.researchId === researchId && !item.archivedAt && item.status !== "cancelled",
      ),
    [data.meetings, researchId],
  );
  const next = selectNextMeeting(meetings, research?.nextMeetingId);
  const togglePrepared = usePreparedToggle(next);
  const canEdit = !!research && !research.archivedAt && canEditResearch(research, user.id, data);

  const feedback = data.feedback.filter((item) => item.researchId === researchId);
  const carry = next
    ? carryItems(next, data.tasks.filter((task) => task.researchId === researchId), data.questions)
    : [];
  const previous = previousMeeting(meetings, next);
  const said = lastSaid(previous, feedback, meetings);
  const remaining = myRemainingTasks(data, researchId, user.id);
  // 방금 끝낸 줄은 되돌릴 수 있는 동안 제자리에 둡니다. 개수는 남은 것만 셉니다.
  const settling = data.tasks.filter(
    (task) =>
      task.researchId === researchId &&
      !task.archivedAt &&
      task.status === "done" &&
      (completion.held.has(task.id) || completion.recent.has(task.id)),
  );
  const questions: Question[] = data.questions.filter(
    (item) => item.researchId === researchId && !item.archivedAt && item.status === "open",
  );
  const updates = unreadReviewNotifications(data, user, researchId);
  const sent = sentReviews(data, researchId, user.id, updates);

  const action: HomeAction = selectHomeAction({
    base,
    today,
    now: seoulNowTime(),
    recordingMeetingId:
      recorder?.session?.researchId === researchId &&
      (recorder.state === "recording" || recorder.state === "paused")
        ? recorder.session.meetingId
        : null,
    next,
    meetings,
    feedback,
    unreadChangesRequested: updates
      .filter((event) => event.kind === "response" && event.tone === "amber")
      .map((event) => ({ title: event.title, href: notificationHref(event), createdAt: event.createdAt })),
  });

  const items = useMemo(() => {
    const list: DayItem[] = [];
    if (research?.submissionDate)
      list.push({
        key: "submission",
        kind: "submission",
        title: t("투고 또는 제출 목표일"),
        date: research.submissionDate,
        href: "?tab=calendar&settings=research",
      });
    for (const meeting of meetings)
      if (meeting.date)
        list.push({
          key: `meeting:${meeting.id}`,
          kind: "meeting",
          title: meeting.title,
          date: meeting.date,
          time: meeting.time ?? undefined,
          done: meeting.status === "recorded",
          href: `${base}/meetings/${meeting.id}`,
          meeting,
        });
    for (const task of data.tasks)
      if (task.researchId === researchId && !task.archivedAt && task.dueDate)
        list.push({
          key: `task:${task.id}`,
          kind: "task",
          title: task.title,
          date: task.dueDate,
          done: task.status === "done",
          href: `?tab=calendar&detail=${encodeURIComponent(`task:${task.id}`)}`,
          task,
        });
    for (const phase of data.phases)
      if (phase.researchId === researchId && !phase.archivedAt && phase.dueDate)
        list.push({
          key: `phase:${phase.id}`,
          kind: "phase",
          title: phase.title,
          date: phase.dueDate,
          done: phase.status === "done",
          href: `${base}/flow?phase=${phase.id}`,
        });
    for (const milestone of data.milestones)
      if (milestone.researchId === researchId && !milestone.archivedAt && milestone.dueDate)
        list.push({
          key: `milestone:${milestone.id}`,
          kind: "milestone",
          title: milestone.title,
          date: milestone.dueDate,
          done: milestone.status === "done",
          href: `${base}/flow`,
        });
    return list.sort(compareItems);
  }, [base, data.milestones, data.phases, data.tasks, meetings, research?.submissionDate, researchId]);

  async function addTask(title: string, patch: Partial<Task> = {}) {
    try {
      const task = await save("tasks", {
        ...recordBase(researchId),
        origin: "manual",
        title,
        description: "",
        status: "todo",
        dueDate: null,
        priority: "normal",
        visibility: "private",
        feedbackIds: [],
        ...patch,
      } as Task);
      toast.success(t("할 일을 추가했어요."), {
        duration: 6000,
        action: { label: t("되돌리기"), onClick: () => void remove("tasks", task.id) },
      });
    } catch (error) {
      toast.error(friendlyError(error));
      throw error;
    }
  }

  // 날짜 옮기기는 한 번에 하나씩. 저장 중인 항목을 다시 끌면 앞 저장이 끝난 뒤에 옮깁니다.
  const moving = useRef(new Set<string>());
  async function moveItem(item: DayItem, date: string | null, time?: string | null) {
    if (moving.current.has(item.key)) return;
    moving.current.add(item.key);
    try {
      if (item.task) {
        const task = item.task;
        if (task.dueDate === date) return;
        const saved = await save("tasks", { ...task, dueDate: date });
        toast.success(
          date ? t("기한을 {date}로 바꿨어요.", { date: formatDate(date) }) : t("기한을 지웠어요."),
          {
            duration: 6000,
            action: {
              label: t("되돌리기"),
              onClick: () =>
                void save("tasks", { ...task, updatedAt: saved.updatedAt }).catch((error) =>
                  toast.error(friendlyError(error)),
                ),
            },
          },
        );
      } else if (item.meeting && date) {
        const meeting = item.meeting;
        const at = time === undefined ? meeting.time : time;
        if (meeting.date === date && meeting.time === at) return;
        const saved = await save("meetings", { ...meeting, date, time: at });
        toast.success(
          t("미팅을 {when}로 옮겼어요.", { when: meetingWhen({ ...meeting, date, time: at }) }),
          {
            duration: 6000,
            action: {
              label: t("되돌리기"),
              onClick: () =>
                void save("meetings", { ...meeting, updatedAt: saved.updatedAt }).catch((error) =>
                  toast.error(friendlyError(error)),
                ),
            },
          },
        );
      }
    } catch (error) {
      toast.error(friendlyError(error));
    } finally {
      moving.current.delete(item.key);
    }
  }

  return {
    data,
    user,
    research,
    base,
    today,
    canEdit,
    meetings,
    next,
    days: next ? daysUntil(next.date, today) : null,
    carry,
    ready: carry.filter((item) => item.ready).length,
    togglePrepared,
    previous,
    said,
    /** 남은 할 일(방금 끝낸 줄 포함), 가져갈 것과 겹치지 않게 뺀 목록, 남은 개수 */
    tasks: homeTasks([...remaining, ...settling], []),
    otherTasks: homeTasks([...remaining, ...settling], next?.taskIds ?? []),
    remainingCount: remaining.length,
    questions,
    sent,
    action,
    items,
    completion,
    addTask,
    moveItem,
  };
}

export type ResearchModel = ReturnType<typeof useResearch>;

/** 홈의 주 행동. 다음 미팅에 이어지는 행동이 아니면 '미팅 준비하기'를 둡니다(지금 홈과 같은 규칙). */
export function leadAction(model: Pick<ResearchModel, "action" | "next" | "base">): {
  label: string;
  href: string;
} {
  const { action, next, base } = model;
  if (!next) return { label: t("다음 미팅 잡기"), href: `${base}/meetings?new=1` };
  if (["return_to_recording", "record_meeting", "prepare_meeting"].includes(action.kind))
    return { label: action.label, href: action.href };
  return { label: t("미팅 준비하기"), href: `${base}/meetings/${next.id}?tab=prepare` };
}
