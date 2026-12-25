import { PanelClose, PanelModeActions, PanelModeContext } from "@/components/margin-panel/PanelModeActions";
import { part } from "@/parts/store";
import { PanelToolbar } from "@/components/margin-panel/PanelToolbar";
import { t } from "@/lib/i18n";
import { useContext, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence } from "motion/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Press } from "@/components/ui/press";
import { Tabs } from "@/components/ui/tabs";
import { Icon } from "@/components/icons";
import { useTaskRowMotion } from "@/components/task-row-motion";
import { useWorkspace } from "@/lib/workspace";
import { useTaskCompletion } from "@/lib/use-task-completion";
import { remainingFeedback } from "@/lib/feedback-progress";
import { seoulToday } from "@/lib/home-meeting";
import { friendlyError } from "@/lib/supabase";
import { writingDocumentId } from "@/lib/side-panel";
import { groupTasks, taskSource, taskReviewExcerpt } from "@/lib/task-groups";
import { documentTasks } from "@/lib/doc-margin";
import { recordBase, type Task } from "@/lib/domain";
import { FeedbackRow, QuickTaskInput, TaskRow } from "./TaskRow";
import { undoToast } from "@/lib/undo-toast";
import "./tasks.css";

type PanelTab = "all" | "tasks" | "feedback";

/**
 * 할 일 창(IA v2 P2, 시안 A). 머리 아래 밑줄 탭(모두·할 일·피드백, 숫자 없음),
 * 기한 묶음과 피드백, 하단 고정 '할 일 전체 보기'를 둡니다.
 */
export function TasksPanel({
  researchId,
  onClose,
}: {
  researchId: string;
  onClose(): void;
}) {
  const { data, save, remove } = useWorkspace();
  const { pathname, search } = useLocation();
  const completion = useTaskCompletion(save);
  const rowMotion = useTaskRowMotion();
  const [tab, setTab] = useState<PanelTab>("all");
  const [adding, setAdding] = useState(false);
  // 가까운 할 일이 없으면 '그 뒤' 묶음을 펼쳐 둡니다. 기한 없는 할 일만 있을 때 창이 비어 보이지 않게 해요.
  const [laterToggled, setShowLater] = useState<boolean | null>(null);
  const today = seoulToday();
  const feedback = data.feedback.filter(
    (item) => item.researchId === researchId,
  );
  const activeFeedback = feedback.filter((item) => !item.archivedAt);
  const openFeedback = remainingFeedback(activeFeedback, data);
  const meetings = data.meetings.filter(
    (meeting) => meeting.researchId === researchId,
  );
  const open = data.tasks.filter(
    (task) =>
      task.researchId === researchId &&
      !task.archivedAt &&
      (task.status !== "done" ||
        completion.held.has(task.id) ||
        completion.recent.has(task.id)),
  );
  const documentId = writingDocumentId(pathname);
  const activeDocument = data.documents.find(
    (doc) => doc.researchId === researchId && doc.id === documentId && !doc.archivedAt,
  );
  const local = activeDocument ? documentTasks(open, activeDocument.id) : [];
  const feedbackQuery = new URLSearchParams(search);
  feedbackQuery.set("new", "feedback");
  const localIds = new Set(local.map((task) => task.id));
  const groups = groupTasks(open.filter((task) => !localIds.has(task.id)), today);
  const near = groups.filter((group) =>
    ["overdue", "today", "week"].includes(group.key),
  );
  // 크게 볼 때는 자리가 넉넉하니 처음부터 다 펼칩니다.
  const focus = useContext(PanelModeContext)?.mode === "focus";
  const showLater = laterToggled ?? (focus || near.length === 0);
  const later = groups
    .filter((group) => !["overdue", "today", "week"].includes(group.key))
    .flatMap((group) => group.tasks);

  async function add(title: string) {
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
        documentId: activeDocument?.id,
      } as Task);
      undoToast(t("할 일을 추가했어요."), () => remove("tasks", task.id));
    } catch (error) {
      toast.error(friendlyError(error));
      throw error;
    }
  }


  const row = (task: Task) => (
    <TaskRow
      key={task.id}
      task={task}
      today={today}
      source={taskSource(task, feedback, meetings, data)}
      excerpt={taskReviewExcerpt(task, data)}
      completion={completion}
      rowMotion={rowMotion}
    />
  );

  const showTasks = tab !== "feedback";
  const showFeedback = tab !== "tasks";
  const isEmpty =
    tab === "feedback"
      ? !openFeedback.length
      : tab === "tasks"
        ? !open.length
        : !open.length && !openFeedback.length;
  // 창을 크게 보면 할 일과 피드백을 나란히 둡니다(tasks.css의 폭 단계).
  const split = tab === "all" && open.length > 0 && openFeedback.length > 0;

  return (
    <section className="tasks-panel" aria-labelledby="tasks-panel-heading">
      <PanelToolbar
        head={
          <header className="tasks-panel-head panel-head">
            <h2 id="tasks-panel-heading">{t("할 일")}</h2>
            {/* 피드백을 보고 있을 때는 +도 피드백을 더해요. 탭이 저절로 바뀌지 않아요. */}
            {tab === "feedback" ? (
              <Button asChild variant="ghost" size="icon-sm">
                <Link to={`?${feedbackQuery}`} aria-label={t("피드백 추가")}>
                  <Icon name="plus" size={18} />
                </Link>
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t("할 일 추가")}
                onClick={() => setAdding(true)}
              >
                <Icon name="plus" size={18} />
              </Button>
            )}
            {part("panel-foot") === 2 && (
              <Link className="tasks-panel-head-all" to={`/r/${researchId}/tasks`}>
                {t("전체")}
              </Link>
            )}
            <PanelModeActions />
            <PanelClose label={t("할 일 창 닫기")} onClose={onClose} />
          </header>
        }
        tabs={
          <div className="tasks-panel-tabs">
            <Tabs
              label={t("할 일 보기")}
              value={tab}
              onChange={(value) => setTab(value as PanelTab)}
              options={[
                { value: "all", label: t("모두") },
                { value: "tasks", label: t("할 일") },
                { value: "feedback", label: t("피드백") },
              ]}
            />
          </div>
        }
      />
      <div className="tasks-panel-body" data-split={split || undefined}>
        {adding && (
          <QuickTaskInput
            onAdd={add}
            onClose={() => setAdding(false)}
            details={{ researchId, documentId: activeDocument?.id }}
          />
        )}
        <div className="tasks-panel-col">
        {showTasks && activeDocument && (
          <section className="tasks-group">
            <h3 className="tasks-panel-group">
              {t("이 원고의 할 일")}
              <span>{local.length}</span>
            </h3>
            <Link className="item-detail-link" to={`?${feedbackQuery}`}>
              <Icon name="plus" size={14} />
              {t("피드백 추가")}
            </Link>
            {local.length ? (
              <AnimatePresence initial={false}>{local.map(row)}</AnimatePresence>
            ) : (
              <p className="item-detail-empty">
                {t("이 원고에 연결된 할 일이 없어요.")}
              </p>
            )}
          </section>
        )}
        {showTasks &&
          near.map((group) => (
            <section key={group.key} className="tasks-group">
              <h3 className="tasks-panel-group">
                {group.label}
                <span>{group.tasks.length}</span>
              </h3>
              <AnimatePresence initial={false}>
                {group.tasks.map(row)}
              </AnimatePresence>
            </section>
          ))}
        {showTasks && later.length > 0 && (
          <section className="tasks-group">
            <Press
              className="tasks-panel-group tasks-panel-fold"
              aria-expanded={showLater}
              onClick={() => setShowLater(!showLater)}
            >
              {t("그 뒤 {count}개", { count: later.length })}
              <Icon name={showLater ? "chevron-up" : "chevron-down"} size={16} />
            </Press>
            {showLater && (
              <AnimatePresence initial={false}>{later.map(row)}</AnimatePresence>
            )}
          </section>
        )}
        </div>
        {showFeedback && openFeedback.length > 0 && (
          <section className="tasks-group tasks-panel-col">
            {tab === "all" && (
              <h3 className="tasks-panel-group">
                {t("피드백")}
                <span>{openFeedback.length}</span>
              </h3>
            )}
            {openFeedback.map((item) => (
              <FeedbackRow key={item.id} data={data} feedback={item} />
            ))}
          </section>
        )}
        {isEmpty && (
          <div className="panel-empty">
            <Icon
              name={tab === "feedback" ? "feedback" : "tasks"}
              size={20}
              variant={tab === "feedback" ? "line" : "fill"}
            />
            <p>
              {tab === "feedback"
                ? t("남은 피드백이 없어요.")
                : t("남은 할 일이 없어요.")}
            </p>
          </div>
        )}
      </div>
      <footer className="tasks-panel-foot">
        <Link className="tasks-panel-all" to={`/r/${researchId}/tasks`}>
          {part("panel-foot") === 3 ? (
            <span>
              {t("남은 할 일 {count}개", { count: open.filter((task) => task.status !== "done").length })}
              {" · "}
              <span className="tasks-panel-all-count">{t("전체 보기")}</span>
            </span>
          ) : (
            <span>{t("할 일 전체 보기")}</span>
          )}
        </Link>
      </footer>
    </section>
  );
}
