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

type MarkerCluster = { members: number[]; start: number; want: number };

/**
 * 같은 줄의 표시를 겹치지 않는 묶음으로 나눕니다. 가까운 표시끼리 묶어 묶음의 가운데가 원래 날짜들의
 * 가운데에 오게 하고, 칸 밖으로 나가지 않게 양 끝(edge)을 맞춰요. 모든 값은 px이에요.
 */
function clusterMarkers(
  at: readonly number[],
  width: number,
  gap: number,
  edge: number,
): MarkerCluster[] {
  const order = at.map((_, i) => i).sort((a, b) => at[a] - at[b]);
  // 묶음의 첫 자리 = 평균(원래 자리 − k·gap)을 칸 안으로 맞춘 값. sum은 그 평균의 합.
  const groups: { sum: number; raw: number; members: number[] }[] = [];
  const start = ({ sum, members }: { sum: number; members: number[] }) =>
    Math.max(
      edge,
      Math.min(sum / members.length, width - edge - (members.length - 1) * gap),
    );
  order.forEach((i) => {
    const x = at[i] * width;
    groups.push({ sum: x, raw: x, members: [i] });
    while (groups.length > 1) {
      const b = groups[groups.length - 1];
      const a = groups[groups.length - 2];
      if (start(a) + a.members.length * gap <= start(b) + 0.01) break;
      groups.splice(-2, 2, {
        sum: a.sum + b.sum - b.members.length * a.members.length * gap,
        raw: a.raw + b.raw,
        members: [...a.members, ...b.members],
      });
    }
  });
  return groups.map((g) => ({
    members: g.members,
    start: start(g),
    want: g.raw / g.members.length,
  }));
}

/**
 * 같은 줄의 표시가 서로 덮지 않게 가로 자리를 벌립니다(검수 #269 D1).
 * `at`은 막대 칸 폭에 대한 비율(0~1), `width`는 그 칸의 px 폭, `gap`은 표시 하나가 차지하는 px(누를 자리),
 * `edge`는 양 끝에서 띄울 px(누를 자리가 칸 밖으로 넘쳐 가로 스크롤이 생기지 않게).
 * 순서는 날짜 순서 그대로이고, 돌려주는 값은 입력과 같은 순서의 비율이에요. 폭을 모르면(0) 그대로 둬요.
 */
export function spreadMarkers(
  at: readonly number[],
  width: number,
  gap: number,
  edge = 0,
): number[] {
  if (!(width > 0) || at.length === 0) return [...at];
  const out = new Array<number>(at.length);
  for (const c of clusterMarkers(at, width, gap, edge))
    c.members.forEach((i, k) => {
      out[i] = (c.start + k * gap) / width;
    });
  return out;
}

/** 칸에 놓을 자리 하나: 표시 하나, 또는 너무 몰려 하나로 묶은 여러 표시 */
export interface MarkerSlot {
  /** 입력 순서의 번호들(날짜 순) */
  members: number[];
  /** 막대 칸 폭에 대한 비율(0~1) */
  at: number;
}

/**
 * 표시를 벌리되 너무 멀리 밀리지 않게 합니다(검수 #269 D5). 가까운 표시가 `most`개 이하면 벌려 놓고,
 * 그보다 많이 몰리면 원래 날짜들의 가운데에 '목표 N개' 한 자리로 묶어요. 그래야 표시가 다른 달 칸이나
 * 단계 막대 밖으로 밀려 날짜를 틀리게 보이지 않고, 좁은 화면에서 넘치지 않아요.
 * `cells`(달 칸마다 시작 비율, 0~1 오름차순)를 주면 벌린 표시가 자기 날짜의 달 칸을 벗어날 때도 묶어요.
 * 휴대폰처럼 달 칸이 표시보다 좁으면 둘만 벌려도 옆 달 칸에 그려지기 때문이에요(검수 #269 2차 D5).
 */
export function placeMarkers(
  at: readonly number[],
  width: number,
  gap: number,
  edge = 0,
  most = 3,
  cells: readonly number[] = [],
): MarkerSlot[] {
  if (!(width > 0) || !(gap > 0))
    return at.map((value, i) => ({ members: [i], at: value }));
  const clamp = (x: number) => Math.max(edge, Math.min(x, width - edge));
  const cellOf = (fraction: number) => {
    let index = 0;
    cells.forEach((start, i) => {
      if (fraction >= start) index = i;
    });
    return index;
  };
  const strays = (c: MarkerCluster) =>
    cells.length > 1 &&
    c.members.some(
      (i, k) => cellOf((c.start + k * gap) / width) !== cellOf(at[i]),
    );
  return clusterMarkers(at, width, gap, edge).flatMap((c) =>
    c.members.length > most || (c.members.length > 1 && strays(c))
      ? [{ members: c.members, at: clamp(c.want) / width }]
      : c.members.map((i, k) => ({
          members: [i],
          at: (c.start + k * gap) / width,
        })),
  );
}
