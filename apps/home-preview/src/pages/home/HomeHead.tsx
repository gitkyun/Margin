import { Link } from "react-router-dom";
import { t } from "@/lib/i18n";
import { formatInstant } from "@/lib/datetime";
import type { Meeting, ResearchPhase } from "@/lib/domain";
import { daysUntil, phaseShare, phaseWindow } from "@/lib/home-brief";
import { meetingWhen } from "./meeting-when";

/**
 * 홈 머리. 왼쪽은 다음 미팅까지 남은 날과 그날 시각, 오른쪽은 연구가 지금 어느 단계인지.
 * 오른쪽은 시안 A대로 링크 하나이고, 전체 가운데 몇 번째인지는 글 대신 칸으로 보여요.
 */
export function HomeHead({
  base,
  next,
  today,
  phases,
  current,
}: {
  base: string;
  next?: Meeting;
  today: string;
  /** 순서대로 놓인 단계 */
  phases: ResearchPhase[];
  current?: ResearchPhase;
}) {
  const days = next ? daysUntil(next.date, today) : null;
  return (
    <header className="hm-head">
      <div className="hm-head-copy">
        <h1>
          {!next ? (
            t("다음 미팅이 아직 없어요")
          ) : days === null ? (
            t("다음 미팅 날짜를 정해 주세요")
          ) : days <= 0 ? (
            <>
              {t("오늘은")} <em>{t("미팅 날")}</em>
              {t("이에요")}
            </>
          ) : (
            <>
              {t("다음 미팅까지")} <em>{t("{days}일", { days })}</em>
            </>
          )}
        </h1>
        {next?.date ? (
          <p className="hm-today">{meetingWhen(next)}</p>
        ) : (
          // 미팅 날짜 자리라서, 오늘 날짜라는 것을 밝혀 적습니다.
          <p className="hm-today" data-today>
            {t("오늘 {date}", { date: todayLine() })}
          </p>
        )}
      </div>
      <HomeStage base={base} phases={phases} current={current} today={today} />
    </header>
  );
}

function HomeStage({
  base,
  phases,
  current,
  today,
}: {
  base: string;
  phases: ResearchPhase[];
  current?: ResearchPhase;
  today: string;
}) {
  const number = current ? phases.indexOf(current) + 1 : 0;
  const name =
    current?.title ??
    (phases.length ? t("연구 흐름") : t("단계와 주요 목표 정하기"));
  return (
    <Link
      className="hm-stage-link"
      data-plain={phases.length > 1 ? undefined : ""}
      to={current ? `${base}/flow?phase=${current.id}` : `${base}/flow`}
      data-tour="flow"
      title={name}
      aria-label={
        number
          ? t("연구 흐름, {total}단계 중 {number}단계 {name}", {
              total: phases.length,
              number,
              name,
            })
          : undefined
      }
    >
      <span className="hm-stage-name">
        {number > 0 && <small>{t("{number}단계", { number })}</small>}
        <span>{name}</span>
      </span>
      {phases.length > 1 && (
        <span className="hm-steps" aria-hidden="true">
          {phaseWindow(phases, number - 1).map((phase) => (
            <span
              key={phase.id}
              data-state={
                phase === current
                  ? "now"
                  : phase.status === "done"
                    ? "done"
                    : undefined
              }
            >
              {/* 진행 중인 단계는 오늘까지만 채워요. 연구 흐름의 월별 일정표와 같은 규칙입니다(D-DS-24). */}
              {phase === current && (
                <span style={{ width: `${phaseShare(phase, today) * 100}%` }} />
              )}
            </span>
          ))}
        </span>
      )}
    </Link>
  );
}

const todayLine = () =>
  formatInstant(new Date(), { month: "long", day: "numeric", weekday: "long" });
