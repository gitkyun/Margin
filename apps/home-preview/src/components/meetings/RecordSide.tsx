import { t } from "@/lib/i18n";
import { useId, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTaskCompletion } from "@/lib/use-task-completion";
import { FeedbackStory, StoryTask } from "@/components/feedback/FeedbackStory";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icons";
import { usePaper } from "@/components/margin/Paper";
import { RecordSource } from "@/components/margin/RecordSource";
import "@/components/margin/prepare-paper.css";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { QuickTaskInput } from "@/components/tasks/TaskRow";
import { ResponseStatus } from "@/pages/reviews/helpers";
import { useWorkspace } from "@/lib/workspace";
import { friendlyError } from "@/lib/supabase";
import { carriedTasks, recordItems } from "@/lib/record-view";
import {
  feedbackLabels,
  formatDate,
  recordBase,
  type Feedback,
  type Meeting,
  type Task,
  type WorkspaceData,
} from "@/lib/domain";
import { DETAIL_STATE, detailSearch } from "@/lib/item-detail";
import "@/components/log/log.css";
import "./record-side.css";
import { markKindLabel, type MarkKind } from "@/lib/mark-kinds";

/** 오른쪽 열 형광펜 줄 하나(메모) */
export interface SideMark {
  start: number;
  end: number;
  kind: MarkKind;
  /** 칠한 글(줄이 길면 화면에서 두 줄로 자름) */
  text: string;
}
import { SummaryBody, type Organize } from "./OrganizeParts";
import { undoToast } from "@/lib/undo-toast";
import { Avatar } from "@/components/ui/avatar";

const FOLD_KEY = "margin-record-side-folded";

/** 저장된 접힘 값을 읽어요. 깨진 값(null·숫자·배열·잘못된 JSON)이면 빈 값으로 시작해요. */
export function parseFolded(raw: string | null): Record<string, boolean> {
  let value: unknown;
  try {
    value = JSON.parse(raw ?? "{}");
  } catch {
    return {};
  }
  if (typeof value !== "object" || value === null || Array.isArray(value))
    return {};
  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, boolean] => typeof entry[1] === "boolean",
    ),
  );
}

function readFolded(): Record<string, boolean> {
  try {
    return parseFolded(localStorage.getItem(FOLD_KEY));
  } catch {
    // 저장소를 못 쓰는 브라우저(비공개 모드 등)는 기본값으로 둬요.
    return {};
  }
}

/** 구획 머리를 누르면 접힙니다. 접힘은 이 브라우저에 기억합니다(04 §5.4). */
function Fold({
  id,
  title,
  defaultOpen = true,
  children,
}: {
  id: string;
  title: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(() => {
    const saved = readFolded()[id];
    return saved === undefined ? defaultOpen : !saved;
  });
  return (
    // 좁은 폭에서는 위의 구역 단추가 여닫으므로(record-side.css) 접힌 몸통도 그려 두고 모양으로 숨깁니다.
    <section
      className="record-side-section"
      data-part={id}
      data-folded={open ? undefined : ""}
    >
      <button
        type="button"
        className="record-side-head"
        aria-expanded={open}
        onClick={() => {
          const next = !open;
          setOpen(next);
          try {
            localStorage.setItem(
              FOLD_KEY,
              JSON.stringify({ ...readFolded(), [id]: !next }),
            );
          } catch {
            // 기억하지 못해도 이번 화면에서는 접힙니다.
          }
        }}
      >
        <Icon name={open ? "chevron-down" : "chevron-right"} size={14} />
        {title}
      </button>
      <div className="record-side-body">{children}</div>
    </section>
  );
}

function latestResponse(data: WorkspaceData, feedbackId: string) {
  const results = data.results
    .filter((result) => result.feedbackIds.includes(feedbackId))
    .map((result) => result.id);
  const items = data.reviewItems.filter(
    (item) => item.resultId !== null && results.includes(item.resultId),
  );
  const round = data.rounds
    .filter((item) => items.some((reviewItem) => reviewItem.id === item.itemId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  return round
    ? data.responses
        .filter((item) => item.roundId === round.id)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]
    : undefined;
}

export async function createTask(
  save: ReturnType<typeof useWorkspace>["save"],
  remove: ReturnType<typeof useWorkspace>["remove"],
  researchId: string,
  title: string,
  link: { feedbackIds?: string[]; sourceRecordId?: string },
) {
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
      feedbackIds: link.feedbackIds ?? [],
      ...(link.sourceRecordId ? { sourceRecordId: link.sourceRecordId } : {}),
    } as Task);
    undoToast(t("할 일을 추가했어요."), () => remove("tasks", task.id));
  } catch (error) {
    toast.error(friendlyError(error));
    throw error;
  }
}

/**
 * 기록됨 모드의 오른쪽 열(IA v2 04 §5.4): ① 요약 ② 피드백·할 일 ③ 결정 ④ 질문 ⑤ 준비한 것.
 * 요약은 아직 저장하지 않으므로(2b 단계) [정리하기]가 지금 연구 도우미 정리 창을 엽니다.
 */
export function RecordSide({
  meeting,
  paper,
  numbers,
  onPoint,
  pointed,
  memoText,
  onAddFeedback,
  onAddDecision,
  onAddQuestion,
  onShowPreparation,
  onShowOrganize,
  organize,
  marks = [],
  onPickMark,
  preparedOnly = false,
}: {
  meeting: Meeting;
  paper?: boolean;
  /** 원문 표시 번호(04 §5.3). 원문 위치를 찾은 항목만 */
  numbers?: ReadonlyMap<string, number>;
  /** 줄에 올리거나 초점이 가면 원문의 그 곳을 짚습니다. */
  onPoint?(id: string | null): void;
  pointed?: string | null;
  /** 지금 메모 칸의 글(저장 전 포함) */
  memoText: string;
  onAddFeedback(): void;
  onAddDecision(): void;
  onAddQuestion(): void;
  onShowPreparation(): void;
  /** 정리 탭(결정·질문 목록과 다음 미팅까지)으로 옮깁니다. */
  onShowOrganize(): void;
  /** 미팅 화면이 한 번 만든 정리 상태. 정리 탭의 AI 제안과 같은 것을 씁니다. */
  organize: Organize;
  /** 메모 형광펜(위치순). 색만으로 구분하지 않도록 종류 이름과 함께 보여요(02 §2, 6단계). */
  marks?: readonly SideMark[];
  /** 형광펜 줄을 누르면 메모의 그 자리를 골라 보여 줍니다. */
  onPickMark?(mark: SideMark): void;
  /** 아직 적은 것이 없을 때: 요약·피드백 없이 준비한 것만 보여 줍니다(N21). */
  preparedOnly?: boolean;
}) {
  const { data, save, remove } = useWorkspace();
  const navigate = useNavigate();
  const completion = useTaskCompletion(save);
  const items = recordItems(meeting, data);
  const [addingFor, setAddingFor] = useState<string | null>(null);
  const quickBox = useRef<HTMLElement>(null);
  const focusQuick = useRef(false);
  const written = meeting.recordType === "written";
  const researchId = meeting.researchId;
  const byFeedback = items.feedback.map((feedback) => ({
    feedback,
    tasks: items.tasks.filter((task) => task.feedbackIds.includes(feedback.id)),
  }));
  if (paper) {
    const order = (item: Feedback) => numbers?.get(item.id) ?? Infinity;
    byFeedback.sort((a, b) => order(a.feedback) - order(b.feedback));
  }
  const askQuestions = data.questions.filter(
    (question) =>
      meeting.questionIds.includes(question.id) &&
      question.status === "open" &&
      !question.archivedAt,
  );
  // 보관한 것은 준비 탭에서도 세지 않으므로 여기서도 뺍니다.
  const live = (ids: readonly string[], rows: { id: string; archivedAt?: string }[]) =>
    rows.filter((row) => ids.includes(row.id) && !row.archivedAt).length;
  const prepared = {
    tasks: live(meeting.taskIds, data.tasks),
    docs: live(meeting.versionIds, data.versions),
    questions: live(meeting.questionIds, data.questions),
  };
  const point = (id: string) => ({
    onMouseEnter: () => onPoint?.(id),
    onMouseLeave: () => onPoint?.(null),
    onFocus: () => onPoint?.(id),
    onBlur: () => onPoint?.(null),
  });
  const num = (id: string) => {
    const number = numbers?.get(id);
    return number ? (
      <span
        className="record-side-num"
        aria-label={t("원문 {number}번", { number })}
      >
        {number}
      </span>
    ) : null;
  };
  return (
    <aside
      className="record-side"
      aria-label={preparedOnly ? t("준비한 것") : t("요약과 할 일")}
    >
      {!preparedOnly && (
        <>
          <Fold id="summary" title={t("요약")}>
            <SummaryBody
              meeting={meeting}
              organize={organize}
              canRun={!!memoText.trim() || organize.hasMyRecording}
            />
          </Fold>
          <Fold
            id="work"
            title={
              <>
                {t("피드백")}
                <span className="record-side-count">
                  {t("남은 {left} / 전체 {total}", {
                    left: items.openFeedback,
                    total: items.feedback.length,
                  })}
                </span>
              </>
            }
          >
            {byFeedback.map(({ feedback, tasks }) => paper ? (
              <div key={feedback.id} className="record-side-group story-group"
                data-note-id={numbers?.has(feedback.id) ? feedback.id : undefined}
                data-pointed={pointed === feedback.id || undefined}
                {...point(feedback.id)}>
                <FeedbackStory feedback={feedback} number={numbers?.get(feedback.id)}
                  onOpen={() => navigate({ search: detailSearch(`feedback:${feedback.id}`) }, { state: DETAIL_STATE })}
                  onAdd={() => setAddingFor(feedback.id)}>
                  {tasks.some((task) => task.status !== "done") &&
                    tasks.filter((task) => task.status !== "done").map((task) => (
                      <StoryTask key={task.id} task={task} busy={completion.busy.has(task.id)}
                        toggle={() => void completion.toggle(task)}
                        open={() => navigate({ search: detailSearch(`task:${task.id}`) }, { state: DETAIL_STATE })} />
                    ))}
                </FeedbackStory>
                {addingFor === feedback.id && (
                  <div className="record-side-tasks">
                    <QuickTaskInput onClose={() => setAddingFor(null)}
                      onAdd={(title) => createTask(save, remove, researchId, title, { feedbackIds: [feedback.id] })} />
                  </div>
                )}
              </div>
            ) : (
              <FeedbackGroup
                key={feedback.id}
                number={num(feedback.id)}
                pointProps={point(feedback.id)}
                feedback={feedback}
                taskCount={tasks.length}
                response={latestResponse(data, feedback.id)}
                adding={addingFor === feedback.id}
                onAdd={() => setAddingFor(feedback.id)}
                onCloseAdd={() => setAddingFor(null)}
                onSubmit={(title) =>
                  createTask(save, remove, researchId, title, {
                    feedbackIds: [feedback.id],
                  })
                }
              />
            ))}
            {!items.feedback.length && (
              <p className="record-side-empty">{t("아직 피드백이 없어요.")}</p>
            )}
          </Fold>
          {/* D28: 기록 탭에서는 빠르게 더하기만 하고, 할 일·결정·질문 목록은 정리 탭 한 곳에 둡니다. */}
          <section
            ref={quickBox}
            className="record-side-quick"
            data-part="work"
            aria-label={t("빠른 추가")}
          >
            {addingFor === "record" && (
              <QuickTaskInput
                onAdd={(title) =>
                  createTask(save, remove, researchId, title, {
                    sourceRecordId: meeting.id,
                  })
                }
                onClose={() => setAddingFor(null)}
              />
            )}
            <div className="record-side-actions">
              <DropdownMenu>
                <DropdownMenuTrigger>
                  <Button size="sm" variant="outline">
                    <Icon name="plus" size={15} />
                    {t("추가")}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="start"
                  onCloseAutoFocus={(event) => {
                    // 할 일을 고르면 새로 열린 입력 칸에서 바로 적게 해요. 다른 것을 고르면 그 창이 초점을 받습니다.
                    if (!focusQuick.current) return;
                    focusQuick.current = false;
                    const field = quickBox.current?.querySelector("input");
                    if (!field) return;
                    event.preventDefault();
                    field.focus();
                  }}
                >
                  <DropdownMenuItem onSelect={onAddFeedback}>
                    {t("피드백 추가")}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() => {
                      focusQuick.current = true;
                      setAddingFor("record");
                    }}
                  >
                    {t("할 일 추가")}
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={onAddDecision}>
                    {t("결정 추가")}
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={onAddQuestion}>
                    {t("질문 추가")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Button size="sm" variant="ghost" onClick={onShowOrganize}>
                {t("정리에서 보기")}
              </Button>
            </div>
          </section>
          {marks.length > 0 && (
            <Fold
              id="marks"
              title={t("형광펜 {count}", { count: marks.length })}
              defaultOpen={marks.length <= 5}
            >
              {marks.map((mark) => (
                <button
                  key={`${mark.start}-${mark.end}`}
                  type="button"
                  className="record-side-line record-side-mark"
                  onClick={() => onPickMark?.(mark)}
                >
                  <strong>
                    <span
                      className="mark-swatch"
                      data-kind={mark.kind}
                      aria-hidden="true"
                    />
                    {markKindLabel(mark.kind)}
                  </strong>
                  <small>{mark.text}</small>
                </button>
              ))}
            </Fold>
          )}
        </>
      )}
      {!written && (
        <Fold
          id="prepared"
          title={t("준비한 것")}
          // 미팅 중에는 준비 탭으로 옮기지 않아도 목표와 물어볼 질문이 보이게 펼쳐 둡니다.
          defaultOpen={
            meeting.status === "preparing" || meeting.status === "recording"
          }
        >
          <p className="record-side-note">
            {meeting.goal || t("보여 줄 결과를 적지 않았어요.")}
          </p>
          {askQuestions.length > 0 && (
            <ul className="record-side-asks" aria-label={t("물어볼 질문")}>
              {askQuestions.map((question) => (
                <li key={question.id}>{question.text}</li>
              ))}
            </ul>
          )}
          <p className="record-side-note">
            {/* 아직 하지 않은 미팅을 지난 일처럼 적지 않아요. */}
            {meeting.status === "preparing"
              ? t(
                  "가져갈 할 일 {tasks}개 · 보여 줄 자료 {docs}개 · 질문 {questions}개",
                  prepared,
                )
              : t(
                  "가져간 할 일 {tasks}개 · 보여 준 자료 {docs}개 · 질문 {questions}개",
                  prepared,
                )}
          </p>
          <Button size="sm" variant="outline" onClick={onShowPreparation}>
            {t("준비 내용 보기")}
          </Button>
        </Fold>
      )}
    </aside>
  );
}

type PointProps = {
  onMouseEnter(): void;
  onMouseLeave(): void;
  onFocus(): void;
  onBlur(): void;
};

function FeedbackGroup({
  number,
  pointProps,
  feedback,
  taskCount,
  response,
  adding,
  onAdd,
  onCloseAdd,
  onSubmit,
}: {
  number: ReactNode;
  pointProps: PointProps;
  feedback: Feedback;
  /** 이 피드백에 이은 할 일 수. 할 일 목록은 정리 탭의 '다음 미팅까지'에 있어요. */
  taskCount: number;
  response?: { result: "confirmed" | "changes_requested" };
  adding: boolean;
  onAdd(): void;
  onCloseAdd(): void;
  onSubmit(title: string): Promise<void>;
}) {
  return (
    <div className="record-side-group">
      <div className="record-side-feedback">
        <Link
          className="record-side-line"
          to={{ search: detailSearch(`feedback:${feedback.id}`) }}
          state={DETAIL_STATE}
          {...pointProps}
        >
          <strong>
            {number}
            {feedback.title}
          </strong>
          <small>
            {feedbackLabels[feedback.status]}
            {taskCount > 0 &&
              ` · ${t("할 일 {count}개", { count: taskCount })}`}
          </small>
        </Link>
        {response && <ResponseStatus response={response} />}
        <Button
          size="icon-xs"
          variant="ghost"
          style={{
            minWidth: 28,
            minHeight: 28,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
          }}
          aria-label={t("{title}에 할 일 추가", { title: feedback.title })}
          onClick={onAdd}
        >
          <Icon name="plus" size={14} />
        </Button>
      </div>
      {adding && (
        <div className="record-side-tasks">
          <QuickTaskInput onAdd={onSubmit} onClose={onCloseAdd} />
        </div>
      )}
    </div>
  );
}

/**
 * 준비 모드의 오른쪽 열 "지난 기록에서"(IA v2 04 §4.2): 넘어온 할 일·열린 질문·직전 기록.
 * 가져가기는 복사하지 않고 이 미팅의 `taskIds`·`questionIds`에 id를 넣습니다(08 §4.5).
 */
function firstSentences(text: string) {
  const segmenter = new Intl.Segmenter(undefined, { granularity: "sentence" });
  let result = "";
  let count = 0;
  for (const { segment } of segmenter.segment(text)) {
    result += segment;
    if (segment.trim() && ++count === 2) break;
  }
  return result.trim();
}

export function PrepareSide({ meeting, notes }: { meeting: Meeting; notes?: ReactNode }) {
  const paper = usePaper();
  const { data, save } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const bringing = useRef(false);
  const regionId = useId();
  const carried = carriedTasks(meeting, data);
  const key = (m: Pick<Meeting, "date" | "time" | "createdAt">) =>
    m.date ? `${m.date}T${m.time ?? "00:00"}` : m.createdAt;
  const earlier = data.meetings
    .filter(
      (item) =>
        item.researchId === meeting.researchId &&
        item.id !== meeting.id &&
        !item.archivedAt &&
        item.status !== "cancelled" &&
        key(item) < key(meeting),
    )
    .sort((a, b) => key(b).localeCompare(key(a)));
  const earlierIds = new Set(earlier.map((item) => item.id));
  const openQuestions = data.questions.filter(
    (question) =>
      !question.archivedAt &&
      question.status === "open" &&
      !!question.meetingId &&
      earlierIds.has(question.meetingId) &&
      !meeting.questionIds.includes(question.id),
  );
  // 직전 기록은 끝난 기록(기록 완료·서면 피드백)에서 고릅니다. 준비 중인 미팅은 아직 기록이 아닙니다.
  const previous = earlier.find(
    (item) => item.status === "recorded" || item.recordType === "written",
  );
  const sourceOf = (task: Task) => {
    const feedback = data.feedback.find(
      (item) => task.feedbackIds.includes(item.id) && item.meetingId,
    );
    const id = task.sourceRecordId ?? feedback?.meetingId;
    return data.meetings.find((item) => item.id === id)?.title;
  };

  async function bring(patch: Partial<Meeting>, done: string) {
    // 저장이 끝나기 전에 또 누르면 먼저 가져온 것이 빠진 목록으로 덮어쓰게 돼요.
    if (bringing.current) return;
    bringing.current = true;
    setBusy(true);
    try {
      await save("meetings", { ...meeting, ...patch });
      toast.success(done);
    } catch (error) {
      toast.error(friendlyError(error));
    } finally {
      bringing.current = false;
      setBusy(false);
    }
  }

  if (!carried.length && !openQuestions.length && !previous && !notes) return null;

  // 접힌 줄에는 직전 기록의 첫 문장을 보여 줘요(시안 A). 메모가 없으면 회차 이름, 기록이 없으면 넘어온 개수.
  const memoFirst = previous?.memo
    ?.split("\n")
    .map((line) => line.trim())
    .find(Boolean);
  const memoLine = memoFirst?.match(/^.*?[.?!。](?=\s|$)/)?.[0] ?? memoFirst;
  const preview =
    memoLine ||
    previous?.title ||
    (carried.length
      ? t("넘어온 할 일 {count}개", { count: carried.length })
      : t("열린 질문 {count}개", { count: openQuestions.length }));

  const history = (
    <aside className="record-side" aria-label={t("지난 기록에서")}>
      <h2 className="record-side-title">{t("지난 기록에서")}</h2>
      {paper === "open" && notes}
      {previous && paper === "open" && (
        <Link className="past-note" to={`/r/${previous.researchId}/meetings/${previous.id}`}>
          <span className="note-reply">
            {previous.recordType === "written" && <Avatar name={t("교수님")} size={32} />}
            <span className="note-body">
              <span className="note-who">
                <b>{previous.recordType === "written" ? t("교수님") : previous.title}</b>
                <span className="note-date">
                  {previous.date && formatDate(previous.date, { month: "long", day: "numeric" })}
                </span>
              </span>
              {previous.memo && <span className="note-said">{firstSentences(previous.memo)}</span>}
              {previous.recordType === "written" && (
                <span className="past-note-title">{previous.title}</span>
              )}
            </span>
          </span>
        </Link>
      )}
      {previous && paper !== "open" && (
        <section className="record-side-section">
          <h3>{t("직전 기록")}</h3>
          <p className="record-side-line">
            <strong>{previous.title}</strong>
            <small>{formatDate(previous.date)}</small>
          </p>
          {previous.memo && (
            <p className="record-side-clamp previous-memo">
              {previous.memo}
            </p>
          )}
          <Button size="xs" variant="outline" asChild>
            <Link to={`/r/${previous.researchId}/meetings/${previous.id}`}>
              {t("기록 열기")}
            </Link>
          </Button>
        </section>
      )}
      {carried.length > 0 && (
        <section className="record-side-section">
          <div className="record-side-row-head">
            <h3>{t("넘어온 할 일 {count}개", { count: carried.length })}</h3>
            {carried.length > 1 && (
              <Button
                size="xs"
                variant="outline"
                disabled={busy}
                onClick={() =>
                  void bring(
                    {
                      taskIds: [
                        ...meeting.taskIds,
                        ...carried.map((task) => task.id),
                      ],
                    },
                    t("넘어온 할 일을 모두 가져갔어요."),
                  )
                }
              >
                {t("모두 가져가기")}
              </Button>
            )}
          </div>
          {carried.map((task) => (
            <div key={task.id} className="record-side-carry">
              <span className="record-side-line">
                <strong>{task.title}</strong>
                {sourceOf(task) && <small>{sourceOf(task)}</small>}
              </span>
              <Button
                size="xs"
                variant="ghost"
                disabled={busy}
                onClick={() =>
                  void bring(
                    { taskIds: [...meeting.taskIds, task.id] },
                    t("가져갔어요."),
                  )
                }
              >
                {t("가져가기")}
              </Button>
            </div>
          ))}
        </section>
      )}
      {openQuestions.length > 0 && (
        <section className="record-side-section">
          <h3>{t("열린 질문 {count}개", { count: openQuestions.length })}</h3>
          {openQuestions.map((question) => (
            <div key={question.id} className="record-side-carry">
              <span className="record-side-line">
                <strong>{question.text}</strong>
              </span>
              <Button
                size="xs"
                variant="ghost"
                disabled={busy}
                onClick={() =>
                  void bring(
                    { questionIds: [...meeting.questionIds, question.id] },
                    t("가져갔어요."),
                  )
                }
              >
                {t("가져가기")}
              </Button>
            </div>
          ))}
        </section>
      )}
      {paper !== "open" && notes}
    </aside>
  );

  return (
    <div
      className="record-side-slot prepare-history"
      data-open={open || undefined}
    >
      {/* 회색 면 막대(시안 A): 칠은 Montage 회색 단추(secondary)가 그리고, 마진 CSS는 배치만 정합니다. */}
      <Button
        type="button"
        variant="secondary"
        fullWidth
        className="record-side-fold"
        aria-controls={regionId}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Icon name="history" size={16} />
        {t("지난 기록에서")}
        <span className="history-preview">{preview}</span>
        <Icon name={open ? "chevron-up" : "chevron-down"} size={16} />
      </Button>
      <div className="record-side-slot-body" id={regionId}>
        {history}
      </div>
    </div>
  );
}
