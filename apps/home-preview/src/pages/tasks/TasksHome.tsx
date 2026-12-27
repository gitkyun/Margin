import { t } from "@/lib/i18n";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AnimatePresence } from "motion/react";
import { toast } from "sonner";
import { Popover } from "radix-ui";
import { Button } from "@/components/ui/button";
import { Press } from "@/components/ui/press";
import { Chip } from "@/components/ui/chip";
import { CompactSelect } from "@/components/ui/compact-select";
import { Tabs } from "@/components/ui/tabs";
import { Icon } from "@/components/icons";
import { Hint } from "@/components/ui/hint";
import { part } from "@/parts/store";
import { EmptyState } from "@/components/common";
import { WeekStrip } from "@/components/home/WeekStrip";
import { type FilterGroup } from "@/components/FilterMenu";
import { toggleValue } from "@/lib/filter-params";
import {
  FeedbackRow,
  QuickTaskInput,
  TaskRow,
} from "@/components/tasks/TaskRow";
import { useTaskRowMotion } from "@/components/task-row-motion";
import { SearchInput } from "@/pages/student/shared";
import { useWorkspace } from "@/lib/workspace";
import {
  feedbackNeedingRevision,
  remainingFeedback,
} from "@/lib/feedback-progress";
import { useTaskCompletion } from "@/lib/use-task-completion";
import { useMediaQuery } from "@/lib/use-media-query";
import { seoulToday } from "@/lib/home-meeting";
import { friendlyError } from "@/lib/supabase";
import {
  doneToday,
  groupTasks,
  taskRecordId,
  taskSource,
} from "@/lib/task-groups";
import {
  feedbackLabels,
  priorityLabels,
  recordBase,
  type Feedback,
  type Task,
  type WorkspaceData,
} from "@/lib/domain";
import { ListMoreButton } from "@/components/ListMoreButton";
import { LIST_PAGE, pageGroups } from "@/lib/list-page";
import "@/components/tasks/tasks.css";
import { handleListKeys } from "@/lib/list-keys";
import { undoToast } from "@/lib/undo-toast";

/** 할 일 화면의 주간 띠는 고를 때만 펼쳐요(QA-16). 펼친 상태를 기억해요. */
export const TASKS_WEEK_KEY = "margin-tasks-week-strip";
export function readWeekStripOpen(): boolean {
  try {
    return localStorage.getItem(TASKS_WEEK_KEY) === "open";
  } catch {
    return false;
  }
}
function rememberWeekStripOpen(open: boolean) {
  try {
    if (open) localStorage.setItem(TASKS_WEEK_KEY, "open");
    else localStorage.removeItem(TASKS_WEEK_KEY);
  } catch {
    // 저장소를 못 쓰면 이번 화면에서만 유지해요.
  }
}

/** 피드백 탭의 기본 필터: 남은 피드백(시작 전·진행 중) */
const OPEN_FEEDBACK: Feedback["status"][] = ["unprocessed", "in_progress"];

/**
 * 전체 할 일 화면(IA v2 T1, 시안 A). 종이 한 장 위에 뒤로 화살표 · '할 일' · '+ 할 일 추가',
 * 밑줄 탭(모두 · 할 일 · 피드백, 숫자 없음)과 오른쪽 조용한 도구, 옆 창과 같은 문법의 묶음·행을 둡니다.
 */
export function TasksHome() {
  const { researchId = "" } = useParams();
  const { data, user, save, remove } = useWorkspace();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const requestedView = params.get("view");
  const view =
    requestedView === "feedback" ||
    requestedView === "tasks" ||
    requestedView === "all"
      ? requestedView
      : params.has("status")
        ? "tasks"
        : "all";
  const research = data.researches.find((item) => item.id === researchId);
  const feedback = data.feedback.filter(
    (item) => item.researchId === researchId && !item.archivedAt,
  );
  const [adding, setAdding] = useState(false);
  // `?new=task&feedback=`(01 §3.3): 할 일 보기에서 빠른 추가 줄을 열고, 그 피드백에 잇습니다.
  const [addFeedbackId, setAddFeedbackId] = useState<string | null>(null);
  const addFeedback = feedback.find((item) => item.id === addFeedbackId);
  useEffect(() => {
    if (params.get("new") !== "task") return;
    setAddFeedbackId(params.get("feedback"));
    setAdding(true);
    const next = new URLSearchParams(params);
    for (const key of ["new", "feedback"]) next.delete(key);
    next.delete("view");
    setParams(next, { replace: true });
  }, [params.get("new")]);

  function setParam(key: string, value: string | null) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  // 온 길이 있으면 그 화면으로, 주소로 바로 열었으면 홈으로. 이름도 실제로 가는 곳을 말해요.
  const historyState = window.history.state as { idx?: number } | null;
  const cameFrom =
    typeof historyState?.idx === "number" && historyState.idx > 0;
  function goBack() {
    if (cameFrom) navigate(-1);
    else navigate(`/r/${researchId}`);
  }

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
        feedbackIds: addFeedback ? [addFeedback.id] : [],
      } as Task);
      undoToast(t("할 일을 추가했어요."), () => remove("tasks", task.id));
    } catch (error) {
      toast.error(friendlyError(error));
      throw error;
    }
  }

  if (!research) return null;

  // 처음이라 아무것도 없으면 거르기 도구와 머리의 추가 단추를 빼고, 빈 자리의 단추 하나만 남깁니다.
  const firstTasks = !data.tasks.some((item) => item.researchId === researchId);
  const firstFeedback = !data.feedback.some(
    (item) => item.researchId === researchId,
  );
  const first =
    view === "feedback"
      ? firstFeedback
      : view === "tasks"
        ? firstTasks
        : firstTasks && firstFeedback;

  // 부분 시안 task-tools 3: 탭에 남은 개수를 함께 둡니다.
  const toolsLook = part("task-tools");
  const tabCounts =
    toolsLook === 3
      ? {
          tasks: data.tasks.filter(
            (task) =>
              task.researchId === researchId &&
              !task.archivedAt &&
              task.status !== "done",
          ).length,
          feedback: remainingFeedback(feedback, data).length,
        }
      : null;
  const tabs = (
    <Tabs
      label={t("할 일 보기")}
      value={view}
      onChange={(value) =>
        setParam("view", value === "all" && !params.has("status") ? null : value)
      }
      options={[
        {
          value: "all",
          label: t("모두"),
          count: tabCounts ? tabCounts.tasks + tabCounts.feedback : undefined,
        },
        { value: "tasks", label: t("할 일"), count: tabCounts?.tasks },
        { value: "feedback", label: t("피드백"), count: tabCounts?.feedback },
      ]}
    />
  );

  return (
    <div className="tasks-home">
      <Press className="student-back tasks-back" onClick={goBack}>
        <Icon name="arrow-left" size={16} />
        {cameFrom ? t("이전 화면") : t("홈")}
      </Press>
      <header className="tasks-head">
        <div className="tasks-head-title">
          <h1 className="page-title">
            {view === "feedback" ? t("피드백") : t("할 일")}
          </h1>
        </div>
        <div className="tasks-head-actions">
          {first ? null : view !== "feedback" ? (
            <Button fullWidth="mobile" onClick={() => setAdding(true)}>
              <Icon name="plus" size={17} />
              {t("할 일 추가")}
            </Button>
          ) : (
            <Button fullWidth="mobile" asChild>
              <Link to="?view=feedback&new=feedback">
                <Icon name="plus" size={17} />
                {t("피드백 추가")}
              </Link>
            </Button>
          )}
        </div>
      </header>
      {view !== "feedback" ? (
        <TaskList
          key={researchId}
          tabs={tabs}
          first={first}
          data={data}
          researchId={researchId}
          userId={user.id}
          ownerId={research.ownerId}
          includeFeedback={view === "all"}
          adding={adding}
          addNote={
            addFeedback
              ? t("‘{title}’ 피드백에 연결해요.", { title: addFeedback.title })
              : undefined
          }
          addFeedbackId={addFeedback?.id}
          onCloseAdd={() => {
            setAdding(false);
            setAddFeedbackId(null);
          }}
          onAdd={addTask}
          onStartAdd={() => setAdding(true)}
          params={params}
          setParam={setParam}
        />
      ) : (
        <FeedbackList
          tabs={tabs}
          first={first}
          data={data}
          feedback={feedback}
          researchId={researchId}
          params={params}
          setParam={setParam}
        />
      )}
    </div>
  );
}

function TaskList({
  tabs,
  first,
  data,
  researchId,
  userId,
  ownerId,
  includeFeedback,
  adding,
  addNote,
  addFeedbackId,
  onCloseAdd,
  onAdd,
  onStartAdd,
  params,
  setParam,
}: {
  tabs: ReactNode;
  /** 이 연구에 아직 기록이 하나도 없음 */
  first: boolean;
  data: WorkspaceData;
  researchId: string;
  userId: string;
  ownerId: string;
  includeFeedback: boolean;
  adding: boolean;
  /** 빠른 추가 줄 아래 한 줄 안내(이어 둘 피드백) */
  addNote?: string;
  addFeedbackId?: string;
  onCloseAdd(): void;
  onAdd(title: string): Promise<void>;
  onStartAdd(): void;
  params: URLSearchParams;
  setParam(key: string, value: string | null): void;
}) {
  const { save } = useWorkspace();
  const completion = useTaskCompletion(save);
  const rowMotion = useTaskRowMotion();
  const swipeable = useMediaQuery("(max-width: 767px)");
  const today = seoulToday();
  const status = params.get("status") ?? "active";
  const query = params.get("q") ?? "";
  const [searchOpen, setSearchOpen] = useState(Boolean(query));
  // 거르기는 [필터] 메뉴 하나에 모아요(QA-16). 아무것도 고르지 않으면 전체예요.
  const [priorities, setPriorities] = useState<string[]>([]);
  const [meetingIds, setMeetingIds] = useState<string[]>([]);
  // 홈 할 일 카드의 '모두 보기'는 ?assignee=me로 와요. 홈에서 센 것과 같은 범위(내 할 일 + 담당자 없음)로 시작합니다.
  const [scopes, setScopes] = useState<string[]>(() =>
    params.get("assignee") === "me" ? [userId, "unassigned"] : [],
  );
  // ?assignee=me는 처음 범위만 정해요. 읽은 뒤 주소에서 지워, 담당자 필터를 바꾸거나 지운 뒤 새로 고쳐도 되살아나지 않게 합니다.
  useEffect(() => {
    if (params.has("assignee")) setParam("assignee", null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.toString()]);
  const [day, setDay] = useState<string | null>(null);
  const [weekOpen, setWeekOpen] = useState(readWeekStripOpen);
  const finishedLook = part("finished");
  const toolsLook = part("task-tools");
  // 부분 시안 finished 1: 오늘 끝낸 할 일을 처음부터 펼쳐 둡니다.
  const [showDone, setShowDone] = useState(finishedLook === 1);
  // 할 일이 아주 많으면 50줄씩 그려요(09-states C19, QA-63).
  const [limit, setLimit] = useState(LIST_PAGE);
  const members = data.members.filter(
    (member) => member.researchId === researchId && member.status === "active",
  );
  const collaborative = members.some((member) => member.userId !== ownerId);
  const meetings = data.meetings.filter(
    (meeting) =>
      meeting.researchId === researchId &&
      !meeting.archivedAt &&
      meeting.status !== "cancelled",
  );
  const feedback = data.feedback.filter(
    (item) => item.researchId === researchId && !item.archivedAt,
  );
  const sharedQuery = query.trim().toLowerCase();
  const visibleFeedback =
    includeFeedback &&
    status === "active" &&
    !priorities.length &&
    !scopes.length &&
    !day
      ? remainingFeedback(feedback, data).filter(
          (item) =>
            !item.archivedAt &&
            (!meetingIds.length ||
              (!!item.meetingId && meetingIds.includes(item.meetingId))) &&
            (!sharedQuery ||
              `${item.title} ${item.body}`.toLowerCase().includes(sharedQuery)),
        )
      : [];
  const dayMeeting = day
    ? meetings.some((meeting) => meeting.date === day)
    : false;

  const base = data.tasks.filter(
    (task) =>
      task.researchId === researchId &&
      (status === "archived" ? !!task.archivedAt : !task.archivedAt),
  );
  const filtered = base
    .filter(
      (task) =>
        !query ||
        `${task.title} ${task.description}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .filter((task) => !priorities.length || priorities.includes(task.priority))
    .filter((task) => {
      if (!meetingIds.length) return true;
      const recordId = taskRecordId(task, feedback, meetings);
      return meetingIds.some((id) =>
        id === "direct" ? !recordId : recordId === id,
      );
    })
    .filter(
      (task) =>
        !collaborative ||
        !scopes.length ||
        scopes.some((value) =>
          value === "unassigned" ? !task.assigneeId : task.assigneeId === value,
        ),
    )
    .filter((task) => !day || task.dueDate === day);
  // 체크한 줄은 되돌리기 시간 동안 자리에 남깁니다(지금 할 일 화면과 같음).
  const lingering = (task: Task) =>
    completion.held.has(task.id) || completion.recent.has(task.id);
  const shown = filtered.filter((task) =>
    status === "active"
      ? task.status !== "done" || lingering(task)
      : status === "done"
        ? task.status === "done"
        : true,
  );
  const groups = groupTasks(shown, today);
  const page = pageGroups(groups, (group) => group.tasks, limit);
  const finishedToday =
    status === "active"
      ? doneToday(filtered, today).filter((task) => !lingering(task))
      : [];
  const source = useMemo(
    () => (task: Task) => taskSource(task, feedback, meetings, data),
    [feedback, meetings, data],
  );
  const filtering =
    !!query ||
    !!priorities.length ||
    !!meetingIds.length ||
    !!scopes.length ||
    !!day;
  const activeFilterCount =
    priorities.length + meetingIds.length + scopes.length + (day ? 1 : 0);
  function clearFilters() {
    setPriorities([]);
    setMeetingIds([]);
    setScopes([]);
    setDay(null);
    setParam("q", null);
  }
  const filterGroups: FilterGroup[] = [
    {
      key: "priority",
      label: t("우선순위"),
      options: Object.entries(priorityLabels).map(([value, label]) => ({
        value,
        label,
      })),
      selected: priorities,
      onChange: setPriorities,
    },
    {
      key: "record",
      label: t("기록"),
      options: [
        { value: "direct", label: t("직접 추가") },
        ...meetings.map((meeting) => ({
          value: meeting.id,
          label: meeting.title,
        })),
      ],
      selected: meetingIds,
      onChange: setMeetingIds,
    },
    ...(collaborative
      ? [
          {
            key: "assignee",
            label: t("담당자"),
            options: [
              { value: userId, label: t("내 할 일") },
              { value: "unassigned", label: t("담당자 없음") },
              ...members
                .filter((member) => member.userId !== userId)
                .map((member) => ({
                  value: member.userId,
                  label: member.name || member.email,
                })),
            ],
            selected: scopes,
            onChange: setScopes,
          },
        ]
      : []),
  ];
  const activeFilterChips = filterGroups.flatMap((group) =>
    group.selected.map((value) => ({
      group,
      value,
      label:
        group.options.find((option) => option.value === value)?.label ?? value,
    })),
  );
  function toggleWeek() {
    const next = !weekOpen;
    setWeekOpen(next);
    rememberWeekStripOpen(next);
  }
  const searchVisible = searchOpen || Boolean(query);
  function toggleSearch() {
    if (searchVisible) {
      setSearchOpen(false);
      if (query) setParam("q", null);
    } else {
      setSearchOpen(true);
    }
  }
  // '모두 끝냈어요'는 실제로 끝낸 할 일이 있을 때만 말합니다(보관만 했다면 '남은 할 일이 없어요').
  const finishedAny = data.tasks.some(
    (task) => task.researchId === researchId && task.status === "done",
  );

  return (
    <>
      <div className="tasks-tabs-bar">
        {tabs}
        {!first && <div className="tasks-tools">
          <CompactSelect
            className="tasks-quiet-select"
            label={t("할 일 상태")}
            value={status}
            onChange={(value) =>
              setParam("status", value === "active" ? null : value)
            }
            options={[
              { value: "active", label: t("남은 할 일") },
              { value: "done", label: t("완료") },
              { value: "all", label: t("전체") },
              { value: "archived", label: t("보관함") },
            ]}
          />
          <TasksFilterPopover
            iconOnly={toolsLook === 1}
            groups={filterGroups}
            onClear={() => {
              setPriorities([]);
              setMeetingIds([]);
              setScopes([]);
            }}
          />
          <ToolHint on={toolsLook === 1} label={t("주간 달력")}>
            <Button
              variant="ghost"
              size={toolsLook === 1 ? "icon-sm" : "sm"}
              className={weekOpen ? "tasks-tool-btn is-active" : "tasks-tool-btn"}
              aria-expanded={weekOpen}
              aria-controls="tasks-week-strip"
              onClick={toggleWeek}
            >
              <Icon name="calendar" size={16} />
              {toolsLook === 1 ? (
                <span className="sr-only">{t("주간 달력")}</span>
              ) : (
                t("주간 달력")
              )}
            </Button>
          </ToolHint>
          <ToolHint on={toolsLook === 1} label={t("할 일에서 찾기")}>
            <Button
              variant="ghost"
              size="icon-sm"
              className={
                searchVisible ? "tasks-tool-btn is-active" : "tasks-tool-btn"
              }
              aria-label={t("할 일에서 찾기")}
              aria-expanded={searchVisible}
              onClick={toggleSearch}
            >
              <Icon name="search" size={16} />
            </Button>
          </ToolHint>
        </div>}
      </div>
      {activeFilterChips.length > 0 && (
        <div className="tasks-active-filters">
          {activeFilterChips.map(({ group, value, label }) => (
            <Chip
              key={`${group.key}-${value}`}
              size="sm"
              selected
              onRemove={() =>
                group.onChange(group.selected.filter((item) => item !== value))
              }
            >
              {label}
            </Chip>
          ))}
        </div>
      )}
      {searchVisible && (
        <div className="tasks-search-bar">
          <SearchInput
            value={query}
            onChange={(value) => setParam("q", value || null)}
            placeholder={t("할 일에서 찾기")}
          />
        </div>
      )}
      <div id="tasks-week-strip" className="tasks-week" hidden={!weekOpen}>
        {weekOpen && (
          <WeekStrip
            data={data}
            researchId={researchId}
            filterDay={day}
            onFilterDay={setDay}
          />
        )}
      </div>
      {day && (
        <p className="tasks-day-filter" role="status">
          {t("기한이 {month}월 {day}일인 할 일", {
            month: Number(day.slice(5, 7)),
            day: Number(day.slice(8, 10)),
          })}
          {dayMeeting && ` ${t("이날 미팅이 있어요.")}`}{" "}
          <Button variant="link" size="sm" onClick={() => setDay(null)}>
            {t("날짜 풀기")}
          </Button>
        </p>
      )}
      {adding && (
        <QuickTaskInput
          onAdd={onAdd}
          onClose={onCloseAdd}
          note={addNote}
          details={{ researchId, feedbackId: addFeedbackId }}
        />
      )}
      {groups.length || visibleFeedback.length ? (
        <div className="tasks-groups" onKeyDown={handleListKeys}>
          {page.groups.map(({ group, items }) => (
            <section
              key={group.key}
              className="tasks-group"
              aria-labelledby={`tasks-group-${group.key}`}
            >
              <h2 id={`tasks-group-${group.key}`}>
                {group.label}
                <span>{group.tasks.length}</span>
              </h2>
              <AnimatePresence initial={false}>
                {items.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    today={today}
                    source={source(task)}
                    completion={completion}
                    rowMotion={rowMotion}
                    swipeable={swipeable}
                    wide
                  />
                ))}
              </AnimatePresence>
            </section>
          ))}
          <ListMoreButton
            hidden={page.hidden}
            onMore={() => setLimit((value) => value + LIST_PAGE)}
          />
          {visibleFeedback.length > 0 && (
            <section className="tasks-group" aria-labelledby="work-feedback">
              <h2 id="work-feedback">
                {t("피드백")}
                <span>{visibleFeedback.length}</span>
              </h2>
              {visibleFeedback.map((item) => (
                <FeedbackRow key={item.id} data={data} feedback={item} wide />
              ))}
            </section>
          )}
        </div>
      ) : (
        <EmptyState
          icon="tasks"
          character={
            filtering || status !== "active"
              ? undefined
              : first
                ? "curious"
                : "sleep"
          }
          title={
            filtering
              ? query && activeFilterCount === 0
                ? t("‘{query}’에 맞는 것이 없어요.", { query })
                : t("조건에 맞는 할 일이 없어요.")
              : status === "archived"
                ? t("보관한 할 일이 없어요.")
                : first
                  ? t("아직 할 일이 없어요.")
                  : status === "done"
                    ? t("끝낸 할 일이 없어요.")
                    : finishedAny
                      ? t("할 일을 모두 끝냈어요.")
                      : t("남은 할 일이 없어요.")
          }
          action={
            filtering ? (
              <Button size="sm" variant="outline" onClick={clearFilters}>
                {query && activeFilterCount === 0
                  ? t("검색어 지우기")
                  : t("필터 해제")}
              </Button>
            ) : first && !adding ? (
              <Button onClick={onStartAdd}>
                <Icon name="plus" size={17} />
                {t("할 일 추가")}
              </Button>
            ) : undefined
          }
        />
      )}
      {finishedToday.length > 0 && (
        <section className="tasks-group tasks-finished">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="tasks-finished-toggle"
            aria-expanded={showDone}
            onClick={() => setShowDone(!showDone)}
          >
            <Icon
              name={showDone ? "chevron-down" : "chevron-right"}
              size={16}
            />
            {finishedLook === 2 || finishedLook === 3 ? (
              <>
                {t("오늘 끝냄")}
                <span className="tasks-finished-count">{finishedToday.length}</span>
              </>
            ) : (
              t("오늘 끝낸 할 일 {count}개", { count: finishedToday.length })
            )}
          </Button>
          {showDone &&
            finishedToday.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                today={today}
                source={source(task)}
                completion={completion}
                rowMotion={rowMotion}
                wide
              />
            ))}
        </section>
      )}
    </>
  );
}

/** 탭 줄 오른쪽의 32px 조용한 필터 팝오버(우선순위 · 기록 · 담당자). */
/** 부분 시안 task-tools 1: 아이콘만 남긴 도구에 올리면 이름을 보여 줍니다. */
function ToolHint({
  on,
  label,
  children,
}: {
  on: boolean;
  label: string;
  children: ReactNode;
}) {
  return on ? <Hint label={label}>{children}</Hint> : <>{children}</>;
}

function TasksFilterPopover({
  groups,
  onClear,
  iconOnly = false,
}: {
  groups: readonly FilterGroup[];
  onClear(): void;
  iconOnly?: boolean;
}) {
  const total = groups.reduce((sum, group) => sum + group.selected.length, 0);
  return (
    <Popover.Root>
      <ToolHint on={iconOnly} label={t("필터")}>
        <Popover.Trigger asChild>
          <Button
            variant="ghost"
            size={iconOnly ? "icon-sm" : "sm"}
            className={total > 0 ? "tasks-tool-btn is-active" : "tasks-tool-btn"}
            aria-label={
              total ? t("필터, {count}개 선택함", { count: total }) : t("필터")
            }
          >
            <Icon name="filter" variant={total > 0 ? "fill" : "line"} size={15} />
            {!iconOnly && t("필터")}
            {total > 0 && <span className="tasks-filter-count">{total}</span>}
          </Button>
        </Popover.Trigger>
      </ToolHint>
      <Popover.Portal>
        <Popover.Content
          className="tasks-filter-popover"
          align="end"
          sideOffset={8}
          collisionPadding={16}
        >
          {groups.map((group) => (
            <fieldset key={group.key} className="tasks-filter-group">
              <legend>{group.label}</legend>
              <div className="tasks-filter-options">
                {group.options.map((option) => {
                  const selected = group.selected.includes(option.value);
                  return (
                    <Chip
                      key={option.value}
                      size="sm"
                      selected={selected}
                      onSelectedChange={() =>
                        group.onChange(toggleValue(group.selected, option.value))
                      }
                    >
                      {option.label}
                    </Chip>
                  );
                })}
              </div>
            </fieldset>
          ))}
          <div className="tasks-filter-footer">
            <Button
              variant="ghost"
              size="sm"
              disabled={!total}
              onClick={onClear}
            >
              {t("모두 지우기")}
            </Button>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

const FEEDBACK_STATUSES = Object.keys(feedbackLabels) as Feedback["status"][];

function FeedbackList({
  tabs,
  first,
  data,
  feedback,
  researchId,
  params,
  setParam,
}: {
  tabs: ReactNode;
  /** 이 연구에 아직 피드백이 하나도 없음 */
  first: boolean;
  data: WorkspaceData;
  feedback: Feedback[];
  researchId: string;
  params: URLSearchParams;
  setParam(key: string, value: string | null): void;
}) {
  const query = params.get("q") ?? "";
  const [searchOpen, setSearchOpen] = useState(Boolean(query));
  const raw = params.get("fstatus");
  const archived = raw === "archived";
  const statuses: Feedback["status"][] = raw
    ? (raw
        .split(",")
        .filter((value) =>
          (FEEDBACK_STATUSES as string[]).includes(value),
        ) as Feedback["status"][])
    : OPEN_FEEDBACK;
  const [meetingId, setMeetingId] = useState("all");
  const revise = feedbackNeedingRevision(feedback, data);
  const list = (
    archived
      ? data.feedback.filter(
          (item) => item.researchId === researchId && !!item.archivedAt,
        )
      : feedback.filter(
          (item) =>
            statuses.includes(item.status) ||
            // 교수가 '추가 수정 필요'로 돌려보낸 '수정 결과 있음' 피드백은 진행 중과 함께 보여요(QA-03).
            (item.status === "recorded" &&
              statuses.includes("in_progress") &&
              revise.has(item.id)),
        )
  )
    .filter((item) => meetingId === "all" || item.meetingId === meetingId)
    .filter(
      (item) =>
        !query ||
        `${item.title} ${item.body}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    );
  const meetings = data.meetings
    .filter((meeting) => meeting.researchId === researchId)
    .sort((a, b) =>
      `${b.date ?? ""}${b.createdAt}`.localeCompare(
        `${a.date ?? ""}${a.createdAt}`,
      ),
    );
  const groups = [
    ...meetings
      .map((meeting) => ({
        key: meeting.id,
        label: meeting.title,
        items: list.filter((item) => item.meetingId === meeting.id),
      }))
      .filter((group) => group.items.length),
    {
      key: "none",
      label: t("기록 없이 추가한 피드백"),
      items: list.filter(
        (item) =>
          !item.meetingId ||
          !meetings.some((meeting) => meeting.id === item.meetingId),
      ),
    },
  ].filter((group) => group.items.length);

  const scopeValue = archived
    ? "archived"
    : !raw ||
        (statuses.length === OPEN_FEEDBACK.length &&
          OPEN_FEEDBACK.every((item) => statuses.includes(item)))
      ? "open"
      : statuses.length === FEEDBACK_STATUSES.length
        ? "all"
        : statuses.length === 1
          ? statuses[0]
          : "open";

  function onScopeChange(value: string) {
    if (value === "open") setParam("fstatus", null);
    else if (value === "all") setParam("fstatus", FEEDBACK_STATUSES.join(","));
    else setParam("fstatus", value);
  }

  const searchVisible = searchOpen || Boolean(query);
  function toggleSearch() {
    if (searchVisible) {
      setSearchOpen(false);
      if (query) setParam("q", null);
    } else {
      setSearchOpen(true);
    }
  }

  return (
    <>
      <div className="tasks-tabs-bar">
        {tabs}
        {!first && <div className="tasks-tools tasks-feedback-tools">
          <CompactSelect
            className="tasks-quiet-select"
            label={t("피드백 상태")}
            value={scopeValue}
            onChange={onScopeChange}
            options={[
              { value: "open", label: t("남은 피드백") },
              { value: "all", label: t("전체") },
              ...FEEDBACK_STATUSES.map((value) => ({
                value,
                label: feedbackLabels[value],
              })),
              { value: "archived", label: t("보관함") },
            ]}
          />
          <CompactSelect
            className="tasks-quiet-select tasks-record-select"
            label={t("기록")}
            value={meetingId}
            onChange={setMeetingId}
            options={[
              { value: "all", label: t("모든 기록") },
              ...meetings.map((meeting) => ({
                value: meeting.id,
                label: meeting.title,
              })),
            ]}
          />
          <Button
            variant="ghost"
            size="icon-sm"
            className={
              searchVisible ? "tasks-tool-btn is-active" : "tasks-tool-btn"
            }
            aria-label={t("피드백에서 찾기")}
            aria-expanded={searchVisible}
            onClick={toggleSearch}
          >
            <Icon name="search" size={16} />
          </Button>
        </div>}
      </div>
      {searchVisible && (
        <div className="tasks-search-bar">
          <SearchInput
            value={query}
            onChange={(value) => setParam("q", value || null)}
            placeholder={t("피드백에서 찾기")}
          />
        </div>
      )}
      {groups.length ? (
        <div className="tasks-groups" onKeyDown={handleListKeys}>
          {groups.map((group) => (
            <section
              key={group.key}
              className="tasks-group"
              aria-labelledby={`feedback-group-${group.key}`}
            >
              <h2 id={`feedback-group-${group.key}`}>
                {group.label}
                <span>{group.items.length}</span>
              </h2>
              {group.items.map((item) => (
                <FeedbackRow
                  key={item.id}
                  data={data}
                  feedback={item}
                  showMeeting={false}
                  wide
                />
              ))}
            </section>
          ))}
        </div>
      ) : (
        <EmptyState
          icon="feedback"
          character={
            first
              ? "curious"
              : scopeValue === "open" && !query && meetingId === "all"
                ? "sleep"
                : undefined
          }
          title={
            first
              ? t("아직 피드백이 없어요.")
              : query || meetingId !== "all"
                ? t("조건에 맞는 피드백이 없어요.")
                : scopeValue === "open"
                  ? t("남은 피드백이 없어요.")
                  : t("여기에 해당하는 피드백이 없어요.")
          }
          action={
            first ? (
              <Button asChild>
                <Link to="?view=feedback&new=feedback">
                  <Icon name="plus" size={17} />
                  {t("피드백 추가")}
                </Link>
              </Button>
            ) : query || meetingId !== "all" ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setParam("q", null);
                  setMeetingId("all");
                }}
              >
                {t("필터 해제")}
              </Button>
            ) : undefined
          }
        />
      )}
    </>
  );
}
