import { addDays, weekdayOf } from "./datetime";
import type { WorkspaceData } from "./domain";

/** 요일 값(자료). 화면에는 WeekStrip이 지금 언어의 요일 이름으로 바꿔 보여 줍니다. */
const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"] as const; // i18n-ignore
const DAYS_IN_WEEK = 7;

export interface WeekItem {
  id: string;
  kind: "meeting" | "task";
  title: string;
  /** 미팅 시작 시간(HH:mm). 마감은 없음 */
  time: string | null;
  href: string;
}

export interface WeekDay {
  key: string;
  weekday: (typeof WEEKDAYS)[number];
  day: number;
  month: number;
  isToday: boolean;
  items: WeekItem[];
}

/** 그날이 든 주(일요일 시작, 큰 캘린더와 같음)의 7일 키. 달력으로만 세어 시간대 영향이 없습니다. */
export function weekKeys(anchorKey: string): string[] {
  const sunday = addDays(anchorKey, -weekdayOf(anchorKey));
  return Array.from({ length: DAYS_IN_WEEK }, (_, i) => addDays(sunday, i));
}

function itemsByDay(
  data: Pick<WorkspaceData, "meetings" | "tasks">,
  researchId: string,
): Map<string, WeekItem[]> {
  const meetings = data.meetings
    .filter(
      (m) =>
        m.researchId === researchId &&
        !m.archivedAt &&
        m.status !== "cancelled" &&
        m.date,
    )
    .sort((a, b) => (a.time ?? "99:99").localeCompare(b.time ?? "99:99"))
    .map((m) => ({
      date: m.date as string,
      item: {
        id: m.id,
        kind: "meeting" as const,
        title: m.title,
        time: m.time,
        href: `/r/${researchId}/meetings/${m.id}`,
      },
    }));
  const deadlines = data.tasks
    .filter(
      (t) =>
        t.researchId === researchId &&
        !t.archivedAt &&
        t.status !== "done" &&
        t.dueDate,
    )
    .map((t) => ({
      date: t.dueDate as string,
      item: {
        id: t.id,
        kind: "task" as const,
        title: t.title,
        time: null,
        href: `/r/${researchId}/tasks/${t.id}`,
      },
    }));
  const byDay = new Map<string, WeekItem[]>();
  for (const { date, item } of [...meetings, ...deadlines]) {
    byDay.set(date, [...(byDay.get(date) ?? []), item]);
  }
  return byDay;
}

/** 홈 주간 띠: 그 주 7일과 날마다의 미팅(시간순) → 남은 할 일 마감 */
export function buildWeek({
  data,
  researchId,
  anchorKey,
  todayKey,
}: {
  data: Pick<WorkspaceData, "meetings" | "tasks">;
  researchId: string;
  anchorKey: string;
  todayKey: string;
}): WeekDay[] {
  const byDay = itemsByDay(data, researchId);
  return weekKeys(anchorKey).map((key) => ({
    key,
    weekday: WEEKDAYS[weekdayOf(key)],
    day: Number(key.slice(8, 10)),
    month: Number(key.slice(5, 7)),
    isToday: key === todayKey,
    items: byDay.get(key) ?? [],
  }));
}
