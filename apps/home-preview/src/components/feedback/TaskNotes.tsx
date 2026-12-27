import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Baseline } from "@/components/margin/Paper";
import { RecordSource, type SourceKind } from "@/components/margin/RecordSource";
import { isHandled } from "@/lib/doc-margin";
import { DETAIL_STATE, detailSearch } from "@/lib/item-detail";
import { type Feedback, type Meeting, type Task, type WorkspaceData } from "@/lib/domain";
import { t } from "@/lib/i18n";
import { locateSource } from "@/lib/source-anchors";
import { FeedbackStory } from "./FeedbackStory";
import { feedbackHistory } from "./history";
import "./task-notes.css";

/** 의견이 어느 기록에서 나왔는지. 지금 보는 미팅의 것이면 미팅 이름은 되풀이하지 않습니다. */
export function StorySource({
  feedback,
  meeting,
  here,
}: {
  feedback: Feedback;
  meeting?: Meeting;
  here?: boolean;
}) {
  const kind: SourceKind | null = feedback.audioSource
    ? "recording"
    : meeting?.recordType === "written"
      ? "written"
      : meeting && locateSource(feedback, meeting.memo, meeting.memoRevision)
        ? "memo"
        : null;
  const label =
    kind === "memo"
      ? t("미팅 메모")
      : kind === "recording"
        ? t("받아쓴 글")
        : kind === "written"
          ? t("서면 피드백")
          : t("피드백");
  const text = meeting && !here ? `${meeting.title} · ${label}` : label;
  return kind ? <RecordSource kind={kind} label={text} /> : text;
}

/** 할 일에 실제로 연결된, 아직 확인받지 않은 의견만 고릅니다. 한 의견은 처음 나온 할 일 옆에 한 번만 둡니다. */
export function taskNotes(tasks: readonly Task[], data: WorkspaceData) {
  const seen = new Set<string>();
  return tasks.flatMap((task) =>
    task.status === "done"
      ? []
      : task.feedbackIds.flatMap((id) => {
          const feedback = data.feedback.find((item) => item.id === id && !item.archivedAt);
          if (!feedback || seen.has(id)) return [];
          const { response, state } = feedbackHistory(data, feedback);
          if (state === "confirmed" || (!response && isHandled(feedback.status))) return [];
          if (!response && !feedback.sourceQuote?.trim()) return [];
          seen.add(id);
          return [
            {
              taskId: task.id,
              feedback,
              meeting: data.meetings.find((item) => item.id === feedback.meetingId),
            },
          ];
        }),
  );
}
export type TaskNote = ReturnType<typeof taskNotes>[number];

/** 여백에 의견이 달린 할 일의 이름. 글쓰기의 문단처럼 형광펜을 긋습니다. */
export function NoteMark({
  id,
  pointed,
  children,
}: {
  id: string;
  pointed?: boolean;
  children: ReactNode;
}) {
  return (
    <mark className="note-mark" data-pointed={pointed || undefined}>
      <Baseline source={id} />
      {children}
    </mark>
  );
}

export function TaskNotes({
  notes,
  meetingId,
  pointed,
  onPoint,
}: {
  notes: readonly TaskNote[];
  /** 지금 보는 미팅 */
  meetingId?: string;
  pointed?: string | null;
  onPoint?: (taskId: string | null) => void;
}) {
  const navigate = useNavigate();
  return notes.map(({ taskId, feedback, meeting }) => (
    <div
      key={feedback.id}
      className="task-note"
      data-note-id={taskId}
      data-pointed={pointed === taskId || undefined}
      onPointerEnter={onPoint ? () => onPoint(taskId) : undefined}
      onPointerLeave={onPoint ? () => onPoint(null) : undefined}
      onFocus={onPoint ? () => onPoint(taskId) : undefined}
      onBlur={onPoint ? () => onPoint(null) : undefined}
    >
      <FeedbackStory
        feedback={feedback}
        quoted
        source={
          <StorySource feedback={feedback} meeting={meeting} here={meeting?.id === meetingId} />
        }
        onOpen={() =>
          navigate({ search: detailSearch(`feedback:${feedback.id}`) }, { state: DETAIL_STATE })
        }
      />
    </div>
  ));
}
