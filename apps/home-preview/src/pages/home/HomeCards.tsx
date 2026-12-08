import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import { formatDate, kstDateKey, recordBase, type Task } from "@/lib/domain";
import { useWorkspace } from "@/lib/workspace";
import { friendlyError } from "@/lib/supabase";
import { useTaskCompletion } from "@/lib/use-task-completion";
import { useTaskRowMotion } from "@/components/task-row-motion";
import { QuickTaskInput, TaskRow } from "@/components/tasks/TaskRow";
import { taskSource } from "@/lib/task-groups";
import { unreadReviewNotifications } from "@/lib/notifications";
import { seoulToday } from "@/lib/home-meeting";
import { Icon } from "@/components/icons";
import { homeTasks, sentReviews, type SentItem } from "@/lib/home-brief";

/** 홈 아래 카드에 보이는 줄 수(프레임: 할 일 3 · 보낸 것 4) */
const TASK_MAX = 3;
const SENT_MAX = 4;

/**
 * 홈 아래 두 카드(피그마 프레임 993:285 아래 줄): 할 일 · 교수님께 보낸 것.
 * 넓은 판에서는 나란히, 좁은 판에서는 위아래로 놓입니다.
 */
export function HomeCards({
  researchId,
  carryIds,
  archived,
}: {
  researchId: string;
  carryIds: string[];
  archived: boolean;
}) {
  return (
    <div className="hm-below">
      <HomeTasksCard
        researchId={researchId}
        carryIds={carryIds}
        archived={archived}
      />
      <HomeSentCard researchId={researchId} />
    </div>
  );
}

function HomeTasksCard({
  researchId,
  carryIds,
  archived,
}: {
  researchId: string;
  carryIds: string[];
  archived: boolean;
}) {
  const { data, user, save, remove } = useWorkspace();
  const completion = useTaskCompletion(save);
  const rowMotion = useTaskRowMotion();
  const [adding, setAdding] = useState(false);
  const base = `/r/${researchId}`;
  const today = seoulToday();
  const collaborative =
    data.members.filter(
      (member) =>
        member.researchId === researchId && member.status === "active",
    ).length > 1;
  const pool = data.tasks.filter(
    (task) =>
      task.researchId === researchId &&
      !task.archivedAt &&
      (task.status !== "done" ||
        completion.held.has(task.id) ||
        completion.recent.has(task.id)) &&
      (!collaborative || !task.assigneeId || task.assigneeId === user.id),
  );
  const tasks = homeTasks(pool, carryIds);
  const open = tasks.filter((task) => task.status !== "done").length;
  const feedback = data.feedback.filter(
    (item) => item.researchId === researchId,
  );
  const meetings = data.meetings.filter(
    (meeting) => meeting.researchId === researchId && !meeting.archivedAt,
  );

  async function addTask(title: string) {
    try {
      const task = await save("tasks", {
        ...recordBase(researchId),
        origin: "manual",
        title,
        description: "",
        status: "todo",
        dueDate: null,
        priority: "normal",
        visibility: "private",
        feedbackIds: [],
      } as Task);
      toast.success(t("할 일을 추가했어요."), {
        duration: 6000,
        action: {
          label: t("되돌리기"),
          onClick: () => void remove("tasks", task.id),
        },
      });
    } catch (error) {
      toast.error(friendlyError(error));
      throw error;
    }
  }

  return (
    <section className="hm-card hm-mini" aria-labelledby="hm-tasks-heading">
      <div className="hm-mini-head">
        <h2 id="hm-tasks-heading">
          {t("할 일")} <span className="hm-mini-count">{open}</span>
        </h2>
        <Link className="hm-more" to={`${base}/tasks`}>
          {t("모두 보기")}
          <Icon name="chevron-right" size={14} />
        </Link>
      </div>
      {tasks.length ? (
        <div className="hm-mini-list">
          {tasks.slice(0, TASK_MAX).map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              today={today}
              source={taskSource(task, feedback, meetings)}
              completion={completion}
              rowMotion={rowMotion}
            />
          ))}
        </div>
      ) : (
        <p className="hm-empty">{t("남은 할 일이 없어요.")}</p>
      )}
      {adding ? (
        <QuickTaskInput
          onAdd={addTask}
          onClose={() => setAdding(false)}
          details={{ researchId }}
        />
      ) : (
        <button
          type="button"
          className="hm-add-field"
          disabled={archived}
          title={
            archived
              ? t("보관한 연구예요. 복원하면 고칠 수 있어요.")
              : undefined
          }
          onClick={() => setAdding(true)}
        >
          <span>{t("할 일 추가")}</span>
          <Icon name="plus" size={16} />
        </button>
      )}
    </section>
  );
}

function HomeSentCard({ researchId }: { researchId: string }) {
  const { data, user } = useWorkspace();
  const base = `/r/${researchId}`;
  const unread = unreadReviewNotifications(data, user, researchId);
  const sent = sentReviews(data, researchId, user.id, unread);

  return (
    <section className="hm-card hm-mini" aria-labelledby="hm-sent-heading">
      <div className="hm-mini-head">
        <h2 id="hm-sent-heading">{t("교수님께 보낸 것")}</h2>
        <Link className="hm-more" to={`${base}/meetings?type=review`}>
          {t("모두 보기")}
          <Icon name="chevron-right" size={14} />
        </Link>
      </div>
      {sent.length ? (
        <ul className="hm-sent">
          {sent.slice(0, SENT_MAX).map((item) => (
            <SentRow key={item.request.id} item={item} />
          ))}
        </ul>
      ) : (
        <p className="hm-empty">
          {t("아직 교수님께 보낸 검토 요청이 없어요.")}
        </p>
      )}
    </section>
  );
}

function SentRow({ item }: { item: SentItem }) {
  const sentOn = formatDate(kstDateKey(item.sentAt), {
    month: "long",
    day: "numeric",
  });
  const meta =
    item.state === "read"
      ? t("{date} 보냄 · 교수님이 읽음", { date: sentOn })
      : t("{date} 보냄", { date: sentOn });
  return (
    <li data-state={item.state}>
      <Link className="hm-sent-row" to={`/reviews/${item.request.id}`}>
        <span className="hm-sent-icon" aria-hidden="true">
          <Icon name="file" size={18} />
          {item.state === "reply" && <span className="hm-sent-dot" />}
          {item.state === "confirmed" && (
            <span className="hm-sent-check">
              <Icon name="check" size={10} />
            </span>
          )}
        </span>
        <span className="hm-sent-copy">
          <strong title={item.request.title}>{item.request.title}</strong>
          <small>{meta}</small>
        </span>
        <SentBadge item={item} />
      </Link>
    </li>
  );
}

function SentBadge({ item }: { item: SentItem }) {
  switch (item.state) {
    case "reply":
      return (
        <span className="hm-sent-badge" data-tone="brand">
          {t("답장 {count}", { count: item.replies })}
        </span>
      );
    case "changes":
      return (
        <span className="hm-sent-badge" data-tone="warning">
          {t("추가 수정")}
        </span>
      );
    case "confirmed":
      return (
        <span className="hm-sent-badge" data-tone="success">
          {t("확인함")}
        </span>
      );
    case "partial":
      return <span className="hm-sent-text">{t("일부 응답")}</span>;
    case "read":
      return <span className="hm-sent-text">{t("읽음")}</span>;
    default:
      return <span className="hm-sent-text">{t("응답 전")}</span>;
  }
}
