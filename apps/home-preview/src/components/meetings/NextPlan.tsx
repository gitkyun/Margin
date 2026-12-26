import { useState } from "react";
import { usePaper } from "@/components/margin/Paper";
import { t } from "@/lib/i18n";
import { formatDate, type Meeting } from "@/lib/domain";
import { useWorkspace } from "@/lib/workspace";
import { useTaskCompletion } from "@/lib/use-task-completion";
import { useTaskRowMotion } from "@/components/task-row-motion";
import { QuickTaskInput, TaskRow } from "@/components/tasks/TaskRow";
import { BlankSlot } from "@/components/ui/blank-slot";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icons";
import { SectionCount } from "@/components/common";
import { recordItems } from "@/lib/record-view";
import { seoulToday } from "@/lib/home-meeting";
import { SuggestionRows, type Organize } from "./OrganizeParts";
import { createTask } from "./RecordSide";

const QUOTE_MAX = 40;

/** 이 미팅 다음에 잡힌 미팅: 같은 연구의 미팅 가운데 날짜가 더 늦은 첫 번째(취소·보관·서면 제외) */
export function meetingAfter(
  meeting: Pick<Meeting, "id" | "researchId" | "date">,
  meetings: readonly Meeting[],
): Meeting | undefined {
  if (!meeting.date) return undefined;
  const from = meeting.date;
  return meetings
    .filter(
      (item) =>
        item.id !== meeting.id &&
        item.researchId === meeting.researchId &&
        !item.archivedAt &&
        item.status !== "cancelled" &&
        (item.recordType ?? "meeting") === "meeting" &&
        !!item.date &&
        item.date > from,
    )
    .sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""))[0];
}

/**
 * 정리 탭 맨 위 '다음 미팅까지'(D14 B): 학생이 고른 할 일만 먼저 보이고, AI 제안은 아래에 접어 둡니다.
 * AI가 정리하지 못해도 메모는 그대로이고 '할 일 추가'로 직접 채울 수 있어요.
 */
export function NextPlan({
  meeting,
  organize,
  marked,
  canRun,
}: {
  meeting: Meeting;
  organize: Organize;
  /** 여백에 의견이 달린 할 일. 이름에 형광펜을 긋습니다. */
  marked?: ReadonlySet<string>;
  /** 메모나 내 녹음이 있는지 */
  canRun: boolean;
}) {
  const paper = usePaper();
  const { data, save, remove } = useWorkspace();
  const completion = useTaskCompletion(save);
  const rowMotion = useTaskRowMotion();
  const [adding, setAdding] = useState(false);
  const today = seoulToday();
  const tasks = recordItems(meeting, data).tasks;
  const next = meetingAfter(meeting, data.meetings);
  const canSuggest =
    canRun &&
    !organize.running &&
    !organize.error &&
    !organize.blocked &&
    !organize.suggestions.length;
  const quote = (text?: string) =>
    text
      ? t("원문 “{quote}”", {
          quote:
            text.length > QUOTE_MAX ? `${text.slice(0, QUOTE_MAX)}…` : text,
        })
      : undefined;

  return (
    <section className="surface next-plan" aria-labelledby="next-plan-heading">
      {/* 구획 행동은 다른 구획처럼 제목 줄 오른쪽 끝 하나(D-PRD-22: 고른 할 일이 맨 위) */}
      <div className="section-heading">
        <h2 id="next-plan-heading">
          {t("다음 미팅까지")}
          <SectionCount value={tasks.length} />
          {next?.date && (
            <span className="next-plan-date">{formatDate(next.date)}</span>
          )}
        </h2>
        <span className="section-heading-actions">
          {canSuggest && tasks.length > 0 && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => void organize.run()}
            >
              <Icon name="sparkles" variant="fill" size={15} />
              {t("기록에서 할 일 찾기")}
            </Button>
          )}
          {!adding && (
            <Button size="sm" variant="ghost" onClick={() => setAdding(true)}>
              <Icon name="plus" size={16} />
              {t("할 일 추가")}
            </Button>
          )}
        </span>
      </div>
      {tasks.length > 0 && (
        <div className={paper === "off" ? "next-plan-list" : "next-plan-list task-rows-plain"}>
          {tasks.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              marked={marked?.has(task.id)}
              today={today}
              source={quote(task.sourceQuote)}
              sourceIcon="quote"
              completion={completion}
              rowMotion={rowMotion}
            />
          ))}
        </div>
      )}
      {/* 고른 할 일이 없고 찾을 기록이 있으면, 빈 문장 대신 바로 찾는 칸을 둡니다. */}
      {canSuggest && !tasks.length && !adding && (
        <BlankSlot icon="sparkles" onClick={() => void organize.run()}>
          {t("기록에서 할 일 찾기")}
        </BlankSlot>
      )}
      {adding && (
        <QuickTaskInput
          onAdd={(title) =>
            createTask(save, remove, meeting.researchId, title, {
              sourceRecordId: meeting.id,
            })
          }
          onClose={() => setAdding(false)}
          details={{ researchId: meeting.researchId }}
        />
      )}
      {organize.running ? (
        <div className="next-plan-ai" role="status">
          <span>{t("기록에서 할 일을 찾고 있어요")}</span>
          <Button size="sm" variant="ghost" onClick={organize.stop}>
            {t("멈추기")}
          </Button>
        </div>
      ) : organize.error ? (
        <div className="next-plan-ai" role="alert">
          <p>{organize.error}</p>
          <p className="record-side-note">
            {t("메모는 그대로 있어요. 할 일은 직접 추가할 수 있어요.")}
          </p>
          <Button
            size="sm"
            variant="outline"
            disabled={!!organize.blocked || !canRun}
            onClick={() => void organize.run()}
          >
            {t("다시 시도")}
          </Button>
        </div>
      ) : null}
      <SuggestionRows meeting={meeting} organize={organize} />
    </section>
  );
}
