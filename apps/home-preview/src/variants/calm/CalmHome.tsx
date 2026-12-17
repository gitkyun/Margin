import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { t } from "@/lib/i18n";
import { formatDate } from "@/lib/domain";
import { relativeDay } from "@/lib/datetime";
import { taskDueLabel } from "@/lib/task-groups";
import { notificationHref, reviewNotifications } from "@/lib/notifications";
import { homeReply } from "@/lib/home-brief";
import { EmptyState } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Check, Press } from "@/components/ui/press";
import { sentStatusLabel } from "@/pages/home/HomeCards";
import { SPRING } from "../motion";
import { carryNote, leadAction, meetingWhen, saidLabel, useResearch } from "../model";
import { AddRow } from "../AddRow";

/**
 * 시안 A 홈. 큰 제목 하나와 한 번에 한 가지 목록만 둡니다.
 * 가져갈 것 · 할 일 · 돌아보기는 옆으로 밀어 넘기고, 위 이름 줄의 밑줄이 손가락을 그대로 따라갑니다.
 */
export function CalmHome() {
  const { researchId = "" } = useParams();
  const model = useResearch(researchId);
  const { research, next, days, carry, ready, today, canEdit, base } = model;
  if (!research) return <EmptyState title={t("연구를 찾을 수 없어요")} />;
  const lead = leadAction(model);
  const title = !next
    ? t("다음 미팅이 아직 없어요")
    : days === null
      ? next.title
      : days <= 0
        ? t("오늘 미팅이 있어요")
        : t("{when} 미팅이 있어요", { when: relativeDay(next.date) ?? "" });
  const pages = [
    { key: "carry", label: t("가져갈 것"), count: carry.length - ready },
    { key: "tasks", label: t("할 일"), count: model.remainingCount },
    { key: "back", label: t("돌아보기"), count: 0 },
  ];
  return (
    <div className="calm-home">
      <header className="calm-head">
        <p className="calm-date">{formatDate(today, { month: "long", day: "numeric", weekday: "long" })}</p>
        <h1>{title}</h1>
        {next && (
          <p className="calm-lede">
            <Link to={`${base}/meetings/${next.id}?tab=prepare`}>{next.title}</Link>
            <span>{meetingWhen(next)}</span>
          </p>
        )}
        {next?.goal?.trim() && <p className="calm-goal">{next.goal}</p>}
        <div className="calm-lead">
          <Button size="lg" disabled={!canEdit} asChild={canEdit}>
            {canEdit ? <Link to={lead.href}>{lead.label}</Link> : lead.label}
          </Button>
        </div>
      </header>
      <Pager pages={pages}>
        <section aria-label={t("가져갈 것")}>
          {carry.length ? (
            <ul className="calm-list">
              {carry.map((item) => {
                const note = carryNote(item, today);
                return (
                <li key={`${item.kind}:${item.id}`} data-done={item.ready || undefined}>
                  <Check
                    checked={item.ready}
                    disabled={!canEdit}
                    label={t("{title} 준비함", { title: item.title })}
                    onChange={() => model.togglePrepared(item.id)}
                  />
                  <Link className="calm-row" to={`?detail=${item.kind}:${item.id}`}>
                    <span>{item.title}</span>
                    {note && <small data-late={note.late || undefined}>{note.text}</small>}
                  </Link>
                </li>
                );
              })}
            </ul>
          ) : (
            <p className="calm-empty">
              {next ? (
                <Link to={`${base}/meetings/${next.id}?tab=prepare`}>{t("할 일이나 질문을 추가해 주세요.")}</Link>
              ) : (
                t("미팅을 잡으면 가져갈 것을 여기에 모아요.")
              )}
            </p>
          )}
        </section>
        <section aria-label={t("할 일")}>
          <ul className="calm-list">
            <AnimatePresence initial={false}>
              {model.tasks.slice(0, 8).map((task) => {
                const due = taskDueLabel(task.dueDate, today);
                return (
                  <motion.li
                    key={task.id}
                    layout="position"
                    exit={{ opacity: 0, height: 0 }}
                    transition={SPRING}
                    data-done={task.status === "done" || undefined}
                  >
                    <Check
                      checked={task.status === "done"}
                      disabled={!canEdit || model.completion.busy.has(task.id)}
                      label={t("{title} 완료", { title: task.title })}
                      onChange={() => void model.completion.toggle(task)}
                    />
                    <Link className="calm-row" to={`?detail=task:${task.id}`}>
                      <span>{task.title}</span>
                      {due && <small data-late={due.overdue || undefined}>{due.text}</small>}
                    </Link>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
          {canEdit && <AddRow className="calm-add" onAdd={model.addTask} />}
          {model.tasks.length > 8 && (
            <Link className="calm-more" to={`${base}/tasks`}>
              {t("할 일 {count}개 모두 보기", { count: model.remainingCount })}
            </Link>
          )}
        </section>
        <LookBack model={model} />
      </Pager>
    </div>
  );
}

function LookBack({ model }: { model: ReturnType<typeof useResearch> }) {
  const { said, previous, sent, base } = model;
  const events = reviewNotifications(model.data, model.user, model.research?.id);
  return (
    <section aria-label={t("돌아보기")}>
      <h2 className="calm-section">
        {previous ? (
          <Link to={`${base}/meetings/${previous.id}`}>{t("{title}에서 들은 것", { title: previous.title })}</Link>
        ) : (
          t("지난 미팅 피드백")
        )}
      </h2>
      {said.length ? (
        <ul className="calm-list calm-list-plain">
          {said.map((item) => (
            <li key={item.feedback.id}>
              <Link className="calm-row" to={`?detail=feedback:${item.feedback.id}`}>
                <span>{item.feedback.title}</span>
                <small data-open={item.state === "left" || undefined}>{saidLabel(item.state)}</small>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="calm-empty">{t("지난 미팅에서 나온 피드백이 없어요.")}</p>
      )}
      <h2 className="calm-section">{t("교수님께 보낸 것")}</h2>
      {sent.length ? (
        <ul className="calm-list calm-list-plain">
          {sent.slice(0, 4).map((item) => {
            const reply = homeReply(item, events);
            return (
              <li key={item.request.id}>
                <Link className="calm-row" to={reply ? notificationHref(reply) : `/reviews/${item.request.id}`}>
                  <span>{item.request.title}</span>
                  <small data-open={item.state === "reply" || item.state === "changes" || undefined}>
                    {sentStatusLabel(item)}
                  </small>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="calm-empty">{t("아직 교수님께 보낸 검토 요청이 없어요.")}</p>
      )}
    </section>
  );
}

/**
 * 옆으로 넘기는 목록. 브라우저의 스냅 스크롤을 그대로 써서 관성·끝 저항·중간에 잡기가 기기와 같습니다.
 * 이름 줄의 밑줄은 스크롤 위치에서 바로 계산하므로 손가락과 어긋나지 않습니다.
 */
function Pager({
  pages,
  children,
}: {
  pages: { key: string; label: string; count: number }[];
  children: ReactNode[];
}) {
  const id = useId();
  const track = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const view = track.current;
    const bar = tabs.current;
    if (!view || !bar) return;
    const sync = () => {
      const buttons = [...bar.querySelectorAll<HTMLElement>("[role='tab']")];
      const progress = view.clientWidth ? view.scrollLeft / view.clientWidth : 0;
      const from = buttons[Math.max(0, Math.min(buttons.length - 1, Math.floor(progress)))];
      const to = buttons[Math.max(0, Math.min(buttons.length - 1, Math.ceil(progress)))];
      if (!from || !to) return;
      const mix = progress - Math.floor(progress);
      const left = from.offsetLeft + (to.offsetLeft - from.offsetLeft) * mix;
      const width = from.offsetWidth + (to.offsetWidth - from.offsetWidth) * mix;
      bar.style.setProperty("--calm-tab-x", `${left}px`);
      bar.style.setProperty("--calm-tab-w", `${width}`);
      setIndex(Math.round(progress));
    };
    sync();
    view.addEventListener("scroll", sync, { passive: true });
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(sync) : null;
    observer?.observe(view);
    return () => {
      view.removeEventListener("scroll", sync);
      observer?.disconnect();
    };
  }, []);

  const go = (next: number) => {
    const view = track.current;
    if (!view) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    view.scrollTo({ left: next * view.clientWidth, behavior: still ? "auto" : "smooth" });
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    const next = Math.max(0, Math.min(pages.length - 1, index + step));
    if (!step || next === index) return;
    event.preventDefault();
    go(next);
    tabs.current?.querySelectorAll<HTMLElement>("[role='tab']")[next]?.focus({ preventScroll: true });
  };
  return (
    <div className="calm-pager">
      <div className="calm-pager-tabs" role="tablist" ref={tabs} onKeyDown={onKeyDown}>
        {pages.map((page, at) => (
          <Press
            key={page.key}
            role="tab"
            id={`${id}-tab-${page.key}`}
            aria-controls={`${id}-${page.key}`}
            aria-selected={at === index}
            tabIndex={at === index ? 0 : -1}
            onClick={() => go(at)}
          >
            {page.label}
            {page.count > 0 && <span>{page.count}</span>}
          </Press>
        ))}
        <i aria-hidden="true" />
      </div>
      <div className="calm-pager-track" ref={track}>
        {pages.map((page, at) => (
          <div
            key={page.key}
            className="calm-page"
            id={`${id}-${page.key}`}
            role="tabpanel"
            aria-labelledby={`${id}-tab-${page.key}`}
            inert={at !== index}
          >
            {children[at]}
          </div>
        ))}
      </div>
    </div>
  );
}
