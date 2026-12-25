import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import {
  formatDate,
  kstDateKey,
  recordBase,
  responseLabelsFor,
  type Task,
} from "@/lib/domain";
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
import {
  reviewNotifications,
  notificationHref,
  type ReviewNotification,
} from "@/lib/notifications";
import { seoulToday } from "@/lib/home-meeting";
import { Icon } from "@/components/icons";
import { FileGlyph } from "@/components/FileGlyph";
import {
  homeReply,
  homeTasks,
  sentAnswer,
  sentReviews,
  type SentAnswer,
  type SentItem,
} from "@/lib/home-brief";
import { part } from "@/parts/store";
import { BlankSlot } from "@/components/ui/blank-slot";

/** 홈 아래 카드에 보이는 줄 수(휴대폰 할 일 3 · 보낸 것 4) */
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
  // 넓은 화면은 가져갈 일을 바로 위 '가져갈 것'에 이미 보여 줘 여기서는 뺍니다. 휴대폰 홈은 한 목록에 같이 둡니다.
  const others = homeTasks(remaining, mobile ? [] : carryIds);
  const carried = remaining.length - others.length;
  // 방금 끝낸 줄은 되돌리기 동안 그대로 둡니다. 숫자는 남은 것만 셉니다.
  const justDone = data.tasks.filter(
    (task) =>
      task.researchId === researchId &&
      !task.archivedAt &&
      task.status === "done" &&
      (completion.held.has(task.id) || completion.recent.has(task.id)),
  );
  const tasks = homeTasks([...remaining, ...justDone], mobile ? [] : carryIds);
  const shown = !mobile && part("home-tasks") === 3 ? 5 : TASK_MAX;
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
    >
      <div className="hm-mini-head">
        {/* 가져갈 것에 든 할 일이 있으면 겹치지 않는 나머지라는 뜻을 제목이 말해요. */}
        <h2 id="hm-tasks-heading">
          {mobile ? t("남은 할 일") : carried ? t("그 밖의 할 일") : t("할 일")}
          {(mobile || others.length > 0) && (
            <>
              {" "}
              <span className="hm-mini-count">{others.length}</span>
            </>
          )}
        </h2>
        <Link
          className="hm-more"
          to={`${base}/tasks${collaborative ? "?assignee=me" : ""}`}
        >
          {t("모두 보기")}
          {mobile && <Icon name="chevron-right" size={14} />}
        </Link>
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
      ) : mobile ? (
        <p className="hm-empty">{t("남은 할 일이 없어요.")}</p>
      ) : (
        <BlankSlot icon="check-circle">
          {carried
            ? t("남은 할 일은 모두 가져갈 것에 있어요.")
            : t("남은 할 일이 없어요.")}
        </BlankSlot>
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
  const events = reviewNotifications(data, user, researchId);
  const sent = sentReviews(
    data,
    researchId,
    user.id,
    events.filter((event) => !event.readAt),
  );

  return (
    <section
      className="hm-card workspace-paper hm-mini"
      aria-labelledby="hm-sent-heading"
    >
      <div className="hm-mini-head">
        <h2 id="hm-sent-heading">{t("교수님께 보낸 것")}</h2>
        {sent.length > 0 && (
          <Link className="hm-more" to={`${base}/meetings?type=review`}>
            {t("모두 보기")}
          </Link>
        )}
      </div>
      {sent.length ? (
        <ul className="hm-sent">
          {sent.slice(0, SENT_MAX).map((item) => (
            <SentRow
              key={item.request.id}
              item={item}
              answer={sentAnswer(data, item.request)}
              reply={homeReply(item, events)}
              fileName={
                data.rounds.find(
                  (round) =>
                    round.requestId === item.request.id && round.fileName,
                )?.fileName
              }
            />
          ))}
        </ul>
      ) : (
        <BlankSlot icon="send">
          {t("아직 교수님께 보낸 검토 요청이 없어요.")}
        </BlankSlot>
      )}
    </section>
  );
}

/** 보낸 것 한 건: 파일 그림 · 제목 · 보낸 날 · 결과, 그 아래 교수님이 남긴 말을 말풍선으로 */
function SentRow({
  item,
  answer,
  reply,
  fileName,
}: {
  item: SentItem;
  answer?: SentAnswer;
  reply?: ReviewNotification;
  fileName?: string;
}) {
  return (
    <li data-state={item.result}>
      <Link
        className="hm-sent-row"
        to={reply ? notificationHref(reply) : `/reviews/${item.request.id}`}
      >
        <span className="hm-sent-glyph">
          <FileGlyph
            fileName={fileName}
            kind={fileName ? undefined : "writing"}
          />
          {item.replies > 0 && (
            <span className="hm-sent-dot">
              <span className="sr-only">
                {t("읽지 않은 의견 {count}개", { count: item.replies })}
              </span>
            </span>
          )}
        </span>
        <span className="hm-sent-copy">
          <strong title={item.request.title}>{item.request.title}</strong>
          <small>
            {t("{date} 보냄", { date: shortDay(item.sentAt) })}
            {item.round > 1 && ` · ${t("{number}차", { number: item.round })}`}
          </small>
        </span>
        <span
          className="hm-row-end"
          data-tone={item.result === "changes" ? "again" : undefined}
        >
          {resultLabel(item)}
        </span>
        {answer && (
          <span className="hm-sent-answer">
            <span>{answer.text}</span>
            <small>
              {t("교수님")} · {shortDay(answer.at)}
            </small>
          </span>
        )}
      </Link>
    </li>
  );
}

const shortDay = (at: string) =>
  formatDate(kstDateKey(at), { month: "long", day: "numeric" });

/** 검토 결과 글자. 첫 원고의 1차만 ‘원고 확인 / 수정 의견 있음’입니다(responseLabelsFor와 같은 기준). */
function resultLabel(item: SentItem): string {
  const labels = responseLabelsFor(item.request, item.round);
  if (item.result === "changes") return labels.changes_requested;
  if (item.result === "confirmed") return labels.confirmed;
  return item.result === "partial" ? t("일부 검토함") : t("검토 전");
}

/** 휴대폰 홈의 짧은 상태: 안 본 답장이 있으면 답장 수, 없으면 검토 결과 */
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
