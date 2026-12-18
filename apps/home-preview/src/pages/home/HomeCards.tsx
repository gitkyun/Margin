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
import {
  isCollaborative,
  myRemainingTasks,
  taskSource,
} from "@/lib/task-groups";
import { reviewNotifications, notificationHref, type ReviewNotification } from "@/lib/notifications";
import { seoulToday } from "@/lib/home-meeting";
import { Icon } from "@/components/icons";
import { homeTasks, sentReviews, homeReply, type SentItem } from "@/lib/home-brief";
import { part } from "@/parts/store";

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

export function HomeTasksCard({
  mobile = false,
  researchId,
  carryIds,
  archived,
}: {
  researchId: string;
  carryIds: string[];
  archived: boolean;
  mobile?: boolean;
}) {
  const { data, user, save, remove } = useWorkspace();
  const completion = useTaskCompletion(save);
  const rowMotion = useTaskRowMotion();
  const [adding, setAdding] = useState(false);
  const base = `/r/${researchId}`;
  const today = seoulToday();
  const collaborative = isCollaborative(data.members, researchId);
  const remaining = myRemainingTasks(data, researchId, user.id);
  const carrying = remaining.filter((task) =>
    carryIds.includes(task.id),
  ).length;
  // 방금 끝낸 줄은 되돌리기 동안 그대로 둡니다. 숫자는 남은 것만 셉니다.
  const pool = [
    ...remaining,
    ...data.tasks.filter(
      (task) =>
        task.researchId === researchId &&
        !task.archivedAt &&
        task.status === "done" &&
        (completion.held.has(task.id) || completion.recent.has(task.id)),
    ),
  ];
  // 넓은 화면은 가져갈 일을 '가져갈 것' 칸에 따로 보여 줘 여기서는 뺍니다. 휴대폰 홈은 한 목록에 같이 둡니다.
  // 부분 시안 home-tasks(넓은 화면): 가져갈 일도 함께 보여 카드가 비지 않게 합니다. 3은 다섯 줄까지.
  const look = mobile ? 0 : part("home-tasks");
  const tasks = homeTasks(pool, mobile || look ? [] : carryIds);
  const shown = look === 3 ? 5 : TASK_MAX;
  const late = remaining.filter((task) => !!task.dueDate && task.dueDate < today).length;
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
    <section
      className="hm-card workspace-paper hm-mini"
      aria-labelledby="hm-tasks-heading"
      data-look={look || undefined}
    >
      <div className="hm-mini-top">
        <div className="hm-mini-head">
          {/* 휴대폰은 시안 M1대로 제목에 수를 붙이고, PC는 제목 아래 한 줄로 가져갈 일까지 나눠 셉니다. */}
          <h2 id="hm-tasks-heading">
            {mobile ? (
              <>
                {t("남은 할 일")}{" "}
                <span className="hm-mini-count">{remaining.length}</span>
              </>
            ) : (
              t("할 일")
            )}
          </h2>
          <Link
            className="hm-more"
            to={`${base}/tasks${collaborative ? "?assignee=me" : ""}`}
          >
            {t("모두 보기")}
            <Icon name="chevron-right" size={14} />
          </Link>
        </div>
        {look === 2 ? (
          <p className="hm-task-stats">
            <span>
              <strong>{remaining.length}</strong>
              {t("남은 할 일")}
            </span>
            {late > 0 && (
              <span data-tone="late">
                <strong>{late}</strong>
                {t("기한 지남")}
              </span>
            )}
          </p>
        ) : !mobile && look !== 1 && (
          <p className="hm-mini-sub">
            {carrying
              ? t("남은 할 일 {count}개 중 {carry}개는 미팅에 포함돼요.", {
                  count: remaining.length,
                  carry: carrying,
                })
              : t("내 할 일 {count}개", { count: remaining.length })}
          </p>
        )}
      </div>
      {tasks.length ? (
        <div className="hm-mini-list">
          {tasks.slice(0, shown).map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              today={today}
              source={taskSource(task, feedback, meetings, data)}
              completion={completion}
              rowMotion={rowMotion}
            />
          ))}
        </div>
      ) : remaining.length === 0 ? (
        <p className="hm-empty">{t("남은 할 일이 없어요.")}</p>
      ) : null}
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
  const events = reviewNotifications(data, user, researchId);
  const unread = events.filter((event) => !event.readAt);
  const all = sentReviews(data, researchId, user.id, unread);
  // 부분 시안 home-sent: 1 답이 온 것만 · 2 상태를 앞에 · 3 날짜·차수·상태 열
  const look = part("home-sent");
  const sent = look === 1 ? all.filter((item) => item.state !== "waiting") : all;

  return (
    <section
      className="hm-card workspace-paper hm-mini"
      aria-labelledby="hm-sent-heading"
      data-look={look || undefined}
    >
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
            <SentRow key={item.request.id} item={item} reply={homeReply(item, events)} columns={look === 3} />
          ))}
        </ul>
      ) : (
        <p className="hm-empty">
          {look === 1 && all.length
            ? t("보낸 것에 아직 답이 없어요.")
            : t("아직 교수님께 보낸 검토 요청이 없어요.")}
        </p>
      )}
    </section>
  );
}

function SentRow({ item, reply, columns = false }: { item: SentItem; reply?: ReviewNotification; columns?: boolean }) {
  const sentOn = formatDate(kstDateKey(item.sentAt), {
    month: "long",
    day: "numeric",
  });
  const meta = reply?.page
    ? t("{number}차 검토 · {page}쪽", { number: item.round, page: reply.page })
    : reply || item.state !== "waiting"
      ? t("{number}차 검토", { number: item.round })
      : t("{date} 보냄", { date: sentOn });
  // 줄마다 같던 파일 그림과 그 위 점·체크는 걷었어요. 상태는 오른쪽 글자 하나가 알려요.
  return (
    <li data-state={item.state}>
      <Link className="hm-sent-row" to={reply ? notificationHref(reply) : `/reviews/${item.request.id}`}>
        {columns ? (
          <>
            <span className="hm-sent-copy">
              <strong title={item.request.title}>{item.request.title}</strong>
            </span>
            <span className="hm-sent-col">{sentOn}</span>
            <span className="hm-sent-col">{t("{number}차", { number: item.round })}</span>
          </>
        ) : (
          <span className="hm-sent-copy">
            <strong title={item.request.title}>{item.request.title}</strong>
            <small>{meta}</small>
          </span>
        )}
        <SentBadge item={item} />
      </Link>
    </li>
  );
}

/**
 * 보낸 검토의 지금 상태를 짧게. 첫 원고의 1차 응답만 ‘원고 확인 / 수정 의견 있음’이고
 * 그 밖에는 ‘확인함 / 추가 수정’입니다(responseLabelsFor와 같은 기준).
 */
export function sentStatusLabel(item: SentItem): string {
  const manuscript = !!item.request.firstManuscript && item.round === 1;
  switch (item.state) {
    case "reply":
      return t("답장 {count}", { count: item.replies });
    case "changes":
      return manuscript ? t("수정 의견 있음") : t("추가 수정");
    case "confirmed":
      return manuscript ? t("원고 확인") : t("확인함");
    case "partial":
      return t("일부 검토함");
    default:
      return t("검토 전");
  }
}

const SENT_TONE = {
  reply: "brand",
  changes: "warning",
  confirmed: "success",
} as const;

/** 상태 글자. 답장·수정 의견·확인만 색 글자로, 나머지는 옅은 글자로 둬요(채운 알약 없이). */
export function SentBadge({ item }: { item: SentItem }) {
  return (
    <span
      className="hm-sent-state"
      data-tone={SENT_TONE[item.state as keyof typeof SENT_TONE]}
    >
      {sentStatusLabel(item)}
    </span>
  );
}
