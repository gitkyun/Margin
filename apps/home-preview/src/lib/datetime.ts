import { dateLocale, t } from "@/lib/i18n";
import { timeParts } from "./time-format";

/**
 * 마진의 날짜·시간 기준 하나(D24, 07 최종 기획안).
 *
 * - 기록 시각(ISO 타임스탬프: 저장·검토 요청·응답·완료 시각)은 기기 시간대와 관계없이
 *   한국 시간(Asia/Seoul)으로 읽고 씁니다. 같은 검토가 화면이나 기기마다 다른 날로 보이지 않게
 *   하려는 것입니다. 예: UTC 11월 17일 15:03은 한국 시간 11월 18일 0:03입니다.
 * - 날짜만 있는 값(`YYYY-MM-DD`: 미팅 날, 마감일, 제출일)은 시간대를 거치지 않고 그 날짜를 씁니다.
 *   미팅 시각(`HH:mm`)과 시간 조율 후보처럼 사람이 고른 시각도 한국 시간 벽시계 값으로 봅니다.
 * - ‘오늘’도 한국 시간 날짜입니다.
 *
 * 화면에 날짜·시각을 쓰거나 날짜를 세는 코드는 이 모듈을 씁니다.
 */
export const APP_TIME_ZONE = "Asia/Seoul";

/** 한국 시간의 UTC 차. 서머타임이 없어 늘 같습니다. */
const KST_OFFSET = "+09:00";
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const WALL_CLOCK = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const DAY_MS = 86_400_000;

const KEY_FORMAT = new Intl.DateTimeFormat("en-CA", {
  timeZone: APP_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const CLOCK_FORMAT = new Intl.DateTimeFormat("en-GB", {
  timeZone: APP_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

type Instant = string | Date | null | undefined;

function toInstant(value: Instant): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.valueOf()) ? null : date;
}

/** 날짜만 있는 값(`YYYY-MM-DD`)인지 */
export function isDateOnly(value: string): boolean {
  return DATE_ONLY.test(value);
}

/** 날짜 키(`YYYY-MM-DD`). 날짜만 있는 값은 그대로, 시각은 한국 시간 날짜로 바꿉니다. 잘못된 값은 빈 글자. */
export function dateKey(value: Instant): string {
  if (typeof value === "string" && DATE_ONLY.test(value)) return value;
  const date = toInstant(value);
  return date ? KEY_FORMAT.format(date) : "";
}

/** 오늘(`YYYY-MM-DD`, 한국 시간) */
export function todayKey(now: Date = new Date()): string {
  return KEY_FORMAT.format(now);
}

/** 한국 시간 시·분(`HH:mm`, 24시간제). 미팅 시각 문자열과 그대로 비교합니다. 잘못된 값은 빈 글자. */
export function clockKey(value: Instant = new Date()): string {
  const date = toInstant(value);
  return date ? CLOCK_FORMAT.format(date) : "";
}

/** 한국 시간 달(`YYYY-MM`). 월간 사용량을 셀 때 씁니다. */
export function monthKey(value: Instant = new Date()): string {
  return dateKey(value).slice(0, 7);
}

/** 한국 시간 벽시계 값(`YYYY-MM-DDTHH:mm`)을 그 순간으로 읽습니다. 시간대가 붙은 값은 그대로 읽습니다. */
export function fromWallClock(value: string): Date | null {
  return toInstant(WALL_CLOCK.test(value) ? `${value}:00${KST_OFFSET}` : value);
}

/** 날짜 키에 날 수를 더합니다. 달력으로만 세서 시간대 영향이 없습니다. */
export function addDays(key: string, days: number): string {
  return new Date(Date.parse(`${key.slice(0, 10)}T00:00:00Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

/** 두 날짜 사이의 날 수(`to` − `from`). 시각을 주면 한국 시간 날짜로 셉니다. 읽을 수 없으면 null. */
export function daysBetween(from: Instant, to: Instant): number | null {
  const start = Date.parse(`${dateKey(from)}T00:00:00Z`);
  const end = Date.parse(`${dateKey(to)}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end)) return null;
  return Math.round((end - start) / DAY_MS);
}

/** 날짜 키의 요일 번호(0 = 일요일) */
export function weekdayOf(key: string): number {
  return new Date(`${key.slice(0, 10)}T00:00:00Z`).getUTCDay();
}

/** 기록 시각을 원하는 모양으로 씁니다(한국 시간). 잘못된 값은 빈 글자. */
export function formatInstant(
  value: Instant,
  options: Intl.DateTimeFormatOptions,
): string {
  const date = toInstant(value);
  if (!date) return "";
  return new Intl.DateTimeFormat(dateLocale(), {
    ...options,
    timeZone: APP_TIME_ZONE,
  }).format(date);
}

/**
 * 날짜 표기: ‘11월 18일 (수)’. 날짜만 있는 값은 그 날짜, 시각은 한국 시간 날짜로 씁니다.
 * 값이 없으면 ‘날짜 미정’, 읽을 수 없으면 빈 글자.
 */
export function formatDate(
  value?: string | null,
  options: Intl.DateTimeFormatOptions = {
    month: "long",
    day: "numeric",
    weekday: "short",
  },
): string {
  if (!value) return t("날짜 미정");
  const key = dateKey(value);
  if (!key) return "";
  return new Intl.DateTimeFormat(dateLocale(), {
    ...options,
    timeZone: "UTC",
  }).format(new Date(`${key}T12:00:00Z`));
}

/**
 * 기록 시각 표기 하나: ‘11월 9일 (월) 14:00’(12시간제를 고르면 ‘오후 2:00’, lib/time-format.ts).
 * 한국 시간으로 쓰고, 올해가 아니면 연도를 앞에 붙이며, 초는 쓰지 않습니다. `time: false`면 날짜만.
 */
export function formatDateTime(
  value?: string | null,
  { time = true }: { time?: boolean } = {},
): string {
  const date = toInstant(value);
  if (!date) return "";
  const otherYear = dateKey(date).slice(0, 4) !== todayKey().slice(0, 4);
  return formatInstant(date, {
    ...(otherYear && { year: "numeric" }),
    month: "long",
    day: "numeric",
    weekday: "short",
    ...(time && timeParts()),
  });
}

/** 시각만: ‘14:02’ 또는 ‘오후 2:02’(한국 시간, 시각 표기 설정을 따름) */
export function formatTime(value: Instant): string {
  return formatInstant(value, timeParts());
}

/** 오늘(한국 시간)부터 그날까지를 ‘오늘·내일·3일 뒤·2일 지남’으로 씁니다. */
export function relativeDay(
  value?: string | null,
  today: Date = new Date(),
): string | null {
  if (!value) return null;
  const days = daysBetween(todayKey(today), value);
  if (days === null) return null;
  if (days === 0) return t("오늘");
  if (days === 1) return t("내일");
  return days > 0
    ? t("{days}일 뒤", { days })
    : t("{days}일 지남", { days: -days });
}
