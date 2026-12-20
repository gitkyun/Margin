import { t } from "@/lib/i18n";
import { Fragment } from "react";
import { formatDate, type Milestone } from "@/lib/domain";
import {
  milestoneTimeline,
  todayLineIndex,
  type MilestoneWhen,
} from "@/lib/milestone-timeline";
import { Press } from "@/components/ui/press";
import "./planning.css";

/** 오른쪽 상태 글: 완료 · 오늘 · n일 남음 · n일 지남 · 날짜 미정(월별 표의 표시와 같은 말) */
function whenLabel(
  when: MilestoneWhen,
  days: number | null,
  done: boolean,
): string {
  if (done) return t("완료");
  if (days === null) return t("날짜 미정");
  if (when === "today") return t("오늘");
  return days > 0
    ? t("{count}일 남음", { count: days })
    : t("{count}일 지남", { count: -days });
}

/**
 * 주요 목표를 날짜순 목록으로 보여 줍니다(지난 것 · 오늘 선 · 다가올 것).
 * 앞의 마름모는 월별 표의 표시와 같아요: 빈 것=예정, 채운 것=완료, 빨간 테두리=기한 지남.
 * 줄을 누르면 목표 편집 창을 열어요. 완료 여부는 날짜와 따로 표시해요.
 */
export function MilestoneTimeline({
  milestones,
  today,
  phases = [],
  onOpen,
}: {
  milestones: Milestone[];
  /** YYYY-MM-DD */
  today: string;
  /** 목표가 속한 단계 이름을 함께 적을 때 */
  phases?: readonly { id: string; title: string }[];
  onOpen(milestone: Milestone): void;
}) {
  const items = milestoneTimeline(milestones, today);
  const line = todayLineIndex(items);
  const phaseTitle = new Map(phases.map((phase) => [phase.id, phase.title]));
  const todayLine = (
    <li className="milestone-today-line">
      {t("오늘 · {date}", { date: formatDate(today) })}
    </li>
  );
  return (
    <ol className="milestone-list" aria-label={t("주요 목표 시간순")}>
      {items.map(({ milestone, when, days, overdue }, index) => {
        const done = milestone.status === "done";
        const state = done ? "done" : overdue ? "overdue" : "planned";
        const meta = [
          milestone.dueDate ? formatDate(milestone.dueDate) : "",
          (milestone.phaseId && phaseTitle.get(milestone.phaseId)) || "",
        ]
          .filter(Boolean)
          .join(" · ");
        return (
          <Fragment key={milestone.id}>
            {index === line && todayLine}
            <li className="milestone-row" data-state={state} data-when={when}>
              <Press
                className="milestone-row-body"
                depth={1}
                onClick={() => onOpen(milestone)}
              >
                <span className="milestone-row-mark" aria-hidden="true">
                  <span className="roadmap-diamond" data-state={state} />
                </span>
                <span className="milestone-row-text">
                  <strong>{milestone.title}</strong>
                  {meta && <small>{meta}</small>}
                </span>
                <span className="milestone-row-when">
                  {whenLabel(when, days, done)}
                </span>
              </Press>
            </li>
          </Fragment>
        );
      })}
      {line === items.length && todayLine}
    </ol>
  );
}
