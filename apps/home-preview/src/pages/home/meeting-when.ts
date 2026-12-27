import { formatDate, type Meeting } from "@/lib/domain";
import { formatClock } from "@/lib/time-format";

/** 미팅 날짜와 시각: ‘12월 21일 월요일 14:00’(시각 표기 설정을 따름) */
export function meetingWhen(meeting: Pick<Meeting, "date" | "time">): string {
  const date = formatDate(meeting.date, {
    month: "long",
    day: "numeric",
    weekday: "long",
  });
  return meeting.time ? `${date} ${formatClock(meeting.time)}` : date;
}
