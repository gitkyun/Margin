import { t } from "@/lib/i18n";
import { EXPANDING_CLASS } from "@/lib/expand-home";
import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { useWorkspace } from "@/lib/workspace";
import {
  notificationHref,
  unreadReviewNotifications,
} from "@/lib/notifications";
import { EmptyState } from "@/components/common";
import {
  selectNextMeeting,
  seoulNowTime,
  seoulToday,
} from "@/lib/home-meeting";
import { useOptionalRecorder } from "@/components/recording/RecordingProvider";
import { selectHomeAction } from "@/lib/home-action";
import { HomeTour } from "@/components/home/HomeTour";
import { clearTourRequest, isTourRequested, shouldShowTour } from "@/lib/tour";
import { HomeCards } from "./home/HomeCards";
import { HomeHead } from "./home/HomeHead";
import { NextMeetingCard } from "./home/NextMeetingCard";
import "./research-home.css";
import "./home/home.css";
import { queryDown } from "@/design/responsive";
import { useMediaQuery } from "@/lib/use-media-query";
import { MobileHome } from "./home/MobileHome";

const TOUR_DELAY_MS = 500;
/** 온보딩 전환(바뀌기·멈춤·커지기 2.5초)이 끝난 뒤 */
const TOUR_DELAY_AFTER_EXPAND_MS = 3200;

/**
 * 연구 홈(피그마 프레임 993:285). 다음 미팅까지 남은 날과 연구 단계,
 * 다음 미팅 한 장(가져갈 것 · 지난 미팅 피드백), 그 아래 할 일 · 교수님께 보낸 것 두 카드를 둡니다.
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
  // 미팅도 할 일도 보낸 것도 없는 막 만든 연구: 빈 카드 두 장 대신 시작 카드 하나만 둡니다(03 §9).
  const fresh =
    !meetings.length &&
    !data.tasks.some(
      (task) => task.researchId === researchId && !task.archivedAt,
    ) &&
    !data.reviews.some(
      (request) =>
        request.researchId === researchId &&
        !request.archivedAt &&
        request.status !== "draft",
    );

  return (
    <div className="rh-home hm-home">
      {tour && (
        <HomeTour onDone={endTour} onUnavailable={() => setTour(false)} />
      )}
      <HomeHead
        base={base}
        next={next}
        today={today}
        phases={phases}
        current={current}
      />
      <NextMeetingCard
        base={base}
        next={next}
        meetings={meetings}
        action={action}
        disabled={archived}
      />
      {!fresh && (
        <HomeCards
          researchId={researchId}
          carryIds={next?.taskIds ?? []}
          archived={archived}
        />
      )}
    </div>
  );
}
