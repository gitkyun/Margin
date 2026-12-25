import { t } from "@/lib/i18n";
import { formatClock } from "@/lib/time-format";
import { useRef } from "react";
import {
  AssistantMascot,
  BrandMark,
  BrandWordmark,
} from "@/components/brand/Brand";
import { StartArt } from "@/components/home/StartArt";
import { FileGlyph } from "@/components/FileGlyph";
import { useZoomInto } from "@/lib/use-zoom-into";
import { Icon } from "@/components/icons";
import { Avatar } from "@/components/ui/avatar";
import { formatInstant } from "@/lib/datetime";
import { formatDate } from "@/lib/domain";
import { daysUntil } from "@/lib/home-brief";
import { seoulToday } from "@/lib/home-meeting";
import type { OnboardingMeeting } from "@/lib/onboarding";

const MENUS = [t("홈"), t("미팅"), t("원고")];
const RAIL_ITEMS = [
  { icon: "sparkles", label: t("도우미"), active: true },
  { icon: "tasks", label: t("할 일") },
  { icon: "decision", label: t("결정") },
  { icon: "folder", label: t("자료") },
] as const;

/** 첫 기록을 남기는 길 셋(실제 첫 홈의 시작 카드) */
const START_WAYS = [
  { kind: "record", label: t("녹음 시작") },
  { kind: "written", label: t("서면 피드백 붙여넣기") },
  { kind: "review", label: t("첫 원고 검토 요청하기") },
] as const;

export interface HomePreviewProps {
  name: string;
  /** 오른쪽 위 프로필 사진의 주인 */
  userName: string;
  description: string;
  /** 고른 단계 이름. 아직 답하지 않았으면 undefined, ‘나중에’면 null */
  phaseTitle?: string | null;
  /** 고른 단계의 차례(1부터)와 전체 단계 수 */
  phaseNumber?: number;
  phaseTotal?: number;
  /** 세 번째 질문에 답했는지와 그 결과(건너뛰면 null) */
  meeting?: OnboardingMeeting | null;
  leadLabel?: string;
  /** 지금 묻는 질문이 채우는 자리. 전체 화면에서 그 자리로 확대해 들어갑니다. */
  focus?: "name" | "phase" | "meeting";
  /** 첫 질문에서 적은 지도교수 수. 0이면 줄을 내지 않습니다. */
  advisorCount?: number;
}

/**
 * 온보딩 오른쪽의 연구 홈 미리보기(실제 연구 홈과 같은 3영역 뼈대):
 * 상단 줄(로고·연구 이름·홈/미팅/원고·찾기) + 가운데 홈(머리·다음 미팅 카드·할 일/교수님께 보낸 것)
 * + 오른쪽 연구 도우미 창과 아이콘 줄.
 * 미팅을 답하기 전에는 실제 첫 홈처럼 시작하는 길 셋을 그림으로, 답한 뒤에는 채워질 자리를 옅은 줄로 보여 줍니다.
 * 입력할 때마다 해당 자리가 채워지고, ‘연구 시작하기’ 뒤 실제 연구 홈으로 끊김 없이 커집니다.
 */
export function HomePreview({
  name,
  userName,
  description,
  phaseTitle,
  phaseNumber = 0,
  phaseTotal = 0,
  meeting,
  leadLabel,
  focus,
  advisorCount = 0,
}: HomePreviewProps) {
  const title = name.trim();
  const intro = description.trim();
  const frame = useRef<HTMLDivElement>(null);
  const today = seoulToday();
  const days = meeting?.date ? daysUntil(meeting.date, today) : null;
  const dateObj = meeting?.date
    ? new Date(`${meeting.date}T00:00:00+09:00`)
    : null;
  const monthLabel =
    dateObj && !Number.isNaN(dateObj.getTime())
      ? t("{month}월", { month: dateObj.getMonth() + 1 })
      : null;
  const dayNumber =
    dateObj && !Number.isNaN(dateObj.getTime()) ? dateObj.getDate() : null;
  const whenLine = meeting?.date
    ? [
        formatDate(meeting.date, {
          month: "long",
          day: "numeric",
          weekday: "long",
        }),
        meeting.time ? formatClock(meeting.time) : "",
      ]
        .filter(Boolean)
        .join(" ")
    : "";

  // 지금 묻는 질문이 채우는 자리로 전체 화면에서 확대해 들어갑니다.
  useZoomInto(frame, focus && `[data-part="${focus}"]`, focus ?? "whole", {
    zoomedValue: focus,
    refitKey: [
      title,
      intro,
      advisorCount,
      phaseTitle,
      meeting?.date,
      meeting?.time,
      meeting?.title,
    ].join("|"),
  });

  return (
    <div className="ob-window" ref={frame} aria-hidden="true" inert>
      <div className="ob-window-canvas" data-zoom-canvas>
        {/* 실제 상단 줄(TopBar)과 같은 구성 */}
        <div className="ob-topbar">
          <span className="ob-topbar-brand">
            <BrandMark className="ob-rail-mark" />
            <BrandWordmark className="ob-rail-wordmark" />
          </span>
          <span
            className={`ob-topbar-research ${title ? "ob-filled" : "is-placeholder"}`}
            data-part="name"
          >
            <span>{title || t("연구 이름")}</span>
            <Icon name="chevron-down" size={10} />
          </span>
          <span className="ob-topbar-menus">
            {MENUS.map((label, index) => (
              <span
                key={label}
                className={index === 0 ? "ob-topbar-current" : undefined}
              >
                {label}
              </span>
            ))}
          </span>
          <span className="ob-topbar-search-pill">
            <Icon name="search" size={10} />
            <span>{t("찾기")}</span>
          </span>
          <span className="ob-topbar-right">
            {advisorCount > 0 && (
              <span className="ob-chip ob-filled">
                <Icon name="users" variant="fill" size={10} />
                {t("지도교수 {count}명", { count: advisorCount })}
              </span>
            )}
            <Avatar me name={userName} size={16} />
          </span>
        </div>

        {/* 실제 앱 본문 3열: 가운데 연구 홈 + 오른쪽 할 일 패널 + 오른쪽 아이콘 줄 */}
        <div className="ob-shell-body">
          <div className="ob-main">
            {/* 연구 홈 머리: 왼쪽 다음 미팅 D-day + 날짜, 오른쪽 현재 단계 링크 */}
            <div className="ob-head">
              <div className="ob-head-copy">
                {meeting ? (
                  days !== null ? (
                    <strong className="ob-hero-title ob-filled">
                      {days <= 0 ? (
                        <>
                          {t("오늘은")} <em>{t("미팅 날")}</em>
                          {t("이에요")}
                        </>
                      ) : (
                        <>
                          {t("다음 미팅까지")}{" "}
                          <em>{t("{days}일", { days })}</em>
                        </>
                      )}
                    </strong>
                  ) : (
                    <strong className="ob-hero-title ob-filled">
                      {t("다음 미팅 날짜를 정해 주세요")}
                    </strong>
                  )
                ) : meeting === null ? (
                  <strong className="ob-hero-title ob-filled">
                    {t("다음 미팅이 아직 없어요")}
                  </strong>
                ) : (
                  <strong className="ob-hero-title is-placeholder">
                    {t("다음 미팅이 아직 없어요")}
                  </strong>
                )}
                <span
                  className={`ob-description ${whenLine || intro ? "ob-filled" : "is-placeholder"}`}
                >
                  {whenLine || intro || t("오늘 {date}", { date: todayLine() })}
                </span>
              </div>
              <span
                className={`ob-stage-link ${phaseTitle ? "ob-filled" : "is-placeholder"}`}
                data-part="phase"
              >
                <span>
                  {phaseTitle && phaseNumber > 0 && (
                    <small>{t("{number}단계", { number: phaseNumber })}</small>
                  )}
                  {phaseTitle || t("단계와 주요 목표 정하기")}
                </span>
                {phaseTitle && (
                  <span className="ob-steps">
                    {Array.from({ length: phaseTotal }, (_, index) => (
                      <i
                        key={index}
                        data-now={index + 1 === phaseNumber || undefined}
                      />
                    ))}
                  </span>
                )}
              </span>
            </div>

            {/* 실제 다음 미팅 한 장 카드(NextMeetingCard)와 같은 구성 */}
            <div className="ob-card ob-card-meeting" data-part="meeting">
              <div className="ob-meeting-top">
                {dayNumber ? (
                  <span className="ob-date-tile ob-filled">
                    <small>{monthLabel}</small>
                    <b>{dayNumber}</b>
                  </span>
                ) : (
                  <span className="ob-date-tile" data-empty>
                    <Icon name="calendar" variant="fill" size={14} />
                  </span>
                )}
                <div className="ob-meeting-copy">
                  <strong className={meeting ? "ob-filled" : undefined}>
                    {meeting?.title ||
                      t("미팅을 잡으면 준비할 것을 모아 드려요")}
                  </strong>
                  <small className="ob-empty">
                    {meeting
                      ? t("미팅 목표를 아직 정하지 않았어요.")
                      : t("날짜와 목표만 적으면 돼요.")}
                  </small>
                </div>
                <span className={`ob-lead ${leadLabel ? "ob-filled" : ""}`}>
                  {leadLabel || t("다음 미팅 잡기")}
                </span>
              </div>
              {meeting ? (
                <div className="ob-meeting-split">
                  <div className="ob-meeting-col">
                    <span className="ob-card-label">{t("가져갈 것")}</span>
                    <GhostRows widths={[62, 48, 70]} box />
                  </div>
                  <div className="ob-meeting-col ob-meeting-col-right">
                    <span className="ob-card-label">
                      {t("지난 미팅 피드백")}
                    </span>
                    <GhostRows widths={[54, 66, 44]} />
                  </div>
                </div>
              ) : (
                <div className="ob-ways">
                  {START_WAYS.map((way) => (
                    <span key={way.kind}>
                      <span className="ob-way-art">
                        <StartArt kind={way.kind} />
                      </span>
                      <b>{way.label}</b>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* 실제 홈 아래 두 카드(HomeCards): 할 일 · 교수님께 보낸 것. 미팅을 답한 뒤에 나옵니다. */}
            {meeting && (
              <div className="ob-below">
                <div className="ob-card ob-card-sub">
                  <span className="ob-card-label">{t("할 일")}</span>
                  <GhostRows widths={[58, 46]} box />
                  <span className="ob-quick-add">
                    <span>{t("할 일 추가")}</span>
                    <Icon name="plus" size={9} />
                  </span>
                </div>
                <div className="ob-card ob-card-sub">
                  <span className="ob-card-label">{t("교수님께 보낸 것")}</span>
                  <span className="ob-sent">
                    <FileGlyph fileName="draft.pdf" size="sm" />
                    <span className="ob-ghost">
                      <i style={{ width: "72%" }} />
                      <i style={{ width: "46%" }} />
                    </span>
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* 오른쪽 연구 도우미 창(AssistantSidePanel) 축소형 */}
          <aside className="ob-side-panel">
            <strong className="ob-side-head">{t("연구 도우미")}</strong>
            <span className="ob-side-hero">
              <AssistantMascot state="question" size={34} />
              <b>{t("어떤 기록을 찾을까요?")}</b>
            </span>
            <span className="ob-side-composer">
              <i />
              <span>
                <Icon name="sparkles" variant="fill" size={8} />
                <i />
              </span>
            </span>
          </aside>

          {/* 오른쪽 아이콘 줄(SideRail) 축소형 */}
          <div className="ob-rail">
            {RAIL_ITEMS.map((item) => (
              <span
                key={item.label}
                className={`ob-rail-item ${"active" in item && item.active ? "is-active" : ""}`}
              >
                <Icon name={item.icon} size={11} />
                <small>{item.label}</small>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** 앞으로 채워질 줄. ‘없어요’라는 글 대신 옅은 줄로 자리만 보여 줍니다. */
function GhostRows({ widths, box }: { widths: number[]; box?: boolean }) {
  return (
    <span className="ob-ghost-rows">
      {widths.map((width, index) => (
        <span key={index} data-box={box || undefined}>
          <i />
          <i style={{ width: `${width}%` }} />
        </span>
      ))}
    </span>
  );
}

const todayLine = () =>
  formatInstant(new Date(), { month: "long", day: "numeric", weekday: "long" });
