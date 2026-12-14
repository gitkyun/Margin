import { t } from "@/lib/i18n";
import { EXPANDING_CLASS } from "@/lib/expand-home";
import { formatInstant, weekdayOf } from "@/lib/datetime";
import { formatDate, type Meeting } from "@/lib/domain";
import { hourStyle } from "@/lib/time-format";
import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Checkbox } from "@montage-ui/core";
import { useWorkspace } from "@/lib/workspace";
import {
  notificationHref,
  unreadReviewNotifications,
} from "@/lib/notifications";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icons";
import { EmptyState } from "@/components/common";
import {
  selectNextMeeting,
  seoulNowTime,
  seoulToday,
} from "@/lib/home-meeting";
import { useOptionalRecorder } from "@/components/recording/RecordingProvider";
import { selectHomeAction, type HomeAction } from "@/lib/home-action";
import { HomeTour } from "@/components/home/HomeTour";
import { clearTourRequest, isTourRequested, shouldShowTour } from "@/lib/tour";
import { toast } from "sonner";
import { friendlyError } from "@/lib/supabase";
import {
  carryItems,
  togglePrepared,
  daysUntil,
  lastSaid,
  previousMeeting,
  topRows,
  type CarryItem,
  type SaidState,
} from "@/lib/home-brief";
import { HomeCards } from "./home/HomeCards";
import "./research-home.css";
import "./home/home.css";
import { queryDown } from "@/design/responsive";
import { useMediaQuery } from "@/lib/use-media-query";
import { MobileHome } from "./home/MobileHome";

const TOUR_DELAY_MS = 500;
/** 온보딩 전환(바뀌기·멈춤·커지기 2.5초)이 끝난 뒤 */
const TOUR_DELAY_AFTER_EXPAND_MS = 3200;
/** 연구 흐름 막대 수(프레임 993:285는 다섯 단계) */
const FLOW_MAX = 5;
/** 가져갈 것·지난번 말씀에 보이는 줄 수(프레임: 3줄씩) */
const BRIEF_MAX = 3;

/**
 * 연구 홈(피그마 프레임 993:285). 오늘 날짜와 다음 미팅까지 남은 날,
 * 다음 미팅 한 장(가져갈 것 · 지난번 말씀), 그 아래 할 일 · 교수님께 보낸 것 두 카드를 둡니다.
 */
export function HomePage() {
  const { researchId = "" } = useParams();
  const { data, user } = useWorkspace();
  const [params, setParams] = useSearchParams();
  const phone = useMediaQuery(queryDown("sm"));
  const forcedTour = params.get("tour") === "1";
  const [tour, setTour] = useState(false);
  const recorder = useOptionalRecorder();
  // 화면 안내는 저절로 뜨지 않습니다(감사 F3). ‘다시 보기’나 ?tour=1일 때만 홈이 자리 잡은 뒤에 엽니다.
  useEffect(() => {
    if (!shouldShowTour({ requested: isTourRequested(), forced: forcedTour }))
      return;
    const expanding =
      document.documentElement.classList.contains(EXPANDING_CLASS);
    const timer = window.setTimeout(
      () => setTour(true),
      expanding ? TOUR_DELAY_AFTER_EXPAND_MS : TOUR_DELAY_MS,
    );
    return () => window.clearTimeout(timer);
  }, [forcedTour]);

  function endTour() {
    clearTourRequest();
    setTour(false);
    if (params.has("tour")) {
      const rest = new URLSearchParams(params);
      rest.delete("tour");
      setParams(rest, { replace: true });
    }
  }
  const research = data.researches.find((item) => item.id === researchId);
  if (!research) return <EmptyState title={t("연구를 찾을 수 없어요")} />;
  const base = `/r/${researchId}`;
  const today = seoulToday();
  const meetings = data.meetings.filter(
    (m) =>
      m.researchId === researchId && !m.archivedAt && m.status !== "cancelled",
  );
  const next = selectNextMeeting(meetings, research.nextMeetingId);
  const phases = data.phases
    .filter((phase) => phase.researchId === researchId && !phase.archivedAt)
    .sort((a, b) => a.order - b.order);
  const current =
    phases.find((phase) => phase.id === research.currentPhaseId) ??
    phases.find((phase) => phase.status === "active");
  const updates = unreadReviewNotifications(data, user, researchId);
  const action = selectHomeAction({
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
    feedback: data.feedback.filter((item) => item.researchId === researchId),
    unreadChangesRequested: updates
      .filter((event) => event.kind === "response" && event.tone === "amber")
      .map((event) => ({
        title: event.title,
        href: notificationHref(event),
        createdAt: event.createdAt,
      })),
  });
  const archived = !!research.archivedAt;
  if (phone && !tour) {
    return (
      <MobileHome
        research={research}
        next={next}
        meetings={meetings}
        updates={updates}
      />
    );
  }
  const days = next ? daysUntil(next.date, today) : null;
  const currentIndex = current ? phases.indexOf(current) : -1;
  // 지금 단계가 보이도록 다섯 칸 창을 옮깁니다.
  const flowStart = Math.max(
    0,
    Math.min(currentIndex - 1, phases.length - FLOW_MAX),
  );
  const flow = phases.slice(flowStart, flowStart + FLOW_MAX);

  return (
    <div className="rh-home hm-home">
      {tour && (
        <HomeTour onDone={endTour} onUnavailable={() => setTour(false)} />
      )}
      <header className="hm-head">
        <div className="hm-head-copy">
          <p className="hm-today">{todayLine()}</p>
          <h1>
            {!next ? (
              t("다음 미팅을 잡아 볼까요")
            ) : days === null ? (
              t("다음 미팅 날짜를 정해 주세요")
            ) : days <= 0 ? (
              <>
                {t("오늘은")} <em>{t("미팅 날")}</em>
                {t("이에요")}
              </>
            ) : (
              <>
                {t("다음 미팅까지")} <em>{t("D-{days}일", { days })}</em>
              </>
            )}
          </h1>
        </div>
        <section
          className="hm-flow"
          aria-labelledby="hm-flow-heading"
          data-tour="flow"
        >
          <div className="hm-flow-head">
            <h2 id="hm-flow-heading">{t("연구 흐름")}</h2>
            <Link className="hm-more" to={`${base}/flow`}>
              {t("열기")}
              <Icon name="chevron-right" size={14} />
            </Link>
          </div>
          {flow.length ? (
            <ol className="hm-flow-track">
              {flow.map((phase) => {
                const index = phases.indexOf(phase);
                const state =
                  phase.id === current?.id
                    ? "current"
                    : phase.status === "done" ||
                        (currentIndex >= 0 && index < currentIndex)
                      ? "done"
                      : "later";
                return (
                  <li key={phase.id} data-state={state}>
                    <Link
                      to={`${base}/flow?phase=${phase.id}`}
                      aria-current={state === "current" ? "step" : undefined}
                      title={phase.title}
                    >
                      <span className="hm-flow-bar" aria-hidden="true" />
                      <span className="hm-flow-name">{phase.title}</span>
                      {state === "current" && (
                        <span className="rh-sr-only">{t("현재 단계")}</span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ol>
          ) : (
            <Link className="hm-flow-empty" to={`${base}/flow`}>
              {t("단계와 주요 목표 정하기")}
            </Link>
          )}
        </section>
      </header>
      <NextMeetingCard
        base={base}
        next={next}
        meetings={meetings}
        action={action}
        disabled={archived}
      />
      <HomeCards
        researchId={researchId}
        carryIds={next?.taskIds ?? []}
        archived={archived}
      />
    </div>
  );
}

/** "11월 26일 목요일 오후 2시": 오늘 날짜와 지금 시(시각 표기 설정을 따름). */
function todayLine(): string {
  const now = new Date();
  const date = formatInstant(now, {
    month: "long",
    day: "numeric",
    weekday: "long",
  });
  const hour = formatInstant(now, {
    hour: "numeric",
    hourCycle: hourStyle() === "12h" ? "h12" : "h23",
  });
  return `${date} ${hour}`;
}

/** 주 행동 버튼. 화면의 유일한 파란 채움 버튼입니다(03 §3). */
function LeadButton({
  label,
  href,
  icon,
  kind,
  disabled,
}: {
  label: string;
  href: string;
  icon: string;
  kind?: string;
  disabled: boolean;
}) {
  if (disabled)
    return (
      <Button
        className="rh-lead-action"
        disabled
        title={t("보관한 연구예요. 복원하면 고칠 수 있어요.")}
      >
        {label}
      </Button>
    );
  return (
    <Button className="rh-lead-action" fullWidth="mobile" asChild>
      <Link to={href} data-action={kind}>
        {label}
        <Icon name={icon} size={20} />
      </Link>
    </Button>
  );
}

/** 카드 버튼은 이 미팅에 바로 이어지는 행동만 받습니다. 그 밖에는 '미팅 준비하기'. */
const CARD_ACTIONS = new Set<HomeAction["kind"]>([
  "return_to_recording",
  "record_meeting",
  "prepare_meeting",
]);

const saidLabel = (state: SaidState): string =>
  ({
    reflected: t("반영"),
    held: t("보류"),
    unchanged: t("그대로 둠"),
    left: t("남음"),
  })[state];

/** 다음 미팅 한 장(프레임 993:384) */
function NextMeetingCard({
  base,
  next,
  meetings,
  action,
  disabled,
}: {
  base: string;
  next?: Meeting;
  meetings: Meeting[];
  action: HomeAction;
  disabled: boolean;
}) {
  const { data, save } = useWorkspace();
  const [savingPrepared, setSavingPrepared] = useState<string | null>(null);
  const researchId = base.slice(3);
  if (!next)
    return (
      <section className="hm-card hm-meeting" aria-labelledby="hm-next-heading">
        <div className="hm-meeting-top hm-meeting-empty">
          <div className="hm-meeting-copy">
            <h2 id="hm-next-heading" className="hm-meeting-title">
              {meetings.length
                ? t("다음 미팅이 아직 없어요")
                : t("아직 기록이 없어요.")}
            </h2>
            <p className="hm-meeting-goal">
              {meetings.length || disabled ? (
                t("미팅을 잡거나 지난 피드백을 붙여 넣으면 여기에 정리돼요.")
              ) : (
                <Link to={`${base}/meetings?new=review`}>
                  {t("첫 원고가 준비됐나요? 미팅에서 검토 요청을 열어 보세요.")}
                </Link>
              )}
            </p>
          </div>
          <LeadButton
            label={t("다음 미팅 잡기")}
            href={`${base}/meetings?new=1`}
            icon="plus"
            kind="create_meeting"
            disabled={disabled}
          />
        </div>
        <div className="hm-meeting-links">
          <Link to={`${base}/meetings?new=1&intent=record`}>
            {t("녹음 시작")}
          </Link>
          <span aria-hidden="true">·</span>
          <Link to={`${base}/meetings?new=1&intent=written`}>
            {t("서면 피드백 붙여넣기")}
          </Link>
        </div>
      </section>
    );
  const lead = CARD_ACTIONS.has(action.kind)
    ? action
    : {
        kind: "prepare_meeting" as const,
        label: t("미팅 준비하기"),
        href: `${base}/meetings/${next.id}?tab=prepare`,
        icon: "arrow-right",
      };
  const carry = carryItems(
    next,
    data.tasks.filter((task) => task.researchId === researchId),
    data.questions,
  );
  const ready = carry.filter((item) => item.ready).length;
  const previous = previousMeeting(meetings, next);
  const said = lastSaid(
    previous,
    data.feedback.filter((item) => item.researchId === researchId),
    meetings,
  );
  const left = said.filter((item) => item.state === "left").length;

  // 준비함 체크는 미팅에만 남기고 할 일 상태·질문 상태는 바꾸지 않아요(HP-04, 07 3단계).
  async function toggle(item: CarryItem) {
    if (!next) return;
    setSavingPrepared(item.id);
    try {
      await save("meetings", togglePrepared(next, item.id));
    } catch (error) {
      toast.error(friendlyError(error));
    } finally {
      setSavingPrepared(null);
    }
  }

  return (
    <section className="hm-card hm-meeting" aria-labelledby="hm-next-heading">
      <div className="hm-meeting-top">
        {next.date && <DateTile date={next.date} />}
        <div className="hm-meeting-copy">
          <div className="hm-meeting-line">
            <h2 id="hm-next-heading" className="hm-meeting-title">
              <Link
                to={`${base}/meetings/${next.id}?tab=prepare`}
                title={next.title}
              >
                {next.title}
              </Link>
            </h2>
            <LeadButton
              label={lead.label}
              href={lead.href}
              icon={lead.kind === "prepare_meeting" ? "arrow-right" : lead.icon}
              kind={lead.kind}
              disabled={disabled}
            />
          </div>
          {next.goal?.trim() ? (
            <p className="hm-meeting-goal">
              <span className="hm-goal-badge">{t("목표")}</span>
              <span>{next.goal}</span>
            </p>
          ) : (
            <p className="hm-meeting-goal hm-muted">
              {t("미팅 목표를 아직 정하지 않았어요.")}
            </p>
          )}
        </div>
      </div>
      <div className="hm-meeting-cols">
        <section className="hm-col" aria-labelledby="hm-carry-heading">
          <div className="hm-col-head">
            <h3 id="hm-carry-heading">{t("가져갈 것")}</h3>
            {carry.length > 0 && (
              <span className="hm-progress">
                <span
                  className="hm-progress-bar"
                  role="progressbar"
                  aria-label={t("준비한 것")}
                  aria-valuemin={0}
                  aria-valuemax={carry.length}
                  aria-valuenow={ready}
                >
                  <span style={{ width: `${(ready / carry.length) * 100}%` }} />
                </span>
                {t("{done} / {total} 준비", {
                  done: ready,
                  total: carry.length,
                })}
              </span>
            )}
          </div>
          {carry.length ? (
            <ul className="hm-carry">
              {topRows(carry, BRIEF_MAX, (item) => !item.ready).map((item) => (
                <li
                  key={`${item.kind}:${item.id}`}
                  data-done={item.ready || undefined}
                >
                  <Checkbox
                    checked={item.ready}
                    disabled={disabled || savingPrepared === item.id}
                    aria-label={t("{title} 준비함", { title: item.title })}
                    onCheckedChange={() => void toggle(item)}
                  />
                  <span title={item.title}>{item.title}</span>
                  {item.ready && <small aria-hidden="true">{t("준비함")}</small>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="hm-col-empty">
              <Link to={`${base}/meetings/${next.id}?tab=prepare`}>
                {t("가져갈 할 일이나 여쭤볼 것을 더해 주세요.")}
              </Link>
            </p>
          )}
        </section>
        <section className="hm-col" aria-labelledby="hm-said-heading">
          <div className="hm-col-head">
            <h3 id="hm-said-heading">{t("지난번 말씀")}</h3>
            {said.length > 0 && (
              <span className="hm-col-meta">
                {t("{total}개 중 {left}개 남음", { total: said.length, left })}
              </span>
            )}
          </div>
          {said.length ? (
            <ol className="hm-said">
              {topRows(said, BRIEF_MAX, (item) => item.state === "left").map(
                (item) => (
                  <li key={item.feedback.id} data-state={item.state}>
                    <span className="hm-said-no">{item.label}</span>
                    <Link
                      className="hm-said-text"
                      to={`?detail=feedback:${item.feedback.id}`}
                      // 항목 상세는 지금 화면(홈) 위에 덮어 엽니다(02 §4.3).
                      title={item.feedback.title}
                    >
                      {item.feedback.title}
                    </Link>
                    <span className="hm-said-state">
                      {saidLabel(item.state)}
                    </span>
                  </li>
                ),
              )}
            </ol>
          ) : (
            <p className="hm-col-empty">
              {previous
                ? t("지난 미팅에서 나온 피드백이 없어요.")
                : t("지난 미팅 기록이 아직 없어요.")}
            </p>
          )}
        </section>
      </div>
    </section>
  );
}

/** 날짜 칸: 월 · 일 · 요일(주말은 빨강) */
function DateTile({ date }: { date: string }) {
  const day = weekdayOf(date);
  return (
    <div className="hm-date-tile" aria-hidden="true">
      <span>{formatDate(date, { month: "short" })}</span>
      <strong>{date.slice(8, 10).replace(/^0/, "")}</strong>
      <span data-weekend={day === 0 || day === 6 || undefined}>
        {formatDate(date, { weekday: "short" })}
      </span>
    </div>
  );
}
