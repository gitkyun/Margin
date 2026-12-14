import type { Meeting } from "./domain";
import { clockKey, todayKey } from "./datetime";

/** 오늘 날짜(YYYY-MM-DD)와 지금 시각(HH:MM). 한국 시간(lib/datetime)이라 미팅 문자열과 그대로 비교합니다. */
export { clockKey as seoulNowTime, todayKey as seoulToday };

/** Finished records must never become the home recording/preparation target. */
/**
 * 홈의 '다음 미팅'이 될 수 있는 미팅: 녹음 중이거나 날짜가 지나지 않은 준비 중 미팅입니다.
 * 서면 피드백(IA v2 08 §4.0)·보관한 미팅·끝난 미팅은 되지 않습니다. 홈과 '다음 미팅으로 지정' 메뉴가 같이 씁니다.
 */
export function canBeNextMeeting(
  meeting: Meeting,
  today = todayKey(),
): boolean {
  return (
    !meeting.archivedAt &&
    (meeting.recordType ?? "meeting") === "meeting" &&
    (meeting.status === "recording" ||
      (meeting.status === "preparing" &&
        (!meeting.date || meeting.date >= today)))
  );
}

export function selectNextMeeting(
  meetings: Meeting[],
  preferredId?: string | null,
  today = todayKey(),
) {
  const active = meetings.filter((m) => canBeNextMeeting(m, today));
  return (
    active.find((m) => m.status === "recording") ??
    active.find((m) => m.id === preferredId) ??
    [...active].sort((a, b) =>
      `${a.date ?? "9999"} ${a.time ?? ""}`.localeCompare(
        `${b.date ?? "9999"} ${b.time ?? ""}`,
      ),
    )[0]
  );
}
