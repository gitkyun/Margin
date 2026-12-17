import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate, useParams } from "react-router-dom";
import { animate, motion, useMotionValue, type MotionValue } from "motion/react";
import { t } from "@/lib/i18n";
import { addDays, clockKey } from "@/lib/datetime";
import { formatDate } from "@/lib/domain";
import { EmptyState } from "@/components/common";
import { Icon } from "@/components/icons";
import { Press } from "@/components/ui/press";
import { queryDown } from "@/design/responsive";
import { useMediaQuery } from "@/lib/use-media-query";
import { clockLabel, kindLabel, useResearch, type DayItem, type DayKind } from "../model";
import { byDate, dayNumber, monthCells, shiftMonth, WEEKDAYS, weekdayShort, weekStart } from "../dates";
import { useUiScale } from "../scale";
import { SPRING_FLICK } from "../motion";

const HOUR_BASE = 44;
const SNAP = 30;
/** 미팅 길이는 저장하지 않으므로 달력에서는 한 시간으로 그립니다. */
const LENGTH = 60;
const VIEW_KEY = "margin-desk-calendar";
const KINDS: DayKind[] = ["meeting", "task", "phase", "milestone", "submission"];

type Drop = { date: string; minutes: number | null } | null;

const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const toTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/**
 * 시안 C 달력. 왼쪽에 작은 달과 거르기, 날짜 없는 할 일을 두고 오른쪽은 주 시간표(또는 달)입니다.
 * 일정은 잡아서 다른 날·다른 시각으로 옮기고, 날짜 없는 할 일도 그대로 끌어다 놓습니다. 옮긴 뒤에는 되돌릴 수 있습니다.
 */
export function DeskCalendar() {
  const { researchId = "" } = useParams();
  const model = useResearch(researchId);
  const { today, canEdit, base } = model;
  const navigate = useNavigate();
  const phone = useMediaQuery(queryDown("sm"));
  const [view, setView] = useState<"week" | "month">(() => {
    try {
      return localStorage.getItem(VIEW_KEY) === "month" ? "month" : "week";
    } catch {
      return "week";
    }
  });
  const [focus, setFocus] = useState(today);
  const [hidden, setHidden] = useState<ReadonlySet<DayKind>>(new Set());
  const items = useMemo(() => model.items.filter((item) => !hidden.has(item.kind)), [model.items, hidden]);
  const days = useMemo(() => byDate(items), [items]);
  const undated = model.tasks.filter((task) => !task.dueDate && task.status !== "done");
  const present = KINDS.filter((kind) => model.items.some((item) => item.kind === kind));

  const [dragging, setDragging] = useState<{ item: DayItem; width: number } | null>(null);
  const [drop, setDrop] = useState<Drop>(null);
  const ghost = { x: useMotionValue(0), y: useMotionValue(0) };
  const hour = HOUR_BASE * useUiScale();
  const span = phone ? 3 : 7;
  const from = phone ? focus : weekStart(focus);
  const columns = Array.from({ length: span }, (_, index) => addDays(from, index));

  function choose(next: "week" | "month") {
    setView(next);
    try {
      localStorage.setItem(VIEW_KEY, next);
    } catch {
      // 저장소를 쓸 수 없으면 이번 화면에서만 유지합니다.
    }
  }
  function turn(step: number) {
    if (view === "month") {
      const month = shiftMonth(focus.slice(0, 7), step);
      setFocus(month === today.slice(0, 7) ? today : `${month}-01`);
    } else setFocus(addDays(focus, step * span));
  }
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;
      const target = event.target;
      if (target instanceof HTMLElement && target !== document.body && !target.closest(".desk-cal")) return;
      if (target instanceof HTMLElement && target.matches("input, textarea, [contenteditable='true'], [role='separator']")) return;
      if (event.key === "ArrowLeft") turn(-1);
      else if (event.key === "ArrowRight") turn(1);
      else if (event.key === "t" || event.key === "T" || event.key === "ㅅ") setFocus(today);
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // 놓을 자리: 손가락 아래의 날짜 칸. 시간표 안이면 30분 단위로 맞춥니다.
  function targetAt(x: number, y: number, item: DayItem, grab: number): Drop {
    for (const element of document.elementsFromPoint(x, y)) {
      const cell = element.closest<HTMLElement>("[data-drop-date]");
      if (!cell) continue;
      const date = cell.dataset.dropDate!;
      if (item.kind !== "meeting" || !("timed" in cell.dataset)) return { date, minutes: null };
      const raw = ((y - grab - cell.getBoundingClientRect().top) / hour) * 60;
      return { date, minutes: Math.max(0, Math.min(24 * 60 - SNAP, Math.round(raw / SNAP) * SNAP)) };
    }
    return null;
  }

  const press = useRef<{ id: number; x: number; y: number; left: number; top: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  function grabProps(item: DayItem) {
    const movable = canEdit && (item.kind === "task" || (item.kind === "meeting" && item.meeting?.status === "preparing"));
    if (!movable) return { draggable: false };
    return {
      draggable: false,
      "data-movable": "",
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        // 휴대폰에서는 시간표를 굴리는 손가락과 겹치므로 끌어 옮기기를 켜지 않습니다.
        if (event.button !== 0 || event.pointerType === "touch") return;
        const rect = event.currentTarget.getBoundingClientRect();
        press.current = { id: event.pointerId, x: event.clientX, y: event.clientY, left: rect.left, top: rect.top, moved: false };
        suppressClick.current = false;
        event.currentTarget.setPointerCapture(event.pointerId);
      },
      onPointerMove: (event: PointerEvent<HTMLElement>) => {
        const state = press.current;
        if (!state || state.id !== event.pointerId) return;
        const dx = event.clientX - state.x;
        const dy = event.clientY - state.y;
        if (!state.moved) {
          if (Math.hypot(dx, dy) < 4) return;
          state.moved = true;
          suppressClick.current = true;
          ghost.x.jump(state.left);
          ghost.y.jump(state.top);
          setDragging({ item, width: event.currentTarget.offsetWidth });
        }
        ghost.x.set(state.left + dx);
        ghost.y.set(state.top + dy);
        setDrop(targetAt(event.clientX, event.clientY, item, state.y - state.top));
      },
      onPointerUp: (event: PointerEvent<HTMLElement>) => {
        const state = press.current;
        if (!state || state.id !== event.pointerId) return;
        press.current = null;
        if (!state.moved) return;
        const target = targetAt(event.clientX, event.clientY, item, state.y - state.top);
        setDrop(null);
        if (target) {
          setDragging(null);
          void model.moveItem(item, target.date, target.minutes === null ? undefined : toTime(target.minutes));
          return;
        }
        // 놓을 곳이 아니면 잡았던 자리로 돌아갑니다.
        void Promise.all([animate(ghost.x, state.left, SPRING_FLICK), animate(ghost.y, state.top, SPRING_FLICK)]).then(() =>
          setDragging(null),
        );
      },
      onPointerCancel: () => {
        press.current = null;
        setDrop(null);
        setDragging(null);
      },
      onClickCapture: (event: React.MouseEvent) => {
        if (!suppressClick.current) return;
        event.preventDefault();
        event.stopPropagation();
        suppressClick.current = false;
      },
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        if (!event.altKey) return;
        const day = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
        const slot = event.key === "ArrowDown" ? SNAP : event.key === "ArrowUp" ? -SNAP : 0;
        if (!day && !(slot && item.time)) return;
        event.preventDefault();
        event.stopPropagation();
        const time = item.time && slot ? toTime(Math.max(0, Math.min(24 * 60 - SNAP, toMinutes(item.time) + slot))) : undefined;
        void model.moveItem(item, addDays(item.date, day), time);
      },
    };
  }

  if (!model.research) return <EmptyState title={t("연구를 찾을 수 없어요")} />;
  const month = focus.slice(0, 7);
  const chip = (item: DayItem) => (
    <Link
      key={item.key}
      to={item.href}
      className="desk-chip"
      data-kind={item.kind}
      data-done={item.done || undefined}
      data-lifted={dragging?.item.key === item.key || undefined}
      title={[clockLabel(item.date, item.time), item.title].filter(Boolean).join(" ")}
      {...grabProps(item)}
    >
      {item.time && view === "month" && <small>{clockLabel(item.date, item.time)}</small>}
      <span>{item.title}</span>
    </Link>
  );
  return (
    <div className="desk-cal" data-view={view}>
      <aside className="desk-cal-side" aria-label={t("달력 도구")}>
        <MiniMonth
          month={month}
          today={today}
          range={view === "week" ? [columns[0], columns.at(-1)!] : null}
          has={(date) => days.has(date)}
          onMonth={(step) => {
            const next = shiftMonth(month, step);
            setFocus(next === today.slice(0, 7) ? today : `${next}-01`);
          }}
          onPick={setFocus}
        />
        <section>
          <h2>{t("보이는 항목")}</h2>
          <ul className="desk-filters">
            {present.map((kind) => {
              const on = !hidden.has(kind);
              return (
                <li key={kind}>
                  <Press
                    role="checkbox"
                    aria-checked={on}
                    data-kind={kind}
                    depth={1}
                    onClick={() =>
                      setHidden((previous) => {
                        const next = new Set(previous);
                        if (on) next.add(kind);
                        else next.delete(kind);
                        return next;
                      })
                    }
                  >
                    <i>{on && <Icon name="check" size={10} />}</i>
                    {kindLabel(kind)}
                  </Press>
                </li>
              );
            })}
          </ul>
        </section>
        {undated.length > 0 && (
          <section>
            <h2>
              {t("날짜 없는 할 일")}
              <small>{undated.length}</small>
            </h2>
            <div className="desk-undated">
              {undated.slice(0, 12).map((task) =>
                chip({
                  key: `task:${task.id}`,
                  kind: "task",
                  title: task.title,
                  date: today,
                  href: `?tab=calendar&detail=${encodeURIComponent(`task:${task.id}`)}`,
                  task,
                }),
              )}
            </div>
          </section>
        )}
        <Link className="desk-cal-flow" to={`${base}/flow`}>
          {t("연구 단계와 주요 목표")}
          <Icon name="chevron-right" size={12} />
        </Link>
      </aside>
      <section className="desk-cal-main" aria-label={t("달력")}>
        <header className="desk-cal-head">
          <h1>{formatDate(focus, { year: "numeric", month: "long" })}</h1>
          <div className="desk-seg" role="radiogroup" aria-label={t("달력 보기")}>
            {(["week", "month"] as const).map((value) => (
              <Press key={value} role="radio" aria-checked={view === value} depth={1} onClick={() => choose(value)}>
                {value === "week" ? t("주") : t("월")}
              </Press>
            ))}
          </div>
          <div className="desk-cal-nav">
            <Press aria-label={view === "month" ? t("이전 달") : t("이전 주")} onClick={() => turn(-1)}>
              <Icon name="chevron-left" size={15} />
            </Press>
            <Press onClick={() => setFocus(today)}>{t("오늘")}</Press>
            <Press aria-label={view === "month" ? t("다음 달") : t("다음 주")} onClick={() => turn(1)}>
              <Icon name="chevron-right" size={15} />
            </Press>
          </div>
        </header>
        {view === "month" ? (
          <div className="desk-month">
            <div className="desk-month-head" aria-hidden="true">
              {WEEKDAYS.map((day) => (
                <span key={day}>{weekdayShort(day)}</span>
              ))}
            </div>
            <div className="desk-month-grid" style={{ "--desk-weeks": monthCells(month).length / 7 } as React.CSSProperties}>
              {monthCells(month).map((date) => {
                const list = days.get(date) ?? [];
                return (
                  <div
                    key={date}
                    className="desk-month-cell"
                    data-drop-date={date}
                    data-over={drop?.date === date || undefined}
                    data-outside={date.slice(0, 7) !== month || undefined}
                  >
                    <Press
                      className="desk-month-day"
                      data-today={date === today || undefined}
                      depth={1}
                      aria-label={t("{date} 주 보기", { date: formatDate(date) })}
                      onClick={() => {
                        setFocus(date);
                        choose("week");
                      }}
                    >
                      {dayNumber(date)}
                    </Press>
                    {list.slice(0, 4).map(chip)}
                    {list.length > 4 && <small className="desk-more">{t("{count}개 더", { count: list.length - 4 })}</small>}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <Week
            columns={columns}
            today={today}
            hour={hour}
            days={days}
            drop={drop}
            dragging={!!dragging}
            chip={chip}
            onCreate={
              canEdit ? (date, minutes) => navigate(`${base}/meetings?new=1&date=${date}&time=${toTime(minutes)}`) : undefined
            }
          />
        )}
      </section>
      {dragging && <Ghost item={dragging.item} width={dragging.width} x={ghost.x} y={ghost.y} drop={drop} />}
    </div>
  );
}

function Week({
  columns,
  today,
  hour,
  days,
  drop,
  dragging,
  chip,
  onCreate,
}: {
  columns: string[];
  today: string;
  hour: number;
  days: Map<string, DayItem[]>;
  drop: Drop;
  dragging: boolean;
  chip(item: DayItem): ReactNode;
  onCreate?(date: string, minutes: number): void;
}) {
  const scroll = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(() => clockKey());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(clockKey()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  // 처음에는 오전 8시가 맨 위에 옵니다.
  useLayoutEffect(() => {
    if (scroll.current) scroll.current.scrollTop = hour * 7.75;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const grid = { "--desk-cols": columns.length } as React.CSSProperties;
  return (
    <div className="desk-week" style={grid}>
      <div className="desk-week-head">
        <span />
        {columns.map((date) => (
          <div key={date} data-today={date === today || undefined}>
            <small>{formatDate(date, { weekday: "short" })}</small>
            <b>{dayNumber(date)}</b>
          </div>
        ))}
      </div>
      <div className="desk-allday">
        <span>{t("종일")}</span>
        {columns.map((date) => (
          <div key={date} data-drop-date={date} data-over={(drop?.date === date && drop.minutes === null) || undefined}>
            {(days.get(date) ?? []).filter((item) => !item.time).map(chip)}
          </div>
        ))}
      </div>
      <div className="desk-grid-scroll" ref={scroll} tabIndex={-1}>
        <div className="desk-grid" style={{ height: hour * 24 }}>
          <div className="desk-hours" aria-hidden="true">
            {Array.from({ length: 23 }, (_, index) => (
              <small key={index} style={{ top: (index + 1) * hour }}>
                {clockLabel(today, toTime((index + 1) * 60))}
              </small>
            ))}
          </div>
          {columns.map((date) => {
            const list = (days.get(date) ?? []).filter((item) => item.time);
            return (
              <div
                key={date}
                className="desk-column"
                data-drop-date={date}
                data-timed=""
                data-today={date === today || undefined}
                style={{ "--desk-hour": `${hour}px` } as React.CSSProperties}
                onDoubleClick={(event) => {
                  if (!onCreate || event.target !== event.currentTarget) return;
                  const raw = ((event.clientY - event.currentTarget.getBoundingClientRect().top) / hour) * 60;
                  onCreate(date, Math.floor(raw / SNAP) * SNAP);
                }}
              >
                {list.map((item, index) => {
                  const start = toMinutes(item.time!);
                  const together = list.filter((other) => Math.abs(toMinutes(other.time!) - start) < LENGTH);
                  const lane = together.findIndex((other) => other.key === item.key);
                  return (
                    <div
                      key={item.key}
                      className="desk-block"
                      style={{
                        top: (start / 60) * hour,
                        height: (LENGTH / 60) * hour,
                        left: `${(lane / together.length) * 100}%`,
                        width: `${100 / together.length}%`,
                        zIndex: index,
                      }}
                    >
                      {chip(item)}
                    </div>
                  );
                })}
                {dragging && drop?.date === date && drop.minutes !== null && (
                  <div className="desk-drop" style={{ top: (drop.minutes / 60) * hour, height: (LENGTH / 60) * hour }}>
                    {clockLabel(date, toTime(drop.minutes))}
                  </div>
                )}
                {date === today && <i className="desk-now" style={{ top: (toMinutes(now) / 60) * hour }} />}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** 손에 든 일정. 잡은 자리를 그대로 유지한 채 따라옵니다. */
function Ghost({ item, width, x, y, drop }: { item: DayItem; width: number; x: MotionValue<number>; y: MotionValue<number>; drop: Drop }) {
  return createPortal(
    <motion.div className="desk-chip desk-ghost" data-kind={item.kind} data-ready={drop ? "" : undefined} style={{ x, y, width }} aria-hidden="true">
      <span>{item.title}</span>
    </motion.div>,
    document.body,
  );
}

function MiniMonth({
  month,
  today,
  range,
  has,
  onMonth,
  onPick,
}: {
  month: string;
  today: string;
  range: [string, string] | null;
  has(date: string): boolean;
  onMonth(step: number): void;
  onPick(date: string): void;
}) {
  return (
    <section className="desk-mini">
      <header>
        <strong>{formatDate(`${month}-01`, { year: "numeric", month: "long" })}</strong>
        <Press aria-label={t("이전 달")} onClick={() => onMonth(-1)}>
          <Icon name="chevron-left" size={13} />
        </Press>
        <Press aria-label={t("다음 달")} onClick={() => onMonth(1)}>
          <Icon name="chevron-right" size={13} />
        </Press>
      </header>
      <div className="desk-mini-grid">
        {WEEKDAYS.map((day) => (
          <small key={day} aria-hidden="true">
            {weekdayShort(day)}
          </small>
        ))}
        {monthCells(month).map((date) => (
          <Press
            key={date}
            depth={0.9}
            data-outside={date.slice(0, 7) !== month || undefined}
            data-today={date === today || undefined}
            data-range={(range && date >= range[0] && date <= range[1]) || undefined}
            aria-label={formatDate(date)}
            onClick={() => onPick(date)}
          >
            {dayNumber(date)}
            {has(date) && <i />}
          </Press>
        ))}
      </div>
    </section>
  );
}
