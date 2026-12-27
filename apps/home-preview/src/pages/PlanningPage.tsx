import { friendlyError } from "@/lib/supabase";
import { part } from "@/parts/store";
import { currentLang, t } from "@/lib/i18n";
import { formatTime } from "@/lib/datetime";
import { pollChoices, type PollRecommendation } from "@/lib/poll-recommend";
import themePlugin from "@fullcalendar/react/themes/forma";
import { Input } from "@/components/ui/input";
import "@fullcalendar/react/skeleton.css";
import "@fullcalendar/react/themes/forma/theme.css";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import listPlugin from "@fullcalendar/react/list";
import interactionPlugin from "@fullcalendar/react/interaction";
import koLocale from "@fullcalendar/react/locales/ko";
import jaLocale from "@fullcalendar/react/locales/ja";
import { toast } from "sonner";
import { useExperience } from "@/lib/experience";
import {
  formatDate,
  recordBase,
  phaseTitles,
  type ResearchPhase,
  type Milestone,
} from "@/lib/domain";
import { Press } from "@/components/ui/press";
import { phaseShare } from "@/lib/home-brief";
import { Button } from "@/components/ui/button";
import { SortableList } from "@/components/meeting/SortableList";
import { savePhaseOrder } from "@/lib/phase-order";
import { Icon } from "@/components/icons";
import {
  PageHeader,
  StatusBadge,
  EmptyState,
  InlineEmpty,
  DisabledReason,
  useDisabledReason,
} from "@/components/common";
import { Choice, Segments } from "@/components/experience";
import { Tabs } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogFooter,
} from "@/components/ui/dialog";
import { Checkbox } from "@montage-ui/core";
import { useConfirm } from "@/components/ConfirmDialog";
import { undoToast } from "@/lib/undo-toast";
import { timeParts } from "@/lib/time-format";
import { DateField } from "@/components/ui/date-field";
import { useAINotConfigured } from "@/lib/ai-availability";
import { aiUnavailableReason } from "@/lib/ai-unavailable";
import { RoadmapProposalDialog } from "./planning/RoadmapProposal";
import { RoadmapTimeline } from "./planning/RoadmapTimeline";
import { MilestoneTimeline } from "./planning/MilestoneTimeline";
import { todayKey } from "@/lib/roadmap-plan";
import { dDayLabel, daysUntil } from "@/lib/submission-countdown";
import { BackLink } from "@/pages/student/shared";
import { queryDown } from "@/design/responsive";

/**
 * 캘린더 일정 색. FullCalendar v7은 color 하나로 막대·옅은 바탕을 만들고,
 * contrastColor를 채운 막대 위 글자색으로 씁니다.
 * 미팅=브랜드, 할 일 마감=회색(늦지 않은 할 일까지 경고색으로 보이지 않게), 단계 목표=보라, 주요 목표=완료(초록).
 */
type EventTone = "brand" | "neutral" | "violet" | "positive";
const EVENT_TONE: Record<EventTone, string> = {
  brand: "--semantic-foreground-brand-primary",
  neutral: "--semantic-foreground-neutral-tertiary",
  violet: "--semantic-foreground-accent-violet",
  positive: "--semantic-foreground-positive-primary",
};
function eventTone(tone: EventTone) {
  const token = EVENT_TONE[tone];
  return {
    color: `var(${token})`,
    contrastColor: "var(--semantic-static-white)",
  };
}

/**
 * 부분 시안 cal-head: 1 달 이름 왼쪽·보기와 ‹ 오늘 ›은 오른쪽(애플 달력),
 * 3 달 이름 옆에 ‹ › 오늘을 붙인 한 줄. 0·2는 지금 배치(‹ 달 이름 ›, 오른쪽에 오늘·보기).
 */
function calendarToolbar(look: number) {
  if (look === 1)
    return {
      left: "title",
      center: "",
      right: "dayGridMonth,timeGridWeek,listUpcoming prev,today,next",
    };
  if (look === 3)
    return {
      left: "title prev,next today",
      center: "",
      right: "dayGridMonth,timeGridWeek,listUpcoming",
    };
  return {
    left: "prev title next",
    center: "",
    right: "today dayGridMonth,timeGridWeek,listUpcoming",
  };
}

/** 단계 기간: ‘12월 21일 ~ 1월 4일’. 시작일이 없으면 목표일만. */
function phaseDates(phase: ResearchPhase): string {
  const day = (value: string) =>
    formatDate(value, { month: "long", day: "numeric" });
  return phase.startDate
    ? `${day(phase.startDate)} ~ ${day(phase.dueDate!)}`
    : t("{date}까지", { date: day(phase.dueDate!) });
}

/** 달력 일정 종류의 읽는 이름(부분 시안 cal-event에서 이름 앞 말을 뺄 때 씁니다) */
function eventKindLabel(kind: unknown): string {
  switch (kind) {
    case "meeting":
      return t("미팅");
    case "task":
      return t("할 일");
    case "phase":
      return t("단계 목표");
    case "milestone":
      return t("주요 목표");
    default:
      return "";
  }
}

export function PlanningPage() {
  const { researchId = "" } = useParams(),
    w = useExperience(),
    { data, save, saveResearch } = w,
    navigate = useNavigate(),
    [params, setParams] = useSearchParams();
  const calHeadLook = part("cal-head");
  const calEventLook = part("cal-event");
  // 시간 조율 탭은 미팅 목록의 '시간 조율' 보기로 옮겼습니다(07 §4).
  const tab = params.get("tab") === "calendar" ? "calendar" : "roadmap";
  const countdownDays = useMemo(() => {
    const date = data.researches.find(
      (r) => r.id === researchId,
    )?.submissionDate;
    return date ? daysUntil(todayKey(), date) : null;
  }, [data.researches, researchId]);
  const countdown = countdownDays === null ? "" : dDayLabel(countdownDays);
  const requestedView = params.get("view");
  // 평가표에 남은 월별 링크도 엽니다. 시간순 새 링크는 view=cards를 씁니다.
  // 관계도는 지웠어요(2026-12-20). 옛 view=diagram 링크는 시간순으로 열려요.
  const view =
    requestedView === "months" || requestedView === "timeline"
      ? "months"
      : "cards";
  const [phase, setPhase] = useState<ResearchPhase | null>(null),
    [milestone, setMilestone] = useState<Milestone | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [proposalOpen, setProposalOpen] = useState(false),
    // AI를 쓸 수 없으면 같은 창을 '균등 배분 초안'으로 열어요(AI 결과 아님).
    [proposalKind, setProposalKind] = useState<"ai" | "even">("ai"),
    [calendarView, setCalendarView] = useState("");
  const aiNotConfigured = useAINotConfigured();
  // 연구 도우미를 쓸 수 없으면 제안을 꾸며 내지 않고 이유를 보여 줍니다.
  // 'AI 사용 불가' 공용 상태(QA-44): 다른 AI 자리와 같은 판단·문구를 씁니다.
  const proposalHint = useDisabledReason(
    aiUnavailableReason(w.mode, aiNotConfigured) ?? "",
  );
  const research = data.researches.find((r) => r.id === researchId)!;
  const phases = data.phases
      .filter((p) => p.researchId === researchId && !p.archivedAt)
      .sort((a, b) => a.order - b.order),
    milestones = data.milestones
      .filter((m) => m.researchId === researchId && !m.archivedAt)
      .sort((a, b) => (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999")),
    meetings = data.meetings.filter(
      (m) =>
        m.researchId === researchId &&
        !m.archivedAt &&
        m.status !== "cancelled",
    ),
    datedPhases = phases.filter(
      (p) => p.startDate && p.dueDate && p.startDate <= p.dueDate,
    ),
    undatedPhases = phases.filter((p) => !datedPhases.includes(p));
  const evenHint = useDisabledReason(
    !phases.length && t("단계를 먼저 추가하면 기간을 고르게 나눠 드려요."),
  );
  const currentPhase =
    phases.find((p) => p.id === research.currentPhaseId) ??
    phases.find((p) => p.status === "active");
  const linkedPhase = params.get("phase");
  useEffect(() => {
    if (!linkedPhase || tab !== "roadmap" || view !== "cards") return;
    const card = document.getElementById(`phase-${linkedPhase}`);
    card?.scrollIntoView({ block: "center" });
    card?.focus({ preventScroll: true });
  }, [linkedPhase, tab, view, phases.length]);

  // 창 제목(추가·편집)과 보관·삭제는 이미 저장된 것인지에 따라 달라져요.
  const phaseSaved = data.phases.find((p) => p.id === phase?.id);
  const milestoneSaved = data.milestones.find((m) => m.id === milestone?.id);
  /** 현재 단계로 정한 것은 ‘예정’으로 남아 있어도 진행 중으로 보여요. */
  const phaseStatus = (p: ResearchPhase): ResearchPhase["status"] =>
    p.id === research.currentPhaseId && p.status === "planned" ? "active" : p.status;
  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(friendlyError(e));
      // 창 안에서 난 오류는 그 창의 칸 아래에 보여요. 같은 말을 알림으로 또 띄우지 않아요.
      if (!phase && !milestone) toast.error(friendlyError(e));
    } finally {
      setBusy(false);
    }
  }
  function newPhase() {
    setPhase({
      ...recordBase(researchId),
      title: "",
      order: Math.max(-1, ...phases.map((p) => p.order)) + 1,
      status: "planned",
      dependsOn: [],
      dueDate: null,
      visibility: "shared",
    });
  }
  return (
    <div className="experience-page planning-page">
      <PageHeader
        back={<BackLink to={`/r/${researchId}`}>{t("홈")}</BackLink>}
        title={t("연구 흐름")}
        description={
          // 늘 같은 안내 문장은 두지 않고 투고까지 남은 날만 보여요.
          countdown ? t("투고 {label}", { label: countdown }) : undefined
        }
        actions={
          // 탭마다 그 탭에서 만드는 것 하나만 주 행동으로 둡니다.
          tab === "calendar" ? (
            <Button asChild>
              <Link to={`/r/${researchId}/meetings?new=1`}>
                <Icon name="plus" size={17} />
                {t("미팅 만들기")}
              </Link>
            </Button>
          ) : (
            <Button
              // 단계가 없을 때는 빈 상태의 '기본 단계로 시작'이 주 행동이라 여기는 보조로 낮춥니다.
              variant={!phases.length ? "outline" : undefined}
              onClick={newPhase}
            >
              <Icon name="plus" size={17} />
              {t("단계 추가")}
            </Button>
          )
        }
        tabs={
          <Tabs
            className="tabs-line"
            label={t("연구 흐름 보기")}
            value={tab}
            onChange={(v) => setParams({ tab: v })}
            options={[
              { value: "roadmap", label: t("단계와 주요 목표") },
              { value: "calendar", label: t("달력") },
            ]}
          />
        }
        toolbar={
          // 단계가 없으면 바꿔 볼 보기도 나눌 기간도 없으므로, 할 수 있는 것(AI 제안)만 남깁니다.
          tab === "roadmap" &&
          (phases.length > 0 || !proposalHint.describedBy) ? (
            // 왼쪽: 보기 전환, 오른쪽: 계획 초안 버튼과 꺼진 이유(버튼 아래 6).
            <>
              {phases.length > 0 && (
                <div className="planning-view-switch">
                  <Segments
                    label={t("로드맵 보기")}
                    value={view}
                    onChange={(value) => {
                      const next = new URLSearchParams(params);
                      next.set("view", value);
                      next.delete("phase");
                      setParams(next);
                    }}
                    options={[
                      { value: "cards", label: t("시간순") },
                      { value: "months", label: t("월별") },
                    ]}
                  />
                </div>
              )}
              <div className="planning-propose">
                {proposalHint.describedBy ? (
                  // 연구 도우미를 쓸 수 없을 때는 꺼진 버튼 대신, 화면에서 계산하는 초안을 내요.
                  // 이 초안은 AI를 쓰지 않아요. 꺼진 이유는 도우미가 아니라 나눌 단계가 없는 것이라 그렇게 알려요.
                  <Button
                    variant="outline"
                    disabled={!phases.length}
                    aria-describedby={evenHint.describedBy}
                    onClick={() => {
                      setProposalKind("even");
                      setProposalOpen(true);
                    }}
                  >
                    <Icon name="calendar" variant="fill" size={16} />
                    {t("기간 똑같이 나누기")}
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setProposalKind("ai");
                      setProposalOpen(true);
                    }}
                  >
                    <Icon name="sparkles" variant="fill" size={16} />
                    {t("투고일로 계획 제안받기")}
                  </Button>
                )}
                {proposalHint.describedBy ? evenHint.node : proposalHint.node}
              </div>
            </>
          ) : undefined
        }
      />
      {error && !phase && !milestone && <p className="rms-error">{error}</p>}
      {tab === "roadmap" ? (
        <>
          {!phases.length ? (
            <EmptyState
              icon="ordered-list"
              character="curious"
              title={t("아직 연구 단계가 없어요")}
              description={t(
                "기본 단계 여섯 개로 시작한 뒤 이름과 순서, 기간을 바꿀 수 있어요.",
              )}
              action={
                <Button
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      for (const [i, title] of phaseTitles.entries())
                        await save("phases", {
                          ...recordBase(researchId),
                          title,
                          order: i,
                          status: "planned",
                          dependsOn: [],
                          dueDate: null,
                          visibility: "shared",
                        });
                    })
                  }
                >
                  {t("기본 단계로 시작")}
                </Button>
              }
            />
          ) : view === "months" ? (
            <>
              <RoadmapTimeline
                label={t("월별 연구 로드맵")}
                bars={datedPhases.map((p) => ({
                  id: p.id,
                  title: p.title,
                  startDate: p.startDate!,
                  endDate: p.dueDate!,
                  tone: p.status,
                }))}
                // 주요 목표는 그 단계 줄 위에 놓고, 단계가 없거나 날짜 없는 단계의 목표는 맨 위 줄에 모아요.
                markers={milestones
                  .filter((m) => m.dueDate)
                  .map((m) => ({
                    id: m.id,
                    label: m.title,
                    date: m.dueDate!,
                    rowId: m.phaseId,
                    done: m.status === "done",
                  }))}
                onOpenBar={(id) =>
                  setPhase(phases.find((p) => p.id === id) ?? null)
                }
                onOpenMarker={(id) =>
                  setMilestone(milestones.find((m) => m.id === id) ?? null)
                }
              />
              {undatedPhases.length > 0 && (
                <section className="experience-panel">
                  <h2>{t("날짜를 확인할 단계")}</h2>
                  <p>
                    {t(
                      "시작일과 목표일을 순서에 맞게 정하면 월별 보기에 표시돼요.",
                    )}
                  </p>
                  <div className="button-row">
                    {undatedPhases.map((p) => (
                      <Button
                        key={p.id}
                        variant="outline"
                        size="sm"
                        onClick={() => setPhase(p)}
                      >
                        {p.title}
                      </Button>
                    ))}
                  </div>
                </section>
              )}
            </>
          ) : (
            <div className="roadmap-sortable">
              <SortableList
                items={phases}
                getKey={(p) => p.id}
                label={t("연구 단계 순서")}
                itemName={(p) => p.title}
                disabled={busy}
                showMoveButtons={false}
                onCommit={async (keys) => {
                  try {
                    await savePhaseOrder(phases, keys, (phase) =>
                      save("phases", phase),
                    );
                  } catch (error) {
                    await w.refresh();
                    throw error;
                  }
                }}
                renderItem={(p) => {
                  const current = currentPhase?.id === p.id;
                  const done = !current && p.status === "done";
                  const tasks = data.tasks.filter(
                    (task) => task.phaseId === p.id && !task.archivedAt,
                  ).length;
                  const goals = milestones.filter((m) => m.phaseId === p.id);
                  const left = p.dueDate
                    ? daysUntil(todayKey(), p.dueDate)
                    : null;
                  return (
                    <div className="phase-row" data-state={current ? "now" : done ? "done" : undefined}>
                      {/* 순서와 상태를 한 자리에: 끝난 단계는 체크, 나머지는 번호 */}
                      <span className="phase-node" aria-hidden="true">
                        {done ? (
                          <Icon name="check" size={14} />
                        ) : (
                          phases.indexOf(p) + 1
                        )}
                      </span>
                      <article
                        id={`phase-${p.id}`}
                        tabIndex={-1}
                        className={`phase-card ${current ? "is-current" : ""}`}
                      >
                        <div className="phase-card-heading">
                          <h2>{p.title}</h2>
                          {current ? (
                            <span className="phase-state">{t("현재 단계")}</span>
                          ) : (
                            p.status !== "planned" && (
                              <span className="phase-state">
                                {done ? t("완료") : t("진행 중")}
                              </span>
                            )
                          )}
                          <span className="phase-actions">
                            {!current && (
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={busy}
                                onClick={() =>
                                  void run(async () => {
                                    await saveResearch({
                                      ...research,
                                      currentPhaseId: p.id,
                                    });
                                    toast.success(t("현재 단계를 바꿨어요"));
                                  })
                                }
                              >
                                {t("현재 단계로 설정")}
                              </Button>
                            )}
                            <Button
                              size="icon-sm"
                              variant="ghost"
                              aria-label={t("{title} 단계 편집", {
                                title: p.title,
                              })}
                              disabled={busy}
                              onClick={() => setPhase(p)}
                            >
                              <Icon name="edit" variant="fill" size={16} />
                            </Button>
                          </span>
                          {!current && p.dueDate && (
                            <span className="phase-when">{phaseDates(p)}</span>
                          )}
                        </div>
                        {current && (
                          <>
                            {p.dueDate && (
                              <div className="phase-progress">
                                <span className="phase-progress-track">
                                  <span
                                    style={{
                                      width: `${phaseShare(p, todayKey()) * 100}%`,
                                    }}
                                  />
                                </span>
                                <span className="phase-progress-text">
                                  <span>{phaseDates(p)}</span>
                                  {left !== null && (
                                    <strong data-late={left < 0 || undefined}>
                                      {left === 0
                                        ? t("오늘까지")
                                        : left > 0
                                          ? t("{count}일 남음", { count: left })
                                          : t("{count}일 지남", {
                                              count: -left,
                                            })}
                                    </strong>
                                  )}
                                </span>
                              </div>
                            )}
                            {(goals.length > 0 || tasks > 0) && (
                              <div className="phase-milestones">
                                {goals.map((m) => (
                                  <Press
                                    key={m.id}
                                    onClick={() => setMilestone(m)}
                                  >
                                    <span
                                      className="roadmap-diamond"
                                      data-state={
                                        m.status === "done" ? "done" : "planned"
                                      }
                                      aria-hidden="true"
                                    />
                                    <span>{m.title}</span>
                                    {m.dueDate && (
                                      <small>{formatDate(m.dueDate)}</small>
                                    )}
                                  </Press>
                                ))}
                                {tasks > 0 && (
                                  <span className="phase-tasks">
                                    <Icon name="tasks" variant="fill" size={15} />
                                    {t("할 일 {count}개", { count: tasks })}
                                  </span>
                                )}
                              </div>
                            )}
                          </>
                        )}
                      </article>
                    </div>
                  );
                }}
              />
            </div>
          )}
          <section className="experience-panel roadmap-goals">
            <div className="section-heading">
              <h2>{t("주요 목표")}</h2>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setMilestone({
                    ...recordBase(researchId),
                    title: "",
                    dueDate: null,
                    status: "planned",
                    taskIds: [],
                    documentIds: [],
                    visibility: "shared",
                  })
                }
              >
                <Icon name="plus" size={15} />
                {t("목표 추가")}
              </Button>
            </div>
            {milestones.length > 0 && (
              <MilestoneTimeline
                milestones={milestones}
                today={todayKey()}
                phases={phases}
                onOpen={setMilestone}
              />
            )}
            {!milestones.length && <p>{t("아직 주요 목표가 없어요.")}</p>}
          </section>
        </>
      ) : tab === "calendar" ? (
        <>
          <div className="rms-calendar rms-cal-soft">
            <FullCalendar
              plugins={[
                themePlugin,
                dayGridPlugin,
                timeGridPlugin,
                listPlugin,
                interactionPlugin,
              ]}
              locale={currentLang() === "ja" ? jaLocale : koLocale}
              // 휴대폰 너비에서는 달력 칸에 일정 이름이 3~4글자로 잘려 읽을 수 없어
              // 목록 보기로 시작합니다(검수 P1-7). 달력 보기는 위 버튼으로 바꿀 수 있어요.
              initialView={
                window.matchMedia(queryDown("sm")).matches
                  ? "listUpcoming"
                  : "dayGridMonth"
              }
              // 목록 보기는 달의 1일이 아니라 오늘부터 31일을 보여 줍니다.
              // 지난 일정부터 내려 보지 않아도 다음 일정이 맨 위에 와요.
              views={{
                dayGridMonth: { dayHeaderFormat: { weekday: "short" } },
                listUpcoming: {
                  type: "list",
                  duration: { days: 31 },
                  // 버튼 이름은 언어 사전의 목록 보기 이름("일정")을 그대로 씁니다.
                  buttonTextKey: "listText",
                  titleFormat: { month: "long", day: "numeric" },
                },
              }}
              // 달 이름 양옆에 이전·다음 버튼을 두어 한 곳에서 달을 넘깁니다.
              headerToolbar={calendarToolbar(calHeadLook)}
              // 날짜 칸은 숫자만 보여 줍니다("10일" → "10").
              dayCellFormat={{ day: "numeric" }}
              dayCellTopContent={(info) =>
                info.dayNumberText.replace(/[일日]/, "")
              }
              // 목록 보기: 날짜는 "11월 10일", 그 아래 요일. 휴대폰에서 "11월/10일/화요일" 세 줄로
              // 갈라지지 않게 각 줄을 줄바꿈 없이 둡니다(rms-list-day). 일정 이름은 줄바꿈합니다(검수 P1-7).
              listDayFormat={{ month: "short", day: "numeric" }}
              listDayAltFormat={{ weekday: "long" }}
              listDayHeaderClass="rms-list-day"
              // 라이브러리 기본 문구("일정이 없습니다") 대신 해요체로, 지난 일정 보는 법을 함께 알려요.
              noEventsText={t(
                "이 기간에는 일정이 없어요. ‹ 버튼으로 지난 일정을 볼 수 있어요.",
              )}
              listItemEventTimeClass="rms-list-time"
              listItemEventTitleClass="rms-list-title"
              rowEventTitleClass="rms-bar-title"
              blockEventInnerClass="rms-block-inner"
              blockEventTimeClass="rms-block-time"
              blockEventTitleClass="rms-block-title"
              // 부분 시안(cal-head·cal-grid·cal-event)이 고를 수 있게 해시가 아닌 이름을 덧붙입니다.
              headerToolbarClass="rms-cal-head"
              toolbarTitleClass="rms-cal-title"
              buttonGroupClass="rms-cal-group"
              buttonClass={(info) =>
                `rms-cal-btn is-${info.name}${info.isSelected ? " is-selected" : ""}`
              }
              dayHeaderClass="rms-cal-dow"
              dayRowClass="rms-cal-week"
              dayCellClass={(info) =>
                [
                  "rms-cal-day",
                  info.isOther && "is-other",
                  info.isPast && "is-past",
                  info.isToday && "is-today",
                ]
                  .filter(Boolean)
                  .join(" ")
              }
              dayCellTopInnerClass="rms-cal-num"
              eventClass={(info) =>
                `rms-ev is-${info.event.extendedProps.kind ?? "other"}${info.event.extendedProps.done ? " is-done" : ""}`
              }
              // 시안에서는 일정 이름 앞의 ‘할 일 ·’ 같은 말을 모양으로 바꾸므로, 화면 읽기 프로그램에는 종류를 이름에 붙여 읽힙니다.
              eventDidMount={(info) => {
                if (!calEventLook) return;
                const kind = eventKindLabel(info.event.extendedProps.kind);
                const done = info.event.extendedProps.done && t("완료");
                info.el.setAttribute(
                  "aria-label",
                  [kind, info.timeText, info.event.title, done].filter(Boolean).join(" · "),
                );
              }}
              // 주 보기는 하루를 한 화면에 담지 않고 오전 8시부터 보여요. 새벽 일정은 위로 올려 볼 수 있어요.
              height={calendarView === "timeGridWeek" ? 640 : "auto"}
              // 날짜 칸 높이를 낮춰(가로세로 비 1.35 → 1.9) 한 화면에 다섯 주가 들어오게 합니다.
              aspectRatio={1.9}
              scrollTime="08:00:00"
              // 시각은 앱 어디서나 같은 표기예요(고른 24시간제·12시간제).
              eventTimeFormat={timeParts()}
              datesSet={(info) => setCalendarView(info.view.type)}
              events={[
                ...(research.submissionDate
                  ? [
                      {
                        id: "submission-" + researchId,
                        title: t("투고 또는 제출 목표일"),
                        start: research.submissionDate,
                        allDay: true,
                        url: "?tab=calendar&settings=research",
                        ...eventTone("violet"),
                        extendedProps: { kind: "submission" },
                      },
                    ]
                  : []),
                ...meetings
                  .filter((m) => m.date)
                  .map((m) => ({
                    id: m.id,
                    title: m.title,
                    start: m.date! + (m.time ? "T" + m.time : ""),
                    url: `/r/${researchId}/meetings/${m.id}`,
                    allDay: !m.time,
                    ...eventTone("brand"),
                    extendedProps: { kind: "meeting" },
                  })),
                ...data.tasks
                  .filter(
                    (task) =>
                      task.researchId === researchId &&
                      !task.archivedAt &&
                      task.dueDate,
                  )
                  .map((task) => ({
                    id: `task-${task.id}`,
                    title: calEventLook
                      ? task.title
                      : t("할 일 · {title}", { title: task.title }),
                    start: task.dueDate!,
                    allDay: true,
                    ...eventTone("neutral"),
                    extendedProps: { kind: "task", done: task.status === "done" },
                    // 할 일은 이 화면 위에 항목 상세로 엽니다(07 §4).
                    url: `?tab=calendar&detail=${encodeURIComponent(`task:${task.id}`)}`,
                  })),
                ...phases
                  .filter((p) => !p.archivedAt && p.dueDate)
                  .map((p) => ({
                    id: `phase-${p.id}`,
                    title: calEventLook
                      ? p.title
                      : t("단계 목표 · {title}", { title: p.title }),
                    start: p.dueDate!,
                    allDay: true,
                    ...eventTone("violet"),
                    extendedProps: { phaseId: p.id, kind: "phase" },
                  })),
                ...milestones
                  .filter((m) => m.dueDate)
                  .map((m) => ({
                    id: m.id,
                    title: m.title,
                    start: m.dueDate!,
                    allDay: true,
                    ...eventTone("positive"),
                    extendedProps: { milestone: true, kind: "milestone" },
                  })),
              ]}
              eventClick={(e) => {
                e.jsEvent.preventDefault();
                if (e.event.extendedProps.phaseId)
                  setPhase(
                    phases.find((p) => p.id === e.event.extendedProps.phaseId)!,
                  );
                else if (e.event.extendedProps.milestone)
                  setMilestone(milestones.find((m) => m.id === e.event.id)!);
                else navigate(e.event.url);
              }}
              dateClick={(e) =>
                navigate(`/r/${researchId}/meetings?new=1&date=${e.dateStr}`)
              }
            />
          </div>
          {/* 날짜 없는 미팅은 달력에 놓을 수 없어, 있을 때만 아래에 모아요. */}
          {meetings.some((m) => !m.date) && (
            <section className="experience-panel">
              <h2>{t("날짜 미정 미팅")}</h2>
              {meetings
                .filter((m) => !m.date)
                .map((m) => (
                  <Link
                    className="student-simple-row"
                    key={m.id}
                    to={`/r/${researchId}/meetings/${m.id}`}
                  >
                    {m.title}
                  </Link>
                ))}
            </section>
          )}
        </>
      ) : null}
      <Dialog
        open={!!phase}
        onOpenChange={(v) => {
          if (!busy && !v) {
            setPhase(null);
            setError("");
          }
        }}
      >
        <DialogContent showCloseButton={false} className="rms-dialog">
          <DialogHeader>
            <DialogTitle>
              {phaseSaved ? t("연구 단계 편집") : t("연구 단계 추가")}
            </DialogTitle>
            {phaseSaved && (
              <DialogDescription>
                {t("날짜를 바꿔도 할 일 기한은 바뀌지 않아요.")}
              </DialogDescription>
            )}
          </DialogHeader>
          {phase && (
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                void run(async () => {
                  if (!phase.title.trim())
                    throw new Error(t("단계 이름을 넣어 주세요."));
                  if (
                    phase.startDate &&
                    phase.dueDate &&
                    phase.startDate > phase.dueDate
                  )
                    throw new Error(t("시작일이 목표일보다 늦어요."));
                  await save("phases", {
                    ...phase,
                    title: phase.title.trim(),
                    status: phaseStatus(phase),
                  });
                  setPhase(null);
                });
              }}
            >
              <DialogBody>
                <label className="field">
                  {t("단계 이름")}
                  <Input
                    required
                    maxLength={200}
                    value={phase.title}
                    placeholder={t("예: 선행연구 정리")}
                    onChange={(e) => {
                      setPhase({ ...phase, title: e.target.value });
                      setError("");
                    }}
                  />
                </label>
                <div className="form-grid">
                <label className="field">
                  {t("시작일")}
                  <DateField
                    value={phase.startDate ?? ""}
                    onChange={(startDate) =>
                      setPhase({ ...phase, startDate: startDate || null })
                    }
                  />
                </label>
                <label className="field">
                  {t("목표일")}
                  <DateField
                    value={phase.dueDate ?? ""}
                    onChange={(dueDate) =>
                      setPhase({ ...phase, dueDate: dueDate || null })
                    }
                  />
                </label>
                </div>
                <label className="field">
                  <span>{t("진행 상태")}</span>
                  <Choice
                    label={t("진행 상태")}
                    value={phaseStatus(phase)}
                    onChange={(v) =>
                      setPhase({
                        ...phase,
                        status: v as ResearchPhase["status"],
                      })
                    }
                    options={[
                      { value: "planned", label: t("예정") },
                      { value: "active", label: t("진행 중") },
                      { value: "done", label: t("완료") },
                    ]}
                  />
                </label>
                {error && (
                  <p className="rms-error" role="alert">
                    {error}
                  </p>
                )}
              </DialogBody>
              <DialogFooter>
                {phaseSaved && (
                  <Button
                    type="button"
                    variant="ghost"
                    className="dialog-aside"
                    disabled={busy}
                    onClick={() =>
                      void run(async () => {
                        const kept = phaseSaved;
                        await save("phases", {
                          ...kept,
                          archivedAt: new Date().toISOString(),
                        });
                        setPhase(null);
                        undoToast(t("단계를 보관했어요."), () =>
                          save("phases", kept),
                        );
                      })
                    }
                  >
                    {t("단계 보관")}
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setPhase(null);
                    setError("");
                  }}
                >
                  {t("취소")}
                </Button>
                <Button type="submit" disabled={busy}>
                  {t("단계 저장")}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
      <RoadmapProposalDialog
        open={proposalOpen}
        onClose={() => setProposalOpen(false)}
        research={research}
        phases={phases}
        kind={proposalKind}
      />
      <Dialog
        open={!!milestone}
        onOpenChange={(v) => {
          if (!busy && !v) {
            setMilestone(null);
            setError("");
          }
        }}
      >
        <DialogContent showCloseButton={false} className="rms-dialog">
          <DialogHeader>
            <DialogTitle>
              {milestoneSaved ? t("주요 목표 편집") : t("주요 목표 추가")}
            </DialogTitle>
            <DialogDescription>
              {t("관련 할 일과 문서를 이 목표에 연결할 수 있어요.")}
            </DialogDescription>
          </DialogHeader>
          {milestone && (
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                void run(async () => {
                  if (!milestone.title.trim())
                    throw new Error(t("목표 이름을 넣어 주세요."));
                  await save("milestones", {
                    ...milestone,
                    title: milestone.title.trim(),
                  });
                  setMilestone(null);
                });
              }}
            >
              <DialogBody>
                <label className="field">
                  {t("목표 이름")}
                  <Input
                    required
                    maxLength={200}
                    value={milestone.title}
                    placeholder={t("예: 초고 완성")}
                    onChange={(e) => {
                      setMilestone({ ...milestone, title: e.target.value });
                      setError("");
                    }}
                  />
                </label>
                <label className="field">
                  {t("기한")}
                  <DateField
                    value={milestone.dueDate ?? ""}
                    onChange={(dueDate) =>
                      setMilestone({ ...milestone, dueDate: dueDate || null })
                    }
                  />
                </label>
                <label className="field">
                  <span>{t("단계")}</span>
                  <Choice
                    label={t("단계")}
                    value={milestone.phaseId ?? ""}
                    onChange={(v) =>
                      setMilestone({ ...milestone, phaseId: v || undefined })
                    }
                    options={[
                      { value: "", label: t("단계 미지정") },
                      ...phases.map((p) => ({ value: p.id, label: p.title })),
                    ]}
                  />
                </label>
                <label className="field">
                  <span>{t("목표 상태")}</span>
                  <Choice
                    label={t("목표 상태")}
                    value={milestone.status}
                    onChange={(v) =>
                      setMilestone({
                        ...milestone,
                        status: v as Milestone["status"],
                      })
                    }
                    options={[
                      { value: "planned", label: t("예정") },
                      { value: "done", label: t("완료") },
                    ]}
                  />
                </label>
                {(["tasks", "documents"] as const).map((kind) => (
                  <fieldset className="connection-picker" key={kind}>
                    <legend>
                      {kind === "tasks" ? t("관련 할 일") : t("관련 문서")}
                    </legend>
                    {data[kind]
                      .filter(
                        (item) =>
                          item.researchId === researchId && !item.archivedAt,
                      )
                      .map((item) => {
                        const field =
                          kind === "tasks" ? "taskIds" : "documentIds";
                        return (
                          <label key={item.id}>
                            <Checkbox
                              checked={milestone[field].includes(item.id)}
                              onCheckedChange={(next) =>
                                setMilestone({
                                  ...milestone,
                                  [field]: next
                                    ? [...milestone[field], item.id]
                                    : milestone[field].filter(
                                        (id) => id !== item.id,
                                      ),
                                })
                              }
                            />
                            {item.title}
                          </label>
                        );
                      })}
                  </fieldset>
                ))}
                {error && (
                  <p className="rms-error" role="alert">
                    {error}
                  </p>
                )}
              </DialogBody>
              <DialogFooter>
                {milestoneSaved && (
                  <Button
                    type="button"
                    variant="ghost"
                    className="dialog-aside"
                    disabled={busy}
                    onClick={() =>
                      void run(async () => {
                        const kept = milestoneSaved;
                        await save("milestones", {
                          ...kept,
                          archivedAt: new Date().toISOString(),
                        });
                        setMilestone(null);
                        undoToast(t("목표를 삭제했어요"), () =>
                          save("milestones", kept),
                        );
                      })
                    }
                  >
                    {t("목표 삭제")}
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setMilestone(null);
                    setError("");
                  }}
                >
                  {t("취소")}
                </Button>
                <Button type="submit" disabled={busy}>
                  {t("목표 저장")}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
export function PollPage() {
  const { pollId } = useParams(),
    w = useExperience(),
    { data, user, action } = w,
    p = data.polls.find((p) => p.id === pollId);
  const [selected, setSelected] = useState<string[] | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    participantReasonId = useId(),
    picksHeadingId = useId(),
    othersHeadingId = useId();
  const sending = useRef(false);
  const [confirmDialog, askConfirm] = useConfirm();
  useEffect(() => {
    setSelected(null);
    setError("");
  }, [pollId]);
  if (!p)
    return (
      <EmptyState
        title={t("시간 조율을 열 수 없어요")}
        description={t("초대받은 계정으로 로그인했는지 확인해 주세요.")}
        action={
          <Button asChild>
            <Link to="/r">{t("내 연구로 이동")}</Link>
          </Button>
        }
      />
    );
  const { recommended, others } = pollChoices(p);
  const mine = p.participants.find((m) => m.userId === user.id),
    available = selected ?? mine?.available ?? [],
    owner =
      data.researches.find((r) => r.id === p.researchId)?.ownerId === user.id,
    canConfirm = owner || p.organizerId === user.id,
    // 확정·취소는 머리의 상태 배지가 알려 주므로 참여자가 아닐 때만 이유를 보여요.
    participantReason =
      !mine &&
      !canConfirm &&
      p.status === "open" &&
      t("참석자로 초대된 사람만 가능한 시간을 고를 수 있어요.");
  async function run(input: Record<string, unknown>) {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setError("");
    try {
      await action("rms_poll_action", { id: p!.id, ...input });
      setSelected(null);
      toast.success(
        input.action === "confirm"
          ? t("미팅 시간을 확정했어요")
          : input.action === "cancel"
            ? t("시간 조율을 취소했어요")
            : t("가능한 시간을 저장했어요"),
      );
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }
  /** 후보 한 줄: 날짜와 시각 · 되는 사람 · 고르거나 확정하기. 같은 후보를 두 번 보여 주지 않아요. */
  function row(choice: PollRecommendation, top: boolean) {
    const { option } = choice;
    const picked = p!.selectedOptionId === option.id;
    const when = (
      <span className="poll-pick-when">
        <strong>{formatDate(option.start)}</strong>
        <span>
          {formatTime(option.start)} – {formatTime(option.end)}
        </span>
      </span>
    );
    return (
      <li
        key={option.id}
        className={`poll-pick${top || picked ? " is-top" : ""}`}
      >
        {mine && p!.status === "open" ? (
          <label className="poll-pick-check">
            <Checkbox
              disabled={busy}
              checked={available.includes(option.id)}
              onCheckedChange={(next) =>
                setSelected(
                  next
                    ? [...available, option.id]
                    : available.filter((id) => id !== option.id),
                )
              }
            />
            {when}
          </label>
        ) : (
          when
        )}
        <div className="poll-pick-who">
          {picked ? (
            <StatusBadge tone="positive">{t("확정된 시간")}</StatusBadge>
          ) : (
            <StatusBadge tone="neutral">
              {choice.everyone
                ? t("모두 가능")
                : t("{total}명 중 {count}명 가능", {
                    total: choice.total,
                    count: choice.count,
                  })}
            </StatusBadge>
          )}
          {!choice.everyone && choice.count > 0 && (
            <span className="poll-pick-missing">
              {t("{names}님은 고르지 않았어요", {
                names: choice.missing.join(", "),
              })}
            </span>
          )}
        </div>
        {canConfirm && p!.status === "open" && (
          <Button
            size="sm"
            variant={top ? "default" : "outline"}
            disabled={busy}
            onClick={() => void run({ action: "confirm", optionId: option.id })}
          >
            {t("이 시간으로 확정")}
          </Button>
        )}
      </li>
    );
  }
  return (
    <div className="experience-page poll-page">
      <PageHeader
        back={
          data.researches.some((r) => r.id === p.researchId) ? (
            <BackLink to={`/r/${p.researchId}/meetings?type=poll`}>
              {t("미팅")}
            </BackLink>
          ) : (
            <BackLink to="/r">{t("내 연구")}</BackLink>
          )
        }
        title={p.title}
        description={[
          p.researchName,
          p.status === "confirmed"
            ? t("미팅 시간이 확정됐어요.")
            : p.status === "cancelled"
              ? t("시간 조율이 취소됐어요.")
              : mine && t("가능한 시간을 모두 선택해 주세요."),
        ]
          .filter(Boolean)
          .join(" · ")}
        actions={
          <>
            <StatusBadge
              tone={p.status === "confirmed" ? "positive" : "neutral"}
            >
              {p.status === "confirmed"
                ? t("확정")
                : p.status === "cancelled"
                  ? t("취소")
                  : t("조율 중")}
            </StatusBadge>
            {canConfirm && p.status === "open" && (
              <Button
                size="sm"
                variant="outline"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(
                      new URL(`/schedule/${p.id}`, window.location.origin).href,
                    );
                    toast.success(t("링크를 복사했어요."));
                  } catch {
                    toast.error(t("링크를 복사하지 못했어요."));
                  }
                }}
              >
                <Icon name="link" size={16} />
                {t("링크 복사")}
              </Button>
            )}
          </>
        }
      />
      {error && <p className="rms-error">{error}</p>}
      {confirmDialog}
      <DisabledReason id={participantReasonId} reason={participantReason} />
      {recommended.length > 0 && (
        // 토스 챌린지 합격작처럼, 모든 사람의 표를 훑지 않아도 되는 시간을 먼저 보여 줘요(D-DS-22).
        <section className="poll-picks" aria-labelledby={picksHeadingId}>
          <h2 id={picksHeadingId}>{t("추천 시간")}</h2>
          <ol className="poll-picks-list">
            {recommended.map((choice, index) => row(choice, index === 0))}
          </ol>
        </section>
      )}
      {others.length > 0 && (
        <section className="poll-picks" aria-labelledby={othersHeadingId}>
          <h2 id={othersHeadingId}>
            {recommended.length > 0 ? t("다른 시간") : t("후보 시간")}
          </h2>
          <ol className="poll-picks-list">
            {others.map((choice) => row(choice, false))}
          </ol>
        </section>
      )}
        <div className="bottom-actions">
          {canConfirm && p.status === "open" && (
            <Button
              variant="ghost"
              disabled={busy}
              onClick={async () => {
                if (
                  await askConfirm({
                    title: t("시간 조율을 취소할까요?"),
                    description: t(
                      "지금까지 받은 응답으로는 시간을 확정할 수 없어요.",
                    ),
                    confirmLabel: t("시간 조율 취소"),
                    cancelLabel: t("계속 조율"),
                    destructive: true,
                  })
                )
                  void run({ action: "cancel" });
              }}
            >
              {t("시간 조율 취소")}
            </Button>
          )}
          {mine && p.status === "open" && (
            <Button
              variant={canConfirm && recommended.length > 0 ? "outline" : "default"}
              disabled={busy}
              onClick={() => void run({ action: "respond", available })}
            >
              {t("가능한 시간 저장")}
            </Button>
          )}
          {p.meetingId &&
            data.researches.some((r) => r.id === p.researchId) && (
              <Button asChild>
                <Link to={`/r/${p.researchId}/meetings/${p.meetingId}`}>
                  {t("확정한 미팅 열기")}
                </Link>
              </Button>
            )}
        </div>
    </div>
  );
}
