import { t } from "@/lib/i18n";
import {
  Fragment,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Checkbox } from "@montage-ui/core";
import { DrawnCheck } from "@/components/DrawnCheck";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { RowUndoButton, TaskRowFrame } from "@/components/TaskRowFrame";
import type { useTaskRowMotion } from "@/components/task-row-motion";
import type { useTaskCompletion } from "@/lib/use-task-completion";
import type { DetailHistoryState } from "@/lib/item-detail";
import { taskDueLabel } from "@/lib/task-groups";
import { addDays } from "@/lib/datetime";
import {
  feedbackLabels,
  now,
  responseLabels,
  type Feedback,
  type Task,
  type WorkspaceData,
} from "@/lib/domain";
import { selectNextMeeting } from "@/lib/home-meeting";
import {
  RowContextMenu,
  RowMoreMenu,
  rowMenuLabel,
  type RowAction,
} from "@/components/row-actions/RowActions";
import { useWorkspace } from "@/lib/workspace";
import { friendlyError } from "@/lib/supabase";
import { TaskCreateDialog, type TaskCreateContext } from "./TaskCreateDialog";
import "./tasks.css";

type Completion = ReturnType<typeof useTaskCompletion>;

/**
 * 공통 할 일 줄(IA v2 06 §3: `TaskRow`). 체크 · 제목 · 기한 · 출처.
 * 체크·되돌리기·효과음·휴대폰 밀어서 끝내기는 `useTaskCompletion`으로 모든 화면이 같습니다.
 * 줄을 누르면 지금 화면 위에 항목 상세(`?detail=task:<id>`)가 열립니다.
 */
export function TaskRow({
  task,
  today,
  source,
  excerpt,
  completion,
  rowMotion,
  swipeable = false,
}: {
  task: Task;
  today: string;
  source?: string;
  excerpt?: string;
  completion: Completion;
  rowMotion: ReturnType<typeof useTaskRowMotion>;
  swipeable?: boolean;
}) {
  const done = task.status === "done";
  const due = taskDueLabel(task.dueDate, today);
  const [changing, setChanging] = useState(false);
  const changingRef = useRef(false);
  const openerId = useId();
  const detailState: DetailHistoryState & { openerId: string } = {
    layer: "detail",
    depth: 1,
    openerId,
  };
  const busy = changing || completion.busy.has(task.id);
  const recent = completion.recent.get(task.id);
  const { data, save, user } = useWorkspace();
  const navigate = useNavigate();
  const research = data.researches.find((r) => r.id === task.researchId);
  const canEdit = !!research && !research.archivedAt && (
    research.ownerId === user.id ||
    data.members.some((m) => m.userId === user.id && m.researchId === research.id && m.status === "active")
  );
  const nextMeeting = selectNextMeeting(
    data.meetings.filter((m) => m.researchId === task.researchId && !m.archivedAt),
    research?.nextMeetingId,
  );

  async function update(patch: Partial<Task>, message: string) {
    if (changingRef.current || busy || !canEdit) return;
    changingRef.current = true;
    setChanging(true);
    try {
      const saved = await save("tasks", { ...task, ...patch });
      toast.success(message, {
        duration: 6000,
        action: {
          label: t("되돌리기"),
          onClick: () => void save("tasks", { ...task, updatedAt: saved.updatedAt })
            .catch((error) => toast.error(friendlyError(error))),
        },
      });
    } catch (error) {
      toast.error(friendlyError(error));
    } finally {
      changingRef.current = false;
      setChanging(false);
    }
  }
  async function bringToNext() {
    if (!nextMeeting || nextMeeting.taskIds.includes(task.id) || changingRef.current || busy) return;
    changingRef.current = true;
    setChanging(true);
    try {
      await save("meetings", { ...nextMeeting, taskIds: [...nextMeeting.taskIds, task.id] });
      toast.success(t("이 미팅에 가져갔어요."));
    } catch (error) {
      toast.error(friendlyError(error));
    } finally {
      changingRef.current = false;
      setChanging(false);
    }
  }
  const postpone = (days: number, label: string) =>
    void update({ dueDate: addDays(today, days) }, label);
  const actions: RowAction[] = task.archivedAt || !canEdit || busy
    ? []
    : [
        {
          id: "toggle",
          label: done ? t("완료 취소") : t("완료"),
          icon: done ? "undo" : "check",
          onSelect: () => void completion.toggle(task),
        },
        ...(done
          ? []
          : [
              {
                id: "tomorrow",
                label: t("내일로 미루기"),
                icon: "clock",
                swipe: "end" as const,
                onSelect: () => postpone(1, t("기한을 내일로 바꿨어요.")),
              },
              {
                id: "next-week",
                label: t("다음 주로 미루기"),
                icon: "calendar",
                onSelect: () => postpone(7, t("다음 주로 미뤘어요.")),
              },
            ]),
        {
          id: "priority",
          label:
            task.priority === "high"
              ? t("우선순위 낮추기")
              : t("우선순위 높이기"),
          icon: "flag",
          separated: true,
          onSelect: () =>
            void update(
              { priority: task.priority === "high" ? "normal" : "high" },
              task.priority === "high"
                ? t("우선순위를 낮췄어요.")
                : t("우선순위를 높였어요."),
            ),
        },
        {
          id: "open",
          label: t("할 일 수정"),
          icon: "edit",
          onSelect: () =>
            navigate(
              { search: detailSearch(task.id) },
              { state: detailState },
            ),
        },
        {
          id: "archive",
          label: t("보관"),
          icon: "trash",
          separated: true,
          onSelect: () => void update({ archivedAt: now() }, t("보관했어요.")),
        },
        ...(nextMeeting && !nextMeeting.taskIds.includes(task.id)
          ? [{
              id: "bring",
              label: t("다음 미팅에 가져가기"),
              icon: "calendar",
              onSelect: () => void bringToNext(),
            }]
          : []),
      ];
  const postponeAction = actions.find((a) => a.swipe === "end");
  const metaItems: ReactNode[] = [];
  if (due) {
    metaItems.push(
      <span
        key="due"
        className={due.overdue && !done ? "task-line-overdue" : undefined}
      >
        {due.text}
      </span>,
    );
  }
  if (source)
    metaItems.push(
      <span key="source" className="task-line-source">
        {source}
      </span>,
    );
  if (task.priority === "high") {
    metaItems.push(
      <span
        key="priority"
        className="task-line-priority"
        data-quiet={(due?.overdue && !done) || undefined}
      >
        {t("우선순위 높음")}
      </span>,
    );
  }
  return (
    <RowContextMenu actions={actions}>
      <div className="task-row-ctx">
        <TaskRowFrame
          rowMotion={rowMotion}
          className={`task-line ${done ? "is-complete" : ""}`}
          swipeable={swipeable && canEdit && !task.archivedAt && !busy}
          done={done}
          onSwipe={() => void completion.toggle(task)}
          swipeEnd={
            postponeAction
              ? {
                  label: postponeAction.label,
                  icon: postponeAction.icon,
                  onSwipe: postponeAction.onSelect,
                }
              : undefined
          }
        >
          <Checkbox
            checked={done}
            onCheckedChange={() => void completion.toggle(task)}
            disabled={!canEdit || !!task.archivedAt || busy}
            icon={<DrawnCheck />}
            className={recent ? "task-check-draw task-line-check" : "task-line-check"}
            aria-label={t("{title} 완료", { title: task.title })}
          />
          <Link
            id={openerId}
            className="task-line-text"
            to={{ search: detailSearch(task.id) }}
            state={detailState}
          >
            <strong>
              <span className="task-line-title">{task.title}</span>
            </strong>
            {metaItems.length > 0 && (
              <small className="task-line-meta">
                {metaItems.map((item, index) => (
                  <Fragment key={index}>
                    {index > 0 && " · "}
                    {item}
                  </Fragment>
                ))}
              </small>
            )}
            {excerpt && <span className="task-source-quote">“{excerpt}”</span>}
          </Link>
          {recent !== undefined && (
            <RowUndoButton
              title={task.title}
              completedAt={recent}
              onUndo={() => void completion.undo(task.id)}
            />
          )}
          <span className="task-line-more">
            <RowMoreMenu label={rowMenuLabel(task.title)} actions={actions} />
          </span>
        </TaskRowFrame>
      </div>
    </RowContextMenu>
  );
}

/** 지금 주소의 검색어에 상세만 바꿔 넣은 값(줄의 링크) */
function detailSearch(id: string, kind: "task" | "feedback" = "task"): string {
  const params = new URLSearchParams(window.location.search);
  params.set("detail", `${kind}:${id}`);
  return `?${params.toString()}`;
}

const FEEDBACK_DETAIL_STATE: DetailHistoryState = { layer: "detail", depth: 1 };

/**
 * 공통 피드백 줄(할 일 옆 창 · 전체 할 일 화면). 할 일 줄과 같은 여백·시작선·메타 문법을 씁니다.
 * 긴 글은 2줄에서 말줄임하고, 누르면 지금 화면 위에 항목 상세(`?detail=feedback:<id>`)가 열립니다.
 */
export function FeedbackRow({
  data,
  feedback,
  showMeeting = true,
}: {
  data: WorkspaceData;
  feedback: Feedback;
  /** 이미 미팅 이름으로 묶인 목록에서는 미팅 이름을 중복 표기하지 않습니다. */
  showMeeting?: boolean;
}) {
  const meetingTitle =
    showMeeting && feedback.meetingId
      ? data.meetings.find((item) => item.id === feedback.meetingId)?.title
      : undefined;
  const tasks = data.tasks.filter(
    (task) => task.feedbackIds.includes(feedback.id) && !task.archivedAt,
  );
  const done = tasks.filter((task) => task.status === "done").length;
  const results = data.results
    .filter((result) => result.feedbackIds.includes(feedback.id))
    .map((result) => result.id);
  const items = data.reviewItems.filter(
    (item) => item.resultId !== null && results.includes(item.resultId),
  );
  const round = data.rounds
    .filter((item) => items.some((reviewItem) => reviewItem.id === item.itemId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  const response = round
    ? data.responses
        .filter((item) => item.roundId === round.id)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]
    : undefined;
  const metaParts: string[] = [];
  metaParts.push(feedbackLabels[feedback.status]);
  if (tasks.length > 0) {
    metaParts.push(t("할 일 {done}/{total}", { done, total: tasks.length }));
  }
  return (
    <Link
      className="task-line task-line-feedback"
      to={{ search: detailSearch(feedback.id, "feedback") }}
      state={FEEDBACK_DETAIL_STATE}
    >
      <span className="task-feedback-lead" aria-hidden="true">
        <Icon name="quote" size={16} />
      </span>
      <span className="task-line-text">
        <strong title={feedback.title}>{feedback.title}</strong>
        <small className="task-line-meta">
          {meetingTitle && (
            <>
              <span className="task-line-source">{meetingTitle}</span>
              {" · "}
            </>
          )}
          {metaParts.join(" · ")}
        </small>
      </span>
      {response && (
        <span
          className="task-line-badge"
          data-result={response.result}
        >
          {responseLabels[response.result]}
        </span>
      )}
    </Link>
  );
}

/**
 * 맨 위 한 줄 입력(06 §3.1). Enter로 저장하고 이어서 다음 줄을 쓰며, Esc로 닫습니다.
 * 한글 조합 중 Enter는 저장하지 않습니다.
 */
export function QuickTaskInput({
  onAdd,
  onClose,
  note,
  details,
}: {
  /** 실패하면 스스로 안내(toast)를 띄운 뒤 던지세요. 던지면 적은 글이 남아요. */
  onAdd(title: string): Promise<void>;
  onClose(): void;
  /** 입력 줄 아래 한 줄 안내(예: 이어 둘 피드백) */
  note?: string;
  details?: TaskCreateContext;
}) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  async function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== "Enter") return;
    event.preventDefault();
    const title = text.trim();
    if (!title || busy) return;
    setBusy(true);
    try {
      await onAdd(title);
      setText("");
    } catch {
      // 실패 안내는 onAdd가 이미 띄웠어요(세 호출처 모두 toast 뒤 다시 던짐).
      // 여기서는 적은 글을 그대로 두어 다시 Enter로 저장할 수 있게만 합니다.
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="task-quick-add">
      <input
        autoFocus
        value={text}
        maxLength={200}
        disabled={busy}
        aria-label={t("새 할 일 제목")}
        placeholder={t("할 일을 적고 Enter")}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => void onKeyDown(event)}
      />
      {note && <small className="task-quick-add-note">{note}</small>}
      {details && (
        <Button variant="ghost" size="sm" type="button" disabled={busy} onClick={() => setShowDetails(true)}>
          {t("할 일 세부 정보")}
        </Button>
      )}
      {details && showDetails && (
        <TaskCreateDialog
          context={details}
          initialTitle={text}
          onClose={() => setShowDetails(false)}
          onSaved={onClose}
        />
      )}
    </div>
  );
}
