import { t } from "@/lib/i18n";
import { formatClock } from "@/lib/time-format";
import { useRef } from "react";
import { BrandMark, BrandWordmark } from "@/components/brand/Brand";
import { useZoomInto } from "@/lib/use-zoom-into";
import { Icon } from "@/components/icons";
import { formatDate } from "@/lib/domain";
import { daysUntil } from "@/lib/home-brief";
import { seoulToday } from "@/lib/home-meeting";
import type { OnboardingMeeting } from "@/lib/onboarding";

const MENUS = [t("홈"), t("미팅"), t("원고")];
const RAIL_ITEMS = [
  { icon: "sparkles", label: t("도우미") },
  { icon: "check-circle", label: t("할 일"), active: true },
  { icon: "decision", label: t("결정") },
  { icon: "folder", label: t("자료") },
] as const;

export interface HomePreviewProps {
  name: string;
  description: string;
  /** 고른 단계 이름. 아직 답하지 않았으면 undefined, ‘나중에’면 null */
  phaseTitle?: string | null;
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
 * + 오른쪽 할 일 패널과 아이콘 줄.
 * 답하기 전에도 실제 홈의 빈 화면 구성을 그대로 두고, 입력할 때마다 해당 자리가 자연스럽게 채워져
 * ‘연구 시작하기’ 뒤 실제 연구 홈으로 끊김 없이 확대 전환됩니다.
 */
export function HomePreview({
  name,
  description,
  phaseTitle,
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
  const dateObj = meeting?.date ? new Date(`${meeting.date}T00:00:00+09:00`) : null;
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
            <span className="ob-topbar-avatar" />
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
                  {whenLine || intro || t("미팅 목표를 아직 정하지 않았어요.")}
                </span>
              </div>
              <span
                className={`ob-stage-link ${phaseTitle ? "ob-filled" : "is-placeholder"}`}
                data-part="phase"
              >
                <span>{phaseTitle || t("단계와 주요 목표 정하기")}</span>
                <Icon name="chevron-right" size={10} />
              </span>
            </div>

            {/* 실제 다음 미팅 한 장 카드(NextMeetingCard)와 같은 2단 구성 */}
            <div className="ob-card ob-card-meeting" data-part="meeting">
              <div className="ob-meeting-top">
                <span
                  className={`ob-date-tile ${dayNumber ? "ob-filled" : "is-placeholder"}`}
                >
                  <small>{monthLabel || "—"}</small>
                  <b>{dayNumber ?? "—"}</b>
                </span>
                <div className="ob-meeting-copy">
                  <strong className={meeting ? "ob-filled" : "is-placeholder"}>
                    {meeting?.title || t("지도 미팅")}
                  </strong>
                  <small className="ob-empty">
                    {t("미팅 목표를 아직 정하지 않았어요.")}
                  </small>
                </div>
                <span
                  className={`ob-lead ${leadLabel || meeting ? "ob-filled" : "is-placeholder"}`}
                >
                  {leadLabel || t("미팅 준비하기")}
                </span>
              </div>
              <div className="ob-meeting-split">
                <div className="ob-meeting-col">
                  <span className="ob-card-label">{t("가져갈 것")}</span>
                  <span className="ob-empty">
                    {t("할 일이나 질문을 추가해 주세요.")}
                  </span>
                </div>
                <div className="ob-meeting-col ob-meeting-col-right">
                  <span className="ob-card-label">{t("지난 미팅 피드백")}</span>
                  <span className="ob-empty">
                    {t("지난 미팅 기록이 아직 없어요.")}
                  </span>
                </div>
              </div>
            </div>

            {/* 실제 홈 아래 두 카드(HomeCards): 할 일 · 교수님께 보낸 것 */}
            <div className="ob-below">
              <div className="ob-card ob-card-sub">
                <div className="ob-sub-head">
                  <span className="ob-card-label">{t("할 일")}</span>
                  <span className="ob-sub-more">{t("모두 보기")}</span>
                </div>
                <span className="ob-empty">{t("남은 할 일이 없어요.")}</span>
                <span className="ob-quick-add">
                  <span>{t("할 일 추가")}</span>
                  <Icon name="plus" size={9} />
                </span>
              </div>
              <div className="ob-card ob-card-sub">
                <div className="ob-sub-head">
                  <span className="ob-card-label">{t("교수님께 보낸 것")}</span>
                  <span className="ob-sub-more">{t("모두 보기")}</span>
                </div>
                <span className="ob-empty">
                  {t("아직 교수님께 보낸 검토 요청이 없어요.")}
                </span>
              </div>
            </div>
          </div>

          {/* 오른쪽 할 일 패널(TasksPanel) 축소형 */}
          <aside className="ob-side-panel">
            <div className="ob-side-head">
              <strong>{t("할 일")}</strong>
              <Icon name="plus" size={10} />
            </div>
            <div className="ob-side-tabs">
              <b>{t("모두")}</b>
              <span>{t("할 일")}</span>
              <span>{t("피드백")}</span>
            </div>
            <div className="ob-side-empty">
              <Icon name="check-circle" size={11} />
              <span>{t("남은 할 일이 없어요.")}</span>
            </div>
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
