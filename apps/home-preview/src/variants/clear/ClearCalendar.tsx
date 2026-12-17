import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { t } from "@/lib/i18n";
import { addDays, relativeDay } from "@/lib/datetime";
import { formatDate } from "@/lib/domain";
import { EmptyState } from "@/components/common";
import { Icon } from "@/components/icons";
import { Check, Press } from "@/components/ui/press";
import { clockLabel, kindLabel, useResearch, type DayItem } from "../model";
import { byDate, dayNumber, monthCells, shiftMonth, WEEKDAYS, weekdayShort, weekStart } from "../dates";
import { SPRING } from "../motion";

const WEEKS_BACK = 26;
const WEEKS_AHEAD = 52;

/**
 * 시안 B 달력. 위에는 한 주 띠, 아래에는 날짜별 일정이 한 줄기로 이어집니다.
 * 목록을 내리면 띠의 날짜가 따라오고, 날짜를 누르면 목록이 그날로 갑니다. 달은 시트에서 고릅니다.
 */
export function ClearCalendar() {
  const { researchId = "" } = useParams();
  const model = useResearch(researchId);
  const { today, items, canEdit, base } = model;
  const [day, setDay] = useState(today);
  const [picking, setPicking] = useState(false);
  const days = useMemo(() => byDate(items), [items]);
  const groups = useMemo(() => {
    const dates = new Set(days.keys());
    dates.add(today);
    return [...dates].sort();
  }, [days, today]);
  const feed = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  /** 날짜를 눌러 목록이 가는 동안에는 목록이 띠를 다시 바꾸지 않게 합니다. */
  const going = useRef(0);

  const weeks = useMemo(() => {
    const start = addDays(weekStart(today), -WEEKS_BACK * 7);
    return Array.from({ length: WEEKS_BACK + WEEKS_AHEAD }, (_, index) => addDays(start, index * 7));
  }, [today]);

  function scroller(): HTMLElement {
    const main = document.getElementById("main-content");
    return main && getComputedStyle(main).overflowY !== "visible" ? main : document.documentElement;
  }
  /** 주 띠가 위에 붙었을 때의 아래 끝. 아직 붙기 전에도 붙은 뒤의 자리를 돌려줍니다. */
  function headHeight(): number {
    const head = feed.current?.previousElementSibling;
    if (!(head instanceof HTMLElement)) return 0;
    const view = scroller();
    const top = view === document.documentElement ? 0 : view.getBoundingClientRect().top;
    return top + (parseFloat(getComputedStyle(head).top) || 0) + head.offsetHeight;
  }
  function go(date: string, smooth = true) {
    setDay(date);
    const target = groups.find((item) => item >= date) ?? groups.at(-1);
    const element = target && feed.current?.querySelector<HTMLElement>(`[data-date="${target}"]`);
    if (!element) return;
    const still = !smooth || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    going.current = Date.now() + (still ? 80 : 700);
    scroller().scrollBy({
      // 앞날의 칸 끝이 띠 바로 아래에 걸치지 않게 칸 사이 간격만큼 띄웁니다.
      top: element.getBoundingClientRect().top - headHeight() - (parseFloat(getComputedStyle(feed.current!).rowGap) || 0),
      behavior: still ? "auto" : "smooth",
    });
  }

  // 처음 열면 오늘(없으면 가장 가까운 다음 일정)이 맨 위에 옵니다.
  useLayoutEffect(() => {
    go(today, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const onScroll = () => {
      if (Date.now() < going.current) return;
      const line = headHeight() + 24;
      const sections = [...(feed.current?.querySelectorAll<HTMLElement>("[data-date]") ?? [])];
      const current = sections.filter((section) => section.getBoundingClientRect().top <= line).at(-1) ?? sections[0];
      if (current?.dataset.date) setDay(current.dataset.date);
    };
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => document.removeEventListener("scroll", onScroll, { capture: true });
  }, []);
  // 띠를 고른 날의 주로 옮깁니다.
  const placed = useRef(false);
  useLayoutEffect(() => {
    const view = strip.current;
    const index = weeks.indexOf(weekStart(day));
    if (!view || index < 0) return;
    const still = !placed.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    placed.current = true;
    view.scrollTo({ left: index * view.clientWidth, behavior: still ? "auto" : "smooth" });
  }, [day, weeks]);

  if (!model.research) return <EmptyState title={t("연구를 찾을 수 없어요")} />;
  return (
    <div className="clear-cal">
      <div className="clear-cal-top">
        <div className="clear-cal-head">
          <h1>
            <Press aria-haspopup="dialog" aria-expanded={picking} onClick={() => setPicking(true)}>
              {formatDate(day, { year: day.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric", month: "long" })}
              <Icon name="chevron-down" size={22} />
            </Press>
          </h1>
          {day !== today && (
            <Press className="clear-chip" onClick={() => go(today)}>
              {t("오늘")}
            </Press>
          )}
          <Link className="clear-chip" to={`${base}/flow`}>
            {t("연구 단계")}
          </Link>
          {canEdit && (
            <Link className="clear-cal-new" to={`${base}/meetings?new=1&date=${day}`}>
              {t("미팅 잡기")}
            </Link>
          )}
        </div>
        <div className="clear-strip" ref={strip} role="group" aria-label={t("날짜 고르기")}>
          {weeks.map((start) => {
            const near = Math.abs(Date.parse(start) - Date.parse(weekStart(day))) <= 15 * 86_400_000;
            return (
              <div className="clear-strip-week" key={start}>
                {near &&
                  WEEKDAYS.map((offset) => {
                    const date = addDays(start, offset);
                    const list = days.get(date) ?? [];
                    return (
                      <Press
                        key={date}
                        depth={0.92}
                        aria-current={date === day ? "date" : undefined}
                        data-today={date === today || undefined}
                        aria-label={[formatDate(date), list.length ? t("일정 {count}개", { count: list.length }) : ""]
                          .filter(Boolean)
                          .join(", ")}
                        onClick={() => go(date)}
                      >
                        <small>{weekdayShort(offset)}</small>
                        <b>
                          {date === day && <motion.i layoutId="clear-day" transition={SPRING} />}
                          <span>{dayNumber(date)}</span>
                        </b>
                        <u data-on={list.length > 0 || undefined} />
                      </Press>
                    );
                  })}
              </div>
            );
          })}
        </div>
      </div>
      <div className="clear-feed" ref={feed}>
        {groups.map((date) => {
          const list = days.get(date) ?? [];
          const near = relativeDay(date);
          const close = Math.abs(Date.parse(date) - Date.parse(today)) <= 7 * 86_400_000;
          return (
            <section key={date} data-date={date} data-past={date < today || undefined}>
              <h2>
                {close && near ? near : formatDate(date, { month: "long", day: "numeric" })}
                <span>
                  {close && near
                    ? formatDate(date, { month: "long", day: "numeric", weekday: "short" })
                    : formatDate(date, { weekday: "long" })}
                </span>
              </h2>
              {list.length ? (
                <ul className="clear-rows">
                  {list.map((item) => (
                    <FeedRow key={item.key} item={item} model={model} />
                  ))}
                </ul>
              ) : (
                <p className="clear-empty">{t("일정이 없어요.")}</p>
              )}
            </section>
          );
        })}
      </div>
      <AnimatePresence>
        {picking && (
          <MonthSheet
            today={today}
            day={day}
            days={days}
            onClose={() => setPicking(false)}
            onPick={(date) => {
              setPicking(false);
              go(date);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function FeedRow({ item, model }: { item: DayItem; model: ReturnType<typeof useResearch> }) {
  const time = clockLabel(item.date, item.time);
  return (
    <li data-done={item.done || undefined} data-kind={item.kind}>
      <Link to={item.href}>
        <strong>{item.title}</strong>
        <small>{[time, kindLabel(item.kind)].filter(Boolean).join(" · ")}</small>
      </Link>
      {item.task ? (
        <Check
          checked={!!item.done}
          disabled={!model.canEdit || model.completion.busy.has(item.task.id)}
          label={t("{title} 완료", { title: item.title })}
          onChange={() => void model.completion.toggle(item.task!)}
        />
      ) : (
        <Icon name="chevron-right" size={18} />
      )}
    </li>
  );
}

/** 달 고르기. 아래에서 올라오고, 아래로 끌어 내리면 닫힙니다. */
function MonthSheet({
  today,
  day,
  days,
  onPick,
  onClose,
}: {
  today: string;
  day: string;
  days: Map<string, DayItem[]>;
  onPick(date: string): void;
  onClose(): void;
}) {
  const list = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef(document.activeElement);
  const months = Array.from({ length: 18 }, (_, index) => shiftMonth(today.slice(0, 7), index - 5));
  useLayoutEffect(() => {
    list.current?.querySelector(`[data-month="${day.slice(0, 7)}"]`)?.scrollIntoView({ block: "center" });
    panel.current?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      onClose();
    };
    const from = opener.current;
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      if (from instanceof HTMLElement && from.isConnected) from.focus({ preventScroll: true });
    };
  }, [onClose]);
  return createPortal(
    <div className="clear-sheet-root">
      <motion.div
        className="clear-scrim"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <motion.div
        ref={panel}
        className="clear-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={t("달 고르기")}
        tabIndex={-1}
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={SPRING}
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.08, bottom: 0.9 }}
        onDragEnd={(_, info) => {
          if (info.offset.y + info.velocity.y * 0.25 > 220) onClose();
        }}
      >
        <span className="vx-grabber" aria-hidden="true" />
        <div className="clear-months" ref={list} onPointerDownCapture={(event) => event.stopPropagation()}>
          {months.map((month) => (
            <section key={month} data-month={month}>
              <h3>{formatDate(`${month}-01`, { year: "numeric", month: "long" })}</h3>
              <div className="clear-month-grid">
                {monthCells(month).map((date) =>
                  date.startsWith(month) ? (
                    <Press
                      key={date}
                      depth={0.9}
                      aria-current={date === day ? "date" : undefined}
                      data-today={date === today || undefined}
                      aria-label={formatDate(date)}
                      onClick={() => onPick(date)}
                    >
                      {dayNumber(date)}
                      {days.has(date) && <i />}
                    </Press>
                  ) : (
                    <span key={date} />
                  ),
                )}
              </div>
            </section>
          ))}
        </div>
      </motion.div>
    </div>,
    document.body,
  );
}
