import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { t } from "@/lib/i18n";
import { relativeDay } from "@/lib/datetime";
import { groupTasks, taskDueLabel, taskSource } from "@/lib/task-groups";
import { notificationHref, reviewNotifications } from "@/lib/notifications";
import { homeReply } from "@/lib/home-brief";
import type { Task } from "@/lib/domain";
import { EmptyState } from "@/components/common";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Check, Press } from "@/components/ui/press";
import { sentStatusLabel } from "@/pages/home/HomeCards";
import { AddRow } from "../AddRow";
import { SPRING_QUICK } from "../motion";
import { leadAction, meetingWhen, saidLabel, useResearch } from "../model";

type SortKey = "due" | "title" | "source" | "priority";
const SPLIT_KEY = "margin-desk-split";

/**
 * 시안 C 홈. 왼쪽은 할 일 표, 오른쪽은 미팅·피드백·검토를 세로로 붙인 칸입니다. 카드 없이 선으로만 나눕니다.
 * 표는 키보드로 다룹니다: ↑↓ 옮기기, Space 완료, Enter 열기.
 */
export function DeskHome() {
  const { researchId = "" } = useParams();
  const model = useResearch(researchId);
  const navigate = useNavigate();
  const [sort, setSort] = useState<{ key: SortKey; down: boolean }>({ key: "due", down: false });
  const [picked, setPicked] = useState<string | null>(null);
  const table = useRef<HTMLDivElement>(null);
  const { data, today, canEdit, base, next, carry, ready, said, previous, sent } = model;
  const feedback = data.feedback.filter((item) => item.researchId === researchId);

  const rows = useMemo(() => {
    if (sort.key === "due" && !sort.down) return groupTasks(model.tasks, today).map((group) => ({ ...group }));
    const rank = { high: 0, normal: 1, low: 2 } as const;
    const value = (task: Task) =>
      sort.key === "title"
        ? task.title
        : sort.key === "source"
          ? taskSource(task, feedback, model.meetings, data)
          : sort.key === "priority"
            ? String(rank[task.priority])
            : (task.dueDate ?? "9999");
    const sorted = [...model.tasks].sort((a, b) => value(a).localeCompare(value(b)) * (sort.down ? -1 : 1));
    return [{ key: "all" as const, label: "", tasks: sorted }];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model.tasks, sort, today, data]);
  if (!model.research) return <EmptyState title={t("연구를 찾을 수 없어요")} />;

  const order = rows.flatMap((group) => group.tasks);
  const current = order.some((task) => task.id === picked) ? picked : (order[0]?.id ?? null);
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!(event.target instanceof HTMLElement) || !event.target.matches("[role='row']")) return;
    const index = order.findIndex((task) => task.id === current);
    const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (step) {
      const target = order[Math.max(0, Math.min(order.length - 1, index + step))];
      if (!target) return;
      event.preventDefault();
      setPicked(target.id);
      table.current?.querySelector<HTMLElement>(`[data-task="${target.id}"]`)?.focus();
      return;
    }
    const task = order[index];
    if (!task) return;
    if (event.key === "Enter") {
      event.preventDefault();
      navigate(`?detail=task:${task.id}`);
    } else if (event.key === " " && canEdit) {
      event.preventDefault();
      void model.completion.toggle(task);
    }
  }
  const head = (key: SortKey, label: string) => (
    <span role="columnheader" aria-sort={sort.key === key ? (sort.down ? "descending" : "ascending") : "none"}>
      <Press depth={1} onClick={() => setSort({ key, down: sort.key === key && !sort.down })}>
        {label}
        {sort.key === key && <Icon name={sort.down ? "chevron-down" : "chevron-up"} size={12} />}
      </Press>
    </span>
  );
  const lead = leadAction(model);
  const events = reviewNotifications(data, model.user, researchId);
  return (
    <div className="desk-home">
      {/* 눈에 보이는 화면 이름은 위 막대가 맡고, 제목 이동용 이름만 둡니다. */}
      <h1 className="sr-only">{t("홈")}</h1>
      <Split
        left={
          <section className="desk-table-pane" aria-label={t("할 일")}>
            <div className="desk-table" role="grid" aria-label={t("할 일")} ref={table} onKeyDown={onKeyDown}>
              <div className="desk-table-head" role="row">
                <span role="columnheader">
                  <span className="sr-only">{t("완료")}</span>
                </span>
                {head("title", t("할 일"))}
                {head("source", t("출처"))}
                {head("priority", t("중요"))}
                {head("due", t("기한"))}
              </div>
              {rows.map((group) => (
                <div role="rowgroup" key={group.key} aria-label={group.label || undefined}>
                  {group.label && (
                    <div className="desk-table-group" data-late={group.key === "overdue" || undefined} role="presentation">
                      {group.label}
                      <small>{group.tasks.length}</small>
                    </div>
                  )}
                  <AnimatePresence initial={false}>
                    {group.tasks.map((task) => {
                      const due = taskDueLabel(task.dueDate, today);
                      return (
                        <motion.div
                          key={task.id}
                          role="row"
                          className="desk-table-row"
                          data-task={task.id}
                          data-done={task.status === "done" || undefined}
                          aria-selected={task.id === current}
                          tabIndex={task.id === current ? 0 : -1}
                          exit={{ opacity: 0, height: 0 }}
                          transition={SPRING_QUICK}
                          onFocus={() => setPicked(task.id)}
                          onClick={() => navigate(`?detail=task:${task.id}`)}
                        >
                          <span role="gridcell">
                            <Check
                              checked={task.status === "done"}
                              disabled={!canEdit || model.completion.busy.has(task.id)}
                              label={t("{title} 완료", { title: task.title })}
                              onChange={() => void model.completion.toggle(task)}
                            />
                          </span>
                          <span role="gridcell" title={task.title}>
                            {task.title}
                          </span>
                          <span role="gridcell">{taskSource(task, feedback, model.meetings, data)}</span>
                          <span role="gridcell">{task.priority === "high" ? t("높음") : ""}</span>
                          <span role="gridcell" data-late={due?.overdue || undefined}>
                            {task.dueDate ? shortDate(task.dueDate) : ""}
                          </span>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              ))}
              {!order.length && <p className="desk-empty">{t("남은 할 일이 없어요.")}</p>}
            </div>
            {canEdit && <AddRow className="desk-add" onAdd={model.addTask} />}
          </section>
        }
        right={
          <div className="desk-stack">
            <Pane
              title={t("다음 미팅")}
              side={next && <small>{relativeDay(next.date) ?? t("날짜 미정")}</small>}
            >
              {next ? (
                <>
                  <div className="desk-meeting">
                    <Link to={`${base}/meetings/${next.id}?tab=prepare`}>{next.title}</Link>
                    <span>{meetingWhen(next)}</span>
                    {next.goal?.trim() && <p>{next.goal}</p>}
                  </div>
                  {carry.length > 0 && (
                    <>
                      <p className="desk-sub">
                        {t("가져갈 것")}
                        <small>
                          {ready}/{carry.length}
                        </small>
                      </p>
                      <ul className="desk-list">
                        {carry.map((item) => (
                          <li key={`${item.kind}:${item.id}`} data-done={item.ready || undefined}>
                            <Check
                              checked={item.ready}
                              disabled={!canEdit}
                              label={t("{title} 준비함", { title: item.title })}
                              onChange={() => model.togglePrepared(item.id)}
                            />
                            <Link to={`?detail=${item.kind}:${item.id}`} title={item.title}>
                              {item.title}
                            </Link>
                            {item.kind === "question" && <small>{t("질문")}</small>}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </>
              ) : (
                <p className="desk-empty">{t("다음 미팅이 아직 없어요")}</p>
              )}
              {canEdit && (
                <div className="desk-lead">
                  <Button size="sm" asChild>
                    <Link to={lead.href}>{lead.label}</Link>
                  </Button>
                </div>
              )}
            </Pane>
            <Pane
              title={t("지난 미팅 피드백")}
              side={previous && <Link to={`${base}/meetings/${previous.id}`}>{previous.title}</Link>}
            >
              {said.length ? (
                <ul className="desk-list">
                  {said.map((item) => (
                    <li key={item.feedback.id}>
                      <Link to={`?detail=feedback:${item.feedback.id}`} title={item.feedback.title}>
                        {item.feedback.title}
                      </Link>
                      <small data-open={item.state === "left" || undefined}>{saidLabel(item.state)}</small>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="desk-empty">{t("지난 미팅에서 나온 피드백이 없어요.")}</p>
              )}
            </Pane>
            <Pane
              title={t("교수님께 보낸 것")}
              side={<Link to={`${base}/meetings?type=review`}>{t("모두 보기")}</Link>}
            >
              {sent.length ? (
                <ul className="desk-list">
                  {sent.slice(0, 6).map((item) => {
                    const reply = homeReply(item, events);
                    return (
                      <li key={item.request.id}>
                        <Link
                          to={reply ? notificationHref(reply) : `/reviews/${item.request.id}`}
                          title={item.request.title}
                        >
                          {item.request.title}
                        </Link>
                        <small data-open={item.state === "reply" || item.state === "changes" || undefined}>
                          {sentStatusLabel(item)}
                        </small>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="desk-empty">{t("아직 교수님께 보낸 검토 요청이 없어요.")}</p>
              )}
            </Pane>
          </div>
        }
      />
    </div>
  );
}

function shortDate(date: string): string {
  return `${Number(date.slice(5, 7))}.${Number(date.slice(8, 10))}`;
}

function Pane({ title, side, children }: { title: string; side?: ReactNode; children: ReactNode }) {
  return (
    <section className="desk-pane">
      <header>
        <h2>{title}</h2>
        {side}
      </header>
      {children}
    </section>
  );
}

/** 가운데 선을 끌어 두 칸의 폭을 나눕니다. 두 번 누르면 처음 비율로 돌아갑니다. */
function Split({ left, right }: { left: ReactNode; right: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const [share, setShare] = useState(() => {
    try {
      return Number(localStorage.getItem(SPLIT_KEY)) || 60;
    } catch {
      return 60;
    }
  });
  const set = (value: number) => {
    const next = Math.round(Math.min(74, Math.max(40, value)) * 10) / 10;
    setShare(next);
    try {
      localStorage.setItem(SPLIT_KEY, String(next));
    } catch {
      // 저장소를 쓸 수 없으면 이번 화면에서만 유지합니다.
    }
  };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    const rect = root.current?.getBoundingClientRect();
    if (dragging.current && rect) set(((event.clientX - rect.left) / rect.width) * 100);
  };
  return (
    <div className="desk-split" ref={root} style={{ "--desk-share": `${share}%` } as React.CSSProperties}>
      {left}
      <div
        className="desk-splitter"
        role="separator"
        aria-orientation="vertical"
        aria-label={t("칸 나누기")}
        aria-valuenow={Math.round(share)}
        aria-valuemin={40}
        aria-valuemax={74}
        tabIndex={0}
        onDoubleClick={() => set(60)}
        onKeyDown={(event) => {
          const step = event.key === "ArrowRight" ? 2 : event.key === "ArrowLeft" ? -2 : 0;
          if (!step) return;
          event.preventDefault();
          set(share + step);
        }}
        onPointerDown={(event) => {
          dragging.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={move}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      />
      {right}
    </div>
  );
}
