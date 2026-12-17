import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { t } from "@/lib/i18n";
import { addDays } from "@/lib/datetime";
import { formatDate } from "@/lib/domain";
import { EmptyState } from "@/components/common";
import { Icon } from "@/components/icons";
import { Check, Press } from "@/components/ui/press";
import { clockLabel, kindLabel, useResearch, type DayItem } from "../model";
import { byDate, dayNumber, monthCells, sameDayIn, shiftMonth, WEEKDAYS, weekdayShort, weekStart } from "../dates";
import { useUiScale } from "../scale";
import { project, rubberband, SPRING, SPRING_FLICK, VelocityTracker } from "../motion";

/** 날짜 칸 높이. 접힐 때 남는 한 주의 높이이기도 합니다. */
const ROW_BASE = 58;

/**
 * 시안 A 달력. 날짜에는 점만 찍고, 고른 날의 일정은 아래에서 읽습니다.
 * 손잡이나 달력을 위로 밀면 고른 주 한 줄만 남고, 옆으로 밀면 달(접힌 뒤에는 주)이 넘어갑니다.
 */
export function CalmCalendar() {
  const { researchId = "" } = useParams();
  const model = useResearch(researchId);
  const { today, items, canEdit, base } = model;
  const [selected, setSelected] = useState(today);
  const [month, setMonth] = useState(today.slice(0, 7));
  const [folded, setFolded] = useState(false);
  const days = useMemo(() => byDate(items), [items]);
  const reduced = useReducedMotion();
  const ROW = ROW_BASE * useUiScale();

  const stage = useRef<HTMLDivElement>(null);
  /** 0 = 한 달, 1 = 한 주 */
  const fold = useMotionValue(0);
  const slide = useMotionValue(0);

  const cells = monthCells(month);
  const rows = cells.length / 7;
  const selectedRow = Math.max(0, Math.floor(cells.indexOf(selected) / 7));
  const height = useTransform(fold, (value) => (rows - (rows - 1) * value) * ROW);
  const lift = useTransform(fold, (value) => -selectedRow * ROW * value);
  // 접힌 정도만큼 다른 주를 흐리게 해, 남을 주가 어느 줄인지 끝까지 보입니다.
  const others = useTransform(fold, (value) => 1 - Math.max(0, Math.min(1, value)));

  function foldTo(next: boolean, velocity = 0) {
    setFolded(next);
    if (reduced) {
      fold.jump(next ? 1 : 0);
      return;
    }
    animate(fold, next ? 1 : 0, velocity ? { ...SPRING_FLICK, velocity } : SPRING);
  }

  function turn(step: number, velocity = 0) {
    const width = stage.current?.clientWidth ?? 0;
    const apply = () => {
      if (folded) {
        const next = addDays(selected, step * 7);
        setSelected(next);
        setMonth(next.slice(0, 7));
      } else {
        const next = shiftMonth(month, step);
        setMonth(next);
        setSelected(next === today.slice(0, 7) ? today : sameDayIn(next, selected));
      }
      slide.jump(0);
    };
    if (reduced || !width) {
      apply();
      return;
    }
    void animate(slide, -step * width, velocity ? { ...SPRING, velocity } : SPRING).then(apply);
  }

  function choose(date: string) {
    setSelected(date);
    if (date.slice(0, 7) !== month) setMonth(date.slice(0, 7));
  }

  // 끌기: 처음 움직인 방향으로 축을 정하고, 놓을 때는 속도로 갈 자리를 봅니다.
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    axis: "x" | "y" | null;
    from: number;
    tracker: VelocityTracker;
  } | null>(null);
  const dragged = useRef(false);
  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    dragged.current = false;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, axis: null, from: 0, tracker: new VelocityTracker() };
  }
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    if (!state || state.id !== event.pointerId) return;
    const dx = event.clientX - state.x;
    const dy = event.clientY - state.y;
    if (!state.axis) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
      state.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      dragged.current = true;
      if (state.axis === "y") {
        fold.stop();
        state.from = fold.get();
      } else {
        slide.stop();
        state.from = slide.get();
      }
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (state.axis === "x") {
      const value = state.from + dx;
      state.tracker.add(value);
      slide.set(value);
      return;
    }
    const travel = (rows - 1) * ROW;
    const raw = state.from - dy / travel;
    const value = raw < 0 ? rubberband(raw, 1) : raw > 1 ? 1 + rubberband(raw - 1, 1) : raw;
    state.tracker.add(value);
    fold.set(value);
  }
  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    if (!state || state.id !== event.pointerId) return;
    drag.current = null;
    if (!state.axis) return;
    const velocity = event.type === "pointercancel" ? 0 : state.tracker.get();
    if (state.axis === "y") {
      foldTo(fold.get() + project(velocity) > 0.5, velocity);
      return;
    }
    const width = stage.current?.clientWidth ?? 1;
    const landing = slide.get() + project(velocity);
    if (Math.abs(landing) > width / 2) turn(landing < 0 ? 1 : -1, velocity);
    else animate(slide, 0, { ...SPRING_FLICK, velocity });
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
    if (!step) return;
    event.preventDefault();
    choose(addDays(selected, step));
  }
  // 화살표로 옮긴 날짜로 초점도 따라갑니다(달력 안에 초점이 있을 때만).
  useEffect(() => {
    if (!stage.current?.contains(document.activeElement)) return;
    stage.current
      .querySelector<HTMLElement>(`[data-panel="0"] [data-date="${selected}"]`)
      ?.focus({ preventScroll: true });
  }, [selected]);

  if (!model.research) return <EmptyState title={t("연구를 찾을 수 없어요")} />;
  const chosen = days.get(selected) ?? [];
  const upcoming = items.filter((item) => item.date > (selected > today ? selected : today) && !item.done).slice(0, 6);
  const panels = [-1, 0, 1].map((offset) => {
    if (folded) {
      const start = addDays(weekStart(selected), offset * 7);
      return { offset, cells: offset === 0 ? cells : WEEKDAYS.map((day) => addDays(start, day)), month };
    }
    const at = shiftMonth(month, offset);
    return { offset, cells: offset === 0 ? cells : monthCells(at), month: at };
  });

  return (
    <div className="calm-cal">
      <header className="calm-cal-head">
        <h1>
          {formatDate(`${month}-01`, { month: "long" })}
          <span>{month.slice(0, 4)}</span>
        </h1>
        <div className="calm-cal-actions">
          <Link className="calm-text-button" to={`${base}/flow`}>
            {t("연구 단계")}
          </Link>
          {(selected !== today || month !== today.slice(0, 7)) && (
            <Press className="calm-text-button" onClick={() => choose(today)}>
              {t("오늘")}
            </Press>
          )}
          <Press className="calm-icon" depth={0.9} aria-label={folded ? t("이전 주") : t("이전 달")} onClick={() => turn(-1)}>
            <Icon name="chevron-left" size={20} />
          </Press>
          <Press className="calm-icon" depth={0.9} aria-label={folded ? t("다음 주") : t("다음 달")} onClick={() => turn(1)}>
            <Icon name="chevron-right" size={20} />
          </Press>
          {canEdit && (
            <Link className="calm-icon" aria-label={t("{date}에 미팅 만들기", { date: formatDate(selected) })} to={`${base}/meetings?new=1&date=${selected}`}>
              <Icon name="plus" size={20} />
            </Link>
          )}
        </div>
      </header>
      <div className="calm-weekdays" aria-hidden="true">
        {WEEKDAYS.map((day) => (
          <span key={day}>{weekdayShort(day)}</span>
        ))}
      </div>
      <motion.div
        ref={stage}
        className="calm-stage"
        style={{ height }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
      >
        <motion.div className="calm-strip" style={{ x: slide }}>
          {panels.map((panel) => (
            <motion.div
              key={panel.offset}
              className="calm-month"
              data-panel={panel.offset}
              role={panel.offset === 0 ? "grid" : undefined}
              aria-label={panel.offset === 0 ? t("날짜 고르기") : undefined}
              aria-hidden={panel.offset !== 0 || undefined}
              inert={panel.offset !== 0}
              style={{ y: panel.offset === 0 ? lift : 0 }}
            >
              {Array.from({ length: panel.cells.length / 7 }, (_, row) => (
                <motion.div
                  key={panel.cells[row * 7]}
                  className="calm-week"
                  role={panel.offset === 0 ? "row" : undefined}
                  style={{ height: ROW, opacity: panel.offset === 0 && row !== selectedRow ? others : 1 }}
                  inert={panel.offset === 0 && folded && row !== selectedRow}
                >
                  {panel.cells.slice(row * 7, row * 7 + 7).map((date) => (
                    <Day
                      key={date}
                      date={date}
                      items={days.get(date) ?? []}
                      selected={panel.offset === 0 && date === selected}
                      today={date === today}
                      outside={date.slice(0, 7) !== panel.month}
                      onSelect={() => {
                        if (!dragged.current) choose(date);
                      }}
                    />
                  ))}
                </motion.div>
              ))}
            </motion.div>
          ))}
        </motion.div>
      </motion.div>
      <div
        className="calm-handle"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <Press
          aria-expanded={!folded}
          aria-label={folded ? t("한 달 펼치기") : t("한 주만 보기")}
          onClick={() => {
            if (!dragged.current) foldTo(!folded);
          }}
        />
      </div>
      <section className="calm-agenda" aria-live="polite">
        <h2>{selected === today ? t("오늘") : formatDate(selected, { month: "long", day: "numeric", weekday: "long" })}</h2>
        {chosen.length ? (
          <Agenda items={chosen} model={model} />
        ) : (
          <p className="calm-empty">{t("일정이 없어요.")}</p>
        )}
        {upcoming.length > 0 && (
          <>
            <h2>{t("이후 일정")}</h2>
            <Agenda items={upcoming} model={model} dated />
          </>
        )}
      </section>
    </div>
  );
}

function Day({
  date,
  items,
  selected,
  today,
  outside,
  onSelect,
}: {
  date: string;
  items: DayItem[];
  selected: boolean;
  today: boolean;
  outside: boolean;
  onSelect(): void;
}) {
  // 점은 종류마다 하나. 몇 개인지보다 그날 무엇이 있는지를 알려 줍니다.
  const kinds = [...new Set(items.map((item) => item.kind))].slice(0, 3);
  return (
    <Press
      className="calm-day"
      role="gridcell"
      data-date={date}
      data-outside={outside || undefined}
      data-today={today || undefined}
      aria-selected={selected}
      aria-label={[formatDate(date), items.length ? t("일정 {count}개", { count: items.length }) : ""].filter(Boolean).join(", ")}
      tabIndex={selected ? 0 : -1}
      depth={0.92}
      onClick={onSelect}
    >
      <span className="calm-day-number">
        {selected && <motion.i layoutId="calm-day-lens" transition={SPRING} />}
        <b>{dayNumber(date)}</b>
      </span>
      <span className="calm-day-dots">
        {kinds.map((kind) => (
          <i key={kind} data-kind={kind} />
        ))}
      </span>
    </Press>
  );
}

function Agenda({ items, model, dated = false }: { items: DayItem[]; model: ReturnType<typeof useResearch>; dated?: boolean }) {
  return (
    <ul className="calm-list">
      {items.map((item) => (
        <li key={item.key} data-done={item.done || undefined}>
          {item.task ? (
            <Check
              checked={!!item.done}
              disabled={!model.canEdit || model.completion.busy.has(item.task.id)}
              label={t("{title} 완료", { title: item.title })}
              onChange={() => void model.completion.toggle(item.task!)}
            />
          ) : (
            <i className="calm-kind" data-kind={item.kind} aria-hidden="true" />
          )}
          <Link className="calm-row" to={item.href}>
            <span>{item.title}</span>
            <small>
              {dated
                ? formatDate(item.date, { month: "long", day: "numeric", weekday: "short" })
                : item.time
                  ? clockLabel(item.date, item.time)
                  : kindLabel(item.kind)}
            </small>
          </Link>
        </li>
      ))}
    </ul>
  );
}
