import { addDays, weekdayOf } from "@/lib/datetime";
import { formatDate } from "@/lib/domain";
import type { DayItem } from "./model";

/** 일요일에 시작하는 주의 첫날 */
export function weekStart(date: string): string {
  return addDays(date, -weekdayOf(date));
}

/** "2026-12" 달의 달력 칸(앞뒤 달 포함, 주 단위로 꽉 찬 배열) */
export function monthCells(month: string): string[] {
  const first = `${month}-01`;
  const start = weekStart(first);
  const days: string[] = [];
  for (let at = start; days.length < 42; at = addDays(at, 1)) {
    if (days.length % 7 === 0 && days.length > 0 && at.slice(0, 7) > month) break;
    days.push(at);
  }
  return days;
}

export function shiftMonth(month: string, step: number): string {
  const [year, number] = month.split("-").map(Number);
  const at = year * 12 + number - 1 + step;
  return `${Math.floor(at / 12)}-${String((at % 12) + 1).padStart(2, "0")}`;
}

/** 달을 옮겨도 고른 날짜를 되도록 지킵니다(31일 → 30일). */
export function sameDayIn(month: string, date: string): string {
  const cells = monthCells(month).filter((cell) => cell.startsWith(month));
  const wanted = `${month}${date.slice(7)}`;
  return cells.includes(wanted) ? wanted : (cells.at(-1) ?? `${month}-01`);
}

export function dayNumber(date: string): string {
  return String(Number(date.slice(8, 10)));
}

export const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6] as const;

/** 요일 한 글자("일"~"토") */
export function weekdayShort(day: number): string {
  return formatDate(addDays("2026-12-13", day), { weekday: "short" });
}

export function byDate(items: DayItem[]): Map<string, DayItem[]> {
  const map = new Map<string, DayItem[]>();
  for (const item of items) {
    const list = map.get(item.date);
    if (list) list.push(item);
    else map.set(item.date, [item]);
  }
  return map;
}
