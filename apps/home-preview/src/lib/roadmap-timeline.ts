import { daysBetween } from "./datetime";
import {
  isDateKey,
  timelineMonths,
  timelineOffset,
  type TimelineMonth,
} from "./roadmap-plan";

/** 막대 상태: AI·자동 계산 초안, 예정, 진행 중, 완료 */
export type RoadmapTone = "proposal" | "planned" | "active" | "done";

export interface RoadmapBarInput {
  id: string;
  title: string;
  /** YYYY-MM-DD */
  startDate: string;
  /** YYYY-MM-DD */
  endDate: string;
  tone?: RoadmapTone;
}

export interface RoadmapMarkerInput {
  id: string;
  label: string;
  /** YYYY-MM-DD */
  date: string;
  /** 이 막대(단계) 줄에 놓습니다. 없거나 그 막대가 보이지 않으면 맨 위 목표 줄에 놓습니다. */
  rowId?: string;
  done?: boolean;
}

export interface RoadmapMonthCell extends TimelineMonth {
  /** 눈금 전체에서 이 달이 시작하는 자리와 너비(0~1) */
  start: number;
  width: number;
  /** 넓은 화면에서 연도를 함께 적는 달: 첫 달과 1월 */
  showYear: boolean;
  /** 좁은 화면에서 이름을 보일 달. 1월부터 같은 간격으로 솎아 1월은 늘 보입니다. */
  compact: boolean;
}

export interface PlacedMarker<M> {
  marker: M;
  /** 그날의 가운데 자리(0~1) */
  at: number;
  /** 오늘부터 남은 날(지났으면 음수) */
  days: number;
  /** 날짜가 지났는데 끝내지 않음 */
  overdue: boolean;
}

export interface RoadmapRow<B, M> {
  bar: B;
  left: number;
  width: number;
  /** 시작일부터 오늘까지 지난 몫(0~1). 시작 전 0, 끝난 뒤 1 */
  progress: number;
  markers: PlacedMarker<M>[];
}

export interface RoadmapLayout<B, M> {
  months: RoadmapMonthCell[];
  rows: RoadmapRow<B, M>[];
  /** 보이는 막대에 속하지 않은 표시(맨 위 목표 줄) */
  loose: PlacedMarker<M>[];
  /** 오늘의 가운데 자리(0~1). 눈금 밖이면 null */
  today: number | null;
}

/** 좁은 화면에서 달 이름을 몇 달마다 보일지. 보이는 이름이 여섯 개 남짓이 되게 12의 약수로 고릅니다. */
export function compactMonthStep(count: number): number {
  if (count <= 6) return 1;
  if (count <= 12) return 2;
  if (count <= 18) return 3;
  if (count <= 36) return 6;
  return 12;
}

/** 시작일부터 오늘까지 지난 몫. 하루짜리 기간도 그날 가운데면 절반입니다. */
export function barProgress(start: string, end: string, today: string): number {
  const total = (daysBetween(start, end) ?? 0) + 1;
  const elapsed = (daysBetween(start, today) ?? 0) + 0.5;
  return Math.min(1, Math.max(0, elapsed / total));
}

/**
 * 월별 로드맵의 자리 계산. 날짜가 맞지 않는 막대·표시는 빼고,
 * 표시는 rowId가 가리키는 막대 줄에, 그 밖의 것은 맨 위 목표 줄(loose)에 날짜순으로 놓습니다.
 * 그릴 것이 없으면 null.
 */
export function roadmapLayout<
  B extends RoadmapBarInput,
  M extends RoadmapMarkerInput,
>(
  bars: readonly B[],
  markers: readonly M[],
  today: string,
): RoadmapLayout<B, M> | null {
  const valid = bars.filter(
    (bar) =>
      isDateKey(bar.startDate) &&
      isDateKey(bar.endDate) &&
      bar.startDate <= bar.endDate,
  );
  const points = markers
    .filter((marker) => isDateKey(marker.date))
    .sort((a, b) => a.date.localeCompare(b.date));
  if (!valid.length && !points.length) return null;
  const dates = [
    ...valid.flatMap((bar) => [bar.startDate, bar.endDate]),
    ...points.map((marker) => marker.date),
  ].sort();
  const span = timelineMonths(dates[0], dates[dates.length - 1]);
  const total = span.reduce((sum, m) => sum + m.days, 0);
  const step = compactMonthStep(span.length);
  let offset = 0;
  const months = span.map((month, i): RoadmapMonthCell => {
    const cell = {
      ...month,
      start: offset / total,
      width: month.days / total,
      showYear: i === 0 || month.month === 1,
      compact: (month.month - 1) % step === 0,
    };
    offset += month.days;
    return cell;
  });
  const middle = (date: string) =>
    (timelineOffset(date, span) + timelineOffset(date, span, "end")) / 2;
  const inRange =
    today >= `${span[0].key}-01` &&
    today.slice(0, 7) <= span[span.length - 1].key;
  const place = (marker: M): PlacedMarker<M> => {
    const days = daysBetween(today, marker.date) ?? 0;
    return {
      marker,
      at: middle(marker.date),
      days,
      overdue: !marker.done && days < 0,
    };
  };
  const ids = new Set(valid.map((bar) => bar.id));
  return {
    months,
    rows: valid.map((bar) => {
      const left = timelineOffset(bar.startDate, span);
      return {
        bar,
        left,
        width: timelineOffset(bar.endDate, span, "end") - left,
        progress: barProgress(bar.startDate, bar.endDate, today),
        markers: points.filter((m) => m.rowId === bar.id).map(place),
      };
    }),
    loose: points.filter((m) => !m.rowId || !ids.has(m.rowId)).map(place),
    today: inRange ? middle(today) : null,
  };
}
