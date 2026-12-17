import { useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { t } from "@/lib/i18n";
import { topRows } from "@/lib/home-brief";
import { taskDueLabel } from "@/lib/task-groups";
import { EmptyState } from "@/components/common";
import { Icon } from "@/components/icons";
import { RollingNumber } from "@/components/RollingNumber";
import { Check, Press } from "@/components/ui/press";
import { SentBadge } from "@/pages/home/HomeCards";
import { notificationHref, reviewNotifications } from "@/lib/notifications";
import { homeReply } from "@/lib/home-brief";
import { AddRow } from "../AddRow";
import { SPRING } from "../motion";
import { carryNote, leadAction, meetingWhen, saidLabel, useResearch } from "../model";

/**
 * 시안 B 홈. 위에서 아래로 한 줄기로 읽습니다.
 * 첫 칸은 숫자 하나와 주 단추 하나, 그 아래는 큰 줄 목록입니다. 칸 안에 칸을 두지 않습니다.
 */
export function ClearHome() {
  const { researchId = "" } = useParams();
  const model = useResearch(researchId);
  const { research, next, days, carry, ready, today, canEdit, base, said, previous, sent } = model;
  const [allCarry, setAllCarry] = useState(false);
  if (!research) return <EmptyState title={t("연구를 찾을 수 없어요")} />;
  const lead = leadAction(model);
  const shownCarry = allCarry ? carry : topRows(carry, 3, (item) => !item.ready);
  const left = carry.length - ready;
  const events = reviewNotifications(model.data, model.user, researchId);
  const tasks = model.otherTasks;
  return (
    <div className="clear-home">
      <section className="clear-block clear-hero">
        <h1>
          {!next ? (
            t("다음 미팅을 잡아 볼까요")
          ) : days === null ? (
            t("미팅 날짜를 정해 주세요")
          ) : days <= 0 ? (
            t("오늘 미팅이 있어요")
          ) : (
            <>
              {t("미팅까지")}{" "}
              <em>
                <RollingNumber value={days} />
                {t("일")}
              </em>{" "}
              {t("남았어요")}
            </>
          )}
        </h1>
        {next ? (
          <p className="clear-hero-sub">
            {next.title}
            <br />
            {meetingWhen(next)}
          </p>
        ) : (
          <p className="clear-hero-sub">{t("미팅을 잡으면 가져갈 것을 여기에 모아요.")}</p>
        )}
        {carry.length > 0 && (
          <div className="clear-progress">
            <p>
              {left ? t("{total}개 중 {done}개 준비했어요", { total: carry.length, done: ready }) : t("모두 준비했어요")}
            </p>
            <span
              role="progressbar"
              aria-label={t("준비한 것")}
              aria-valuemin={0}
              aria-valuemax={carry.length}
              aria-valuenow={ready}
            >
              <motion.i initial={false} animate={{ scaleX: ready / carry.length }} transition={SPRING} />
            </span>
          </div>
        )}
        {canEdit ? (
          <Link className="clear-cta" to={lead.href}>
            {lead.label}
          </Link>
        ) : (
          <p className="clear-note">{t("보관한 연구예요. 복원하면 고칠 수 있어요.")}</p>
        )}
      </section>

      {next && (
        <Block
          title={t("가져갈 것")}
          more={
            carry.length > 3 && (
              <Press className="clear-more" aria-expanded={allCarry} onClick={() => setAllCarry((value) => !value)}>
                {allCarry ? t("접기") : t("{count}개 더 보기", { count: carry.length - 3 })}
                <motion.span animate={{ rotate: allCarry ? 180 : 0 }} transition={SPRING}>
                  <Icon name="chevron-down" size={18} />
                </motion.span>
              </Press>
            )
          }
        >
          {carry.length ? (
            <ul className="clear-rows">
              <AnimatePresence initial={false}>
                {shownCarry.map((item) => {
                  const note = carryNote(item, today);
                  return (
                  <motion.li
                    key={`${item.kind}:${item.id}`}
                    layout="position"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={SPRING}
                    data-done={item.ready || undefined}
                  >
                    <Link to={`?detail=${item.kind}:${item.id}`}>
                      <strong>{item.title}</strong>
                      {note && <small data-late={note.late || undefined}>{note.text}</small>}
                    </Link>
                    <Check
                      checked={item.ready}
                      disabled={!canEdit}
                      label={t("{title} 준비함", { title: item.title })}
                      onChange={() => model.togglePrepared(item.id)}
                    />
                  </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          ) : (
            <p className="clear-empty">
              <Link to={`${base}/meetings/${next.id}?tab=prepare`}>{t("할 일이나 질문을 추가해 주세요.")}</Link>
            </p>
          )}
        </Block>
      )}

      <Block
        title={next ? t("다른 할 일") : t("할 일")}
        count={tasks.filter((task) => task.status !== "done").length}
        more={
          tasks.length > 4 && (
            <Link className="clear-more" to={`${base}/tasks`}>
              {t("모두 보기")}
              <Icon name="chevron-right" size={18} />
            </Link>
          )
        }
      >
        <ul className="clear-rows">
          <AnimatePresence initial={false}>
            {tasks.slice(0, 4).map((task) => {
              const due = taskDueLabel(task.dueDate, today);
              return (
                <motion.li
                  key={task.id}
                  layout="position"
                  exit={{ opacity: 0, height: 0 }}
                  transition={SPRING}
                  data-done={task.status === "done" || undefined}
                >
                  <Link to={`?detail=task:${task.id}`}>
                    <strong>{task.title}</strong>
                    <small data-late={due?.overdue || undefined}>{due?.text ?? t("기한 없음")}</small>
                  </Link>
                  <Check
                    checked={task.status === "done"}
                    disabled={!canEdit || model.completion.busy.has(task.id)}
                    label={t("{title} 완료", { title: task.title })}
                    onChange={() => void model.completion.toggle(task)}
                  />
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
        {!tasks.length && (
          <p className="clear-empty">
            {model.remainingCount ? t("남은 할 일은 모두 가져갈 것에 있어요.") : t("남은 할 일이 없어요.")}
          </p>
        )}
        {canEdit && <AddRow className="clear-add" onAdd={model.addTask} />}
      </Block>

      {(said.length > 0 || previous) && (
        <Block
          title={t("지난 미팅에서 들은 것")}
          more={
            previous && (
              <Link className="clear-more" to={`${base}/meetings/${previous.id}`}>
                {t("기록 보기")}
                <Icon name="chevron-right" size={18} />
              </Link>
            )
          }
        >
          {said.length ? (
            <ul className="clear-rows">
              {topRows(said, 3, (item) => item.state === "left").map((item) => (
                <li key={item.feedback.id}>
                  <Link to={`?detail=feedback:${item.feedback.id}`}>
                    <strong>{item.feedback.title}</strong>
                  </Link>
                  <span className="clear-state" data-open={item.state === "left" || undefined}>
                    {saidLabel(item.state)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="clear-empty">{t("지난 미팅에서 나온 피드백이 없어요.")}</p>
          )}
        </Block>
      )}

      {sent.length > 0 && (
        <Block
          title={t("교수님께 보낸 것")}
          more={
            <Link className="clear-more" to={`${base}/meetings?type=review`}>
              {t("모두 보기")}
              <Icon name="chevron-right" size={18} />
            </Link>
          }
        >
          <ul className="clear-rows">
            {sent.slice(0, 3).map((item) => {
              const reply = homeReply(item, events);
              return (
                <li key={item.request.id}>
                  <Link to={reply ? notificationHref(reply) : `/reviews/${item.request.id}`}>
                    <strong>{item.request.title}</strong>
                    <small>{t("{number}차 검토", { number: item.round })}</small>
                  </Link>
                  <SentBadge item={item} />
                </li>
              );
            })}
          </ul>
        </Block>
      )}
    </div>
  );
}

function Block({
  title,
  count,
  more,
  children,
}: {
  title: string;
  count?: number;
  more?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="clear-block">
      <h2>
        {title}
        {!!count && <span>{count}</span>}
      </h2>
      {children}
      {more}
    </section>
  );
}
