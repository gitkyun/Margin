import { dateLocale, t } from "@/lib/i18n";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Press } from "@/components/ui/press";
import { Hint } from "@/components/ui/hint";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Icon } from "@/components/icons";
import { formatDate } from "@/lib/domain";
import { todayKey } from "@/lib/roadmap-plan";
import {
  placeMarkers,
  roadmapLayout,
  type PlacedMarker,
  type RoadmapBarInput,
  type RoadmapMarkerInput,
  type RoadmapTone,
} from "@/lib/roadmap-timeline";
import "./planning.css";

export type TimelineBar = RoadmapBarInput;
export type TimelineMarker = RoadmapMarkerInput;

interface RoadmapTimelineProps {
  /** 표의 접근성 이름 */
  label: string;
  bars: TimelineBar[];
  markers?: TimelineMarker[];
  /** 단계 줄에 놓지 못한 표시를 모으는 맨 위 줄 이름. 기본 ‘주요 목표’ */
  looseLabel?: string;
  /** YYYY-MM-DD. 기본은 오늘(한국 시간) */
  today?: string;
  onOpenBar?(id: string): void;
  onOpenMarker?(id: string): void;
}

const percent = (value: number) => `${(value * 100).toFixed(3)}%`;

/**
 * 막대 칸의 폭과 표시 하나의 누를 자리(px)를 재요. 표시를 벌리는 데 써요(검수 #269 D1).
 * 칸 폭이 바뀌거나, 줄·표시 수가 바뀌면(`watch`) 다시 재요. 표시가 없다가 생겨도 그때 누를 자리를 재요.
 */
function useTrackMetrics(watch: unknown) {
  const body = useRef<HTMLDivElement>(null);
  const [metrics, setMetrics] = useState({ width: 0, gap: 0, edge: 0 });
  useEffect(() => {
    const track = body.current?.querySelector<HTMLElement>(".roadmap-track");
    if (!track || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      // 표시는 정사각형이라 높이로 재요(여러 개를 묶은 자리는 옆으로 더 넓어요).
      const marker = body.current?.querySelector<HTMLElement>(".roadmap-marker");
      const gap = marker ? marker.offsetHeight + 2 : 0;
      const inset = parseFloat(getComputedStyle(track).marginLeft) || 0;
      const next = {
        width: track.clientWidth,
        gap,
        edge: Math.max(0, gap / 2 - inset),
      };
      setMetrics((prev) =>
        prev.width === next.width && prev.gap === next.gap && prev.edge === next.edge
          ? prev
          : next,
      );
    };
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    measure();
    return () => observer.disconnect();
  }, [watch]);
  return { body, ...metrics };
}

/** 같은 줄 표시를 겹치지 않게 놓은 자리들: 하나씩, 또는 너무 몰리면 여러 개를 한 자리로 */
function slotsOf<M>(
  list: PlacedMarker<M>[],
  { width, gap, edge }: { width: number; gap: number; edge: number },
  cells: readonly number[],
): { key: string; at: number; members: PlacedMarker<M>[] }[] {
  // 벌린 표시가 자기 날짜의 달 칸을 벗어나면 묶어요(좁은 화면에서 옆 달로 보이지 않게).
  return placeMarkers(
    list.map((placed) => placed.at),
    width,
    gap,
    edge,
    3,
    cells,
  ).map((slot) => {
    const members = slot.members.map((i) => list[i]);
    return {
      key: members.map((placed) => (placed.marker as { id: string }).id).join("+"),
      at: slot.at,
      members,
    };
  });
}

function MarkerSlots({
  list,
  track,
  cells,
  onOpen,
}: {
  list: PlacedMarker<TimelineMarker>[];
  track: { width: number; gap: number; edge: number };
  cells: readonly number[];
  onOpen?(id: string): void;
}) {
  return slotsOf(list, track, cells).map((slot) =>
    slot.members.length === 1 ? (
      <Marker
        key={slot.key}
        placed={{ ...slot.members[0], at: slot.at }}
        onOpen={onOpen}
      />
    ) : (
      <MarkerGroup
        key={slot.key}
        at={slot.at}
        members={slot.members}
        onOpen={onOpen}
      />
    ),
  );
}
const shortDate = (date: string) =>
  formatDate(date, { month: "long", day: "numeric" });

function toneLabel(tone: RoadmapTone): string {
  if (tone === "done") return t("완료");
  if (tone === "active") return t("진행 중");
  if (tone === "planned") return t("예정");
  return "";
}

/** 표시의 상태 글: 완료 · 오늘 · n일 남음 · n일 지남 */
function markerStatus({ marker, days }: PlacedMarker<TimelineMarker>): string {
  if (marker.done) return t("완료");
  if (days === 0) return t("오늘");
  return days > 0
    ? t("{count}일 남음", { count: days })
    : t("{count}일 지남", { count: -days });
}

/**
 * 너무 몰린 주요 목표 여러 개를 한 자리로: 마름모 옆에 개수를 적고, 누르면 목록에서 골라 열어요(검수 #269 D5).
 * 하나라도 기한이 지났으면 빨간 테두리로 보여 늦은 목표가 묻히지 않아요.
 */
function MarkerGroup({
  at,
  members,
  onOpen,
}: {
  at: number;
  members: PlacedMarker<TimelineMarker>[];
  onOpen?(id: string): void;
}) {
  const state = members.some((placed) => placed.overdue)
    ? "overdue"
    : members.every((placed) => placed.marker.done)
      ? "done"
      : "planned";
  const title = t("주요 목표 {count}개", { count: members.length });
  const line = (placed: PlacedMarker<TimelineMarker>) =>
    [placed.marker.label, formatDate(placed.marker.date), markerStatus(placed)].join(" · ");
  const name = [title, ...members.map(line)].join(", ");
  const face = (
    <>
      <span className="roadmap-diamond" data-state={state} />
      <span className="roadmap-marker-count" aria-hidden="true">
        {members.length}
      </span>
    </>
  );
  return (
    <span className="roadmap-marker-slot" style={{ left: percent(at) }}>
      {onOpen ? (
        <DropdownMenu>
          <DropdownMenuTrigger>
            <Press
              className="roadmap-marker is-group"
              depth={0.9}
              aria-label={name}
              title={title}
            >
              {face}
            </Press>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" label={title}>
            {members.map((placed) => (
              <DropdownMenuItem
                key={placed.marker.id}
                onSelect={() => onOpen(placed.marker.id)}
              >
                {line(placed)}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <span className="roadmap-marker is-group" role="img" aria-label={name}>
          {face}
        </span>
      )}
    </span>
  );
}

function Marker({
  placed,
  onOpen,
}: {
  placed: PlacedMarker<TimelineMarker>;
  onOpen?(id: string): void;
}) {
  const { marker, at, overdue } = placed;
  const detail = [formatDate(marker.date), markerStatus(placed)].join(" · ");
  const state = marker.done ? "done" : overdue ? "overdue" : "planned";
  const name = `${marker.label} · ${detail}`;
  return (
    <span className="roadmap-marker-slot" style={{ left: percent(at) }}>
      <Hint label={marker.label} detail={detail} position="top-center">
        {onOpen ? (
          <Press
            className="roadmap-marker"
            depth={0.9}
            aria-label={name}
            onClick={() => onOpen(marker.id)}
          >
            <span className="roadmap-diamond" data-state={state} />
          </Press>
        ) : (
          <span className="roadmap-marker" role="img" aria-label={name}>
            <span className="roadmap-diamond" data-state={state} />
          </span>
        )}
      </Hint>
    </span>
  );
}

/**
 * 연구 단계를 월 눈금 위 막대로 보여 줍니다(왼쪽 이름 칸 + 오른쪽 눈금).
 * 막대는 채움으로 상태를 보여요: 완료=채움과 체크, 진행 중=오늘까지 채움, 예정=빈 테두리.
 * 주요 목표는 그 단계 줄 위의 작은 마름모이고, 단계가 없는 목표는 맨 위 한 줄에 모아요.
 * 넓은 화면에서 넘치면 눈금만 가로로 넘기고 이름 칸은 왼쪽에 붙어 있어요.
 * 767px 이하에서는 이름을 막대 위에 두고 눈금을 화면 폭에 맞춰요.
 */
export function RoadmapTimeline({
  label,
  bars,
  markers = [],
  looseLabel,
  today = todayKey(),
  onOpenBar,
  onOpenMarker,
}: RoadmapTimelineProps) {
  const layout = roadmapLayout(bars, markers, today);
  const track = useTrackMetrics(
    layout ? `${layout.rows.length}:${layout.loose.length}:${markers.length}` : "",
  );
  if (!layout) return null;
  const { months, rows, loose } = layout;
  const cells = months.map((m) => m.start);
  const format = (
    options: Intl.DateTimeFormatOptions,
    year: number,
    month: number,
  ) =>
    new Intl.DateTimeFormat(dateLocale(), {
      ...options,
      timeZone: "UTC",
    }).format(new Date(Date.UTC(year, month - 1, 1)));
  const todayStyle =
    layout.today === null ? undefined : { left: percent(layout.today) };
  const looseMeta =
    loose.length === 1
      ? shortDate(loose[0].marker.date)
      : t("{count}개", { count: loose.length });
  return (
    <div
      className="roadmap-chart"
      role="group"
      aria-label={label}
      // 키보드로도 가로로 넘겨 볼 수 있게 합니다.
      tabIndex={0}
    >
      <div
        className="roadmap-canvas"
        style={{ "--roadmap-months": months.length } as CSSProperties}
      >
        <div className="roadmap-head" aria-hidden="true">
          <span className="roadmap-corner" />
          <div className="roadmap-months">
            {months.map((m) => (
              <span
                key={m.key}
                className="roadmap-month"
                data-compact={m.compact}
                data-january={m.month === 1}
                style={{ flexGrow: m.days }}
              >
                {m.showYear && (
                  <span className="roadmap-month-year">
                    {format({ year: "numeric" }, m.year, m.month)}
                  </span>
                )}
                <span className="roadmap-month-name">
                  {format({ month: "short" }, m.year, m.month)}
                </span>
              </span>
            ))}
            {todayStyle && (
              <span className="roadmap-today-pill" style={todayStyle}>
                {t("오늘")}
              </span>
            )}
          </div>
        </div>
        {todayStyle && (
          <p className="sr-only">
            {t("오늘 · {date}", { date: formatDate(today) })}
          </p>
        )}
        <div className="roadmap-body" ref={track.body}>
          <div className="roadmap-layer roadmap-grid" aria-hidden="true">
            {months.map((m) => (
              <span
                key={m.key}
                data-compact={m.compact}
                style={{ left: percent(m.start) }}
              />
            ))}
          </div>
          <ol className="roadmap-rows">
            {loose.length > 0 && (
              <li className="roadmap-row is-loose">
                <div className="roadmap-label">
                  <strong>{looseLabel ?? t("주요 목표")}</strong>
                  <span className="roadmap-label-meta">{looseMeta}</span>
                </div>
                <div className="roadmap-track">
                  <MarkerSlots list={loose} track={track} cells={cells} onOpen={onOpenMarker} />
                </div>
              </li>
            )}
            {rows.map(({ bar, left, width, progress, markers: points }) => {
              const tone = bar.tone ?? "planned";
              const status = toneLabel(tone);
              const range = t("{start} ~ {end}", {
                start: shortDate(bar.startDate),
                end: shortDate(bar.endDate),
              });
              const text = (
                <>
                  <strong>{bar.title}</strong>
                  <span className="roadmap-label-meta">
                    {status ? `${status} · ${range}` : range}
                  </span>
                </>
              );
              return (
                <li
                  key={bar.id}
                  className={`roadmap-row${onOpenBar ? " is-clickable" : ""}`}
                  data-tone={tone}
                >
                  {onOpenBar ? (
                    <Press
                      className="roadmap-label"
                      depth={1}
                      onClick={() => onOpenBar(bar.id)}
                    >
                      {text}
                    </Press>
                  ) : (
                    <div className="roadmap-label">{text}</div>
                  )}
                  <div className="roadmap-track">
                    {/* 이름 칸이 같은 일을 하는 버튼이라, 막대는 마우스로 누르는 넓은 자리만 더해요. */}
                    <span
                      className="roadmap-bar"
                      data-tone={tone}
                      aria-hidden="true"
                      onClick={onOpenBar ? () => onOpenBar(bar.id) : undefined}
                      style={
                        {
                          left: percent(left),
                          width: percent(width),
                          "--roadmap-progress": percent(progress),
                        } as CSSProperties
                      }
                    >
                      {tone === "done" && <Icon name="check" size={16} />}
                    </span>
                    <MarkerSlots list={points} track={track} cells={cells} onOpen={onOpenMarker} />
                  </div>
                </li>
              );
            })}
          </ol>
          {todayStyle && (
            <div className="roadmap-layer roadmap-now" aria-hidden="true">
              <i style={todayStyle} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
