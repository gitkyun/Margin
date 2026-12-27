import { DialogBody } from "@/components/ui/dialog";
import { RecordList } from "@/components/meetings/RecordList";
import { NextMeetingPreview } from "@/components/meetings/NextMeetingPreview";
import { ReviewPreview } from "@/components/meetings/ReviewPreview";
import { RecordListToggle } from "@/components/meetings/RecordListToggle";
import { RecordHeader } from "@/components/meetings/RecordHeader";
import { PrepareSide, RecordSide } from "@/components/meetings/RecordSide";
import { Baseline, usePaper } from "@/components/margin/Paper";
import { feedbackHistory } from "@/components/feedback/history";
import { RecordSource } from "@/components/margin/RecordSource";
import { useNoteAlignment } from "@/components/margin/useNoteAlignment";
import { NoteMark, TaskNotes, taskNotes } from "@/components/feedback/TaskNotes";
import "@/components/margin/meeting-paper.css";
import { NextPlan } from "@/components/meetings/NextPlan";
import { OutcomeRow } from "@/components/meetings/OutcomeRow";
import { ReadyBar } from "@/components/meetings/ReadyBar";
import { organizePending, useOrganize } from "@/components/meetings/OrganizeParts";
import { WrittenFeedbackDialog } from "@/components/meetings/WrittenFeedbackDialog";
import {
  initialMeetingTab,
  recordItems,
  recordMode,
  tabFromUrl,
  type MeetingTab,
} from "@/lib/record-view";
import { readImportFile } from "@/lib/import-file";
import {
  memoPieces,
  sourceAnchors,
  taskFromSameQuote,
  type MemoPiece,
} from "@/lib/source-anchors";
import { useOpenDetail } from "@/lib/item-detail";
import { relocateMarks } from "@/lib/memo-marks";
import {
  MARK_LIMIT,
  addMark,
  kindAt,
  overlapsMark,
  removeMarks,
  validMarks,
} from "@/lib/recording-marks";
import { useOptionalRecorder } from "@/components/recording/RecordingProvider";
import { t } from "@/lib/i18n";
import { nextCadenceDate, readCadence } from "@/lib/recurrence";
import { readMarkKind, type MarkKind } from "@/lib/mark-kinds";
import { markKindOptions } from "@/components/recording/mark-kind-options";
import { isImeComposing } from "@/lib/ime";
import { useMediaQuery } from "@/lib/use-media-query";
import { queryUp } from "@/design/responsive";
import {
  RecordingPanel,
  type TranscriptPick,
} from "@/components/RecordingPanel";
import { SortableList } from "@/components/meeting/SortableList";
import { FileGlyph, fileTypeLabel } from "@/components/FileGlyph";
import {
  SelectionToolbar,
  useTextareaSelection,
} from "@/components/recording/SelectionPopover";
import { orderedBy, reorderIds } from "@/lib/meeting-order";
import {
  selectNextMeeting,
  seoulNowTime,
  seoulToday,
} from "@/lib/home-meeting";
import { taskDueView } from "@/lib/task-groups";
import { togglePrepared } from "@/lib/home-brief";
import { SelectField } from "@/components/experience";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  Link,
  Navigate,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Disclosure } from "@/components/ui/disclosure";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  EmptyState,
  InlineEmpty,
  PageHeader,
  SectionCount,
} from "@/components/common";
import { Icon } from "@/components/icons";
import { useWorkspace } from "@/lib/workspace";
import { useNavigationGuard } from "@/lib/navigation-guard";
import { friendlyError, friendlyErrorWith } from "@/lib/supabase";
import {
  formatDate,
  meetingLabels,
  originLabels,
  recordBase,
  taskLabels,
  type BaseRecord,
  type Decision,
  type Meeting,
  type Question,
  type Task,
} from "@/lib/domain";
import { REASON_MAX, decisionLog, replaceableDecisions } from "@/lib/decisions";
import { QuickPdfUpload } from "./QuickPdfUpload";
import { MEMO_MAX } from "@/lib/written-limits";
import { hasMemoConflict, restoreMemoDraft } from "./memo-draft";
import {
  BackLink,
  ErrorNotice,
  FormDialog,
  LabeledInput,
  SaveActions,
  useSaving,
  useBackState,
} from "./shared";
import { Checkbox } from "@montage-ui/core";
import { Tabs } from "@/components/ui/tabs";
import { entryFromSelection, titleFromText } from "@/lib/memo-selection";
import { revealSection } from "@/lib/section-scroll";
import type { AudioSource } from "@/lib/domain";
import { part } from "@/parts/store";

/**
 * D9: 메모 공간이 부족할 때만 보조 칸을 접습니다. 펼쳐도 본문 폭을 줄이지 않습니다.
 * 접었을 때는 구역마다 단추 하나씩 두고, 누른 구역만 바로 펼쳐요. 접기 안에 접기를 또 두지 않습니다(N27, N170).
 */
function FoldableSide({
  parts,
  children,
  paper = false,
  showAll = false,
}: {
  parts: { id: string; label: string; count?: number; left?: number }[];
  children: ReactNode;
  paper?: boolean;
  showAll?: boolean;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const [allFeedback, setAllFeedback] = useState(showAll);
  const work = paper && parts.find((item) => item.id === "work");
  const toggle = (id: string) => setOpen((value) => (value === id ? null : id));
  return (
    <div
      className="record-side-slot"
      data-open={open ?? undefined}
      data-all-feedback={(paper && allFeedback) || undefined}
    >
      <div className="record-side-folds" role="group" aria-label={t("요약과 피드백")}>
        {parts.filter((item) => item !== work).map((item) => (
          <button
            key={item.id}
            type="button"
            className="record-side-fold"
            aria-expanded={open === item.id}
            onClick={() => toggle(item.id)}
          >
            {item.label}
            {!!item.count && (
              <span className="record-side-fold-count">{item.count}</span>
            )}
            <Icon name="chevron-down" size={16} />
          </button>
        ))}
      </div>
      {work && (
        <div className="paper-feedback-head">
          <Button
            size="sm"
            variant="ghost"
            aria-expanded={allFeedback}
            onClick={() => setAllFeedback(!allFeedback)}
          >
            <span>{work.label}</span>
            <span className="paper-count">
              {allFeedback && work.left !== undefined
                ? t("남은 {left} / 전체 {total}", { left: work.left, total: work.count ?? 0 })
                : work.count}
            </span>
            <Icon name={allFeedback ? "chevron-up" : "chevron-down"} size={16} />
          </Button>
        </div>
      )}
      <div className="record-side-slot-body">{children}</div>
    </div>
  );
}

/** 탭 본문(tabpanel)의 이름 */
/** 준비 화면 할 일의 오른쪽 끝 글자. 홈의 가져갈 것과 같이 ‘2일 남음’·‘5일 지남’, 끝냈으면 ‘완료’입니다. */
function PreparedTaskDue({ task }: { task: Pick<Task, "dueDate" | "status"> }) {
  if (task.status === "done") return t("완료");
  const due = taskDueView(task.dueDate, seoulToday(), part("due"));
  if (!due) return null;
  const late = due.overdue;
  return (
    <span className={late ? "task-line-overdue" : undefined}>
      {late && due.hidden && <span className="sr-only">{due.hidden} </span>}
      {due.text}
    </span>
  );
}

function tabName(tab: MeetingTab): string {
  return tab === "prepare" ? t("준비") : tab === "record" ? t("기록") : t("정리");
}

/**
 * 제안(결정 대기): PC에서 '미팅'을 누르면 중간 화면 없이 다음 미팅을 바로 엽니다(LST-03, N163).
 * 예전처럼 다음 미팅 카드를 먼저 보여 주려면 false로 바꿉니다.
 */
const OPEN_NEXT_MEETING = true;

export function MeetingsPage() {
  const { researchId = "", meetingId } = useParams();
  const { data, save } = useWorkspace();
  const navigate = useNavigate();
  const wide = useMediaQuery(queryUp("sm"));
  const createBase = useRef<BaseRecord | null>(null);
  const [pageParams, setPageParams] = useSearchParams();
  const [creating, setCreating] = useState(false);
  const quickStarted = useRef(false);
  const [cadenceSuggested, setCadenceSuggested] = useState(false);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const form = useSaving();
  const [writing, setWriting] = useState(false);
  const [imported, setImported] = useState<{
    text: string;
    fileName: string;
  } | null>(null);
  /** 파일에서 가져오기(04 §7.3): 읽으면 서면 피드백 창을 채워 엽니다. */
  async function importFile(file: File) {
    const result = await readImportFile(file);
    if (result.ok) {
      setImported({ text: result.text, fileName: result.fileName });
      setWriting(true);
      return;
    }
    if (result.reason === "pdf")
      toast.info(
        t("PDF는 원고에 올린 뒤 연구 도우미에게 읽게 할 수 있어요."),
        {
          action: {
            label: t("자료로 올리기"),
            onClick: () => navigate(`/r/${researchId}/docs?kind=material`),
          },
        },
      );
    else
      toast.error(
        {
          type: t("TXT, MD 파일만 가져올 수 있어요."),
          unreadable: t(
            "파일을 읽지 못했어요. UTF-8로 저장한 TXT·MD 파일인지 확인해 주세요.",
          ),
          too_long: t("파일이 50,000자를 넘어요. 나눠서 넣어 주세요."),
        }[result.reason],
      );
  }
  // 서면 피드백 붙여넣기(04 §7.2): `?new=written`, 홈의 `?new=1&intent=written`
  useEffect(() => {
    const written =
      pageParams.get("new") === "written" ||
      (pageParams.get("new") === "1" && pageParams.get("intent") === "written");
    if (!written) return;
    setImported(null);
    setWriting(true);
    const nextParams = new URLSearchParams(pageParams);
    nextParams.delete("new");
    nextParams.delete("intent");
    setPageParams(nextParams, { replace: true });
  }, [pageParams]);
  useEffect(() => {
    if (meetingId || pageParams.get("new") !== "1") return;
    if (pageParams.get("intent") === "written") return;
    const quick = pageParams.get("intent") === "record";
    const nextParams = new URLSearchParams(pageParams);
    nextParams.delete("new");
    nextParams.delete("intent");
    setPageParams(nextParams, { replace: true });
    if (quick) {
      // 같은 주소로 두 번 불려도(개발 모드의 이중 실행) 미팅을 하나만 만들어요.
      if (quickStarted.current) return;
      quickStarted.current = true;
      void quickRecord().finally(() => {
        quickStarted.current = false;
      });
      return;
    }
    openCreate(pageParams.get("date") ?? undefined, pageParams.get("time") ?? undefined);
  }, [meetingId, researchId, pageParams]);
  /**
   * 즉석 녹음(07 3단계): 오늘 잡힌 미팅이 있으면 그 미팅에서, 없으면 오늘 날짜로 미팅을 바로 만들어
   * 녹음을 시작해요. 이름은 '12월 13일 미팅'으로 두고 나중에 고칠 수 있어요.
   */
  async function quickRecord() {
    const today = seoulToday();
    const todays = data.meetings
      .filter(
        (item) =>
          item.researchId === researchId &&
          !item.archivedAt &&
          (item.recordType ?? "meeting") === "meeting" &&
          (item.status === "preparing" || item.status === "recording") &&
          item.date === today,
      )
      .sort((a, b) => (a.time ?? "").localeCompare(b.time ?? ""))[0];
    if (todays) {
      navigate(`/r/${researchId}/meetings/${todays.id}?tab=record&start=1`);
      return;
    }
    try {
      const meeting = await save("meetings", {
        ...recordBase(researchId),
        title: t("{date} 미팅", {
          date: formatDate(today, { month: "long", day: "numeric" }),
        }),
        date: today,
        time: seoulNowTime(),
        status: "preparing",
        goal: "",
        memo: "",
        memoRevision: 1,
        visibility: "private",
        taskIds: [],
        versionIds: [],
        questionIds: [],
      });
      navigate(`/r/${researchId}/meetings/${meeting.id}?tab=record&start=1`);
      toast.success(t("오늘 미팅을 만들었어요. 이름은 나중에 고칠 수 있어요."));
    } catch (error) {
      toast.error(friendlyError(error));
    }
  }
  const current = meetingId
    ? data.meetings.find(
        (item) => item.id === meetingId && item.researchId === researchId,
      )
    : undefined;
  function openCreate(explicitDate?: string, explicitTime?: string) {
    createBase.current = recordBase(researchId);
    setTitle("");
    // 미팅 주기가 있으면 다음 차례를 미리 채워 둡니다(07 §1.3). 만들기는 사용자가 합니다.
    const cadence = readCadence(
      data.researches.find((item) => item.id === researchId)?.meetingCadence,
    );
    const suggestedDate = cadence
      ? nextCadenceDate(
          cadence,
          data.meetings.filter((m) => m.researchId === researchId),
        )
      : "";
    setDate(explicitDate ?? suggestedDate);
    setTime(/^\d{2}:\d{2}$/.test(explicitTime ?? "") ? explicitTime! : !explicitDate && cadence?.time ? cadence.time : "");
    setCadenceSuggested(!explicitDate && Boolean(suggestedDate));
    form.setError(null);
    setCreating(true);
  }
  async function create(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim()) {
      form.setError(t("미팅 이름을 입력해 주세요."));
      return;
    }
    await form.perform(async () => {
      createBase.current ??= recordBase(researchId);
      const meeting = await save("meetings", {
        ...createBase.current,
        title: title.trim(),
        date: date || null,
        time: date && time ? time : null,
        status: "preparing",
        goal: "",
        memo: "",
        memoRevision: 1,
        visibility: "private",
        taskIds: [],
        versionIds: [],
        questionIds: [],
      });
      setCreating(false);
      navigate(`/r/${researchId}/meetings/${meeting.id}?tab=prepare`);
      toast.success(t("미팅을 만들었어요"));
    });
  }
  // 걸러 보기·새로 만들기처럼 할 일이 정해진 주소와 휴대폰(목록이 첫 화면)에서는 옮기지 않아요.
  const openNext =
    OPEN_NEXT_MEETING && wide && !meetingId && !creating && !writing && !pageParams.size
      ? selectNextMeeting(
          data.meetings.filter(
            (item) =>
              item.researchId === researchId &&
              !item.archivedAt &&
              item.status !== "cancelled",
          ),
          data.researches.find((item) => item.id === researchId)?.nextMeetingId,
        )
      : null;
  // 옮겨 가는 동안 펼친 목록이 잠깐 보였다가 접히지 않게, 여기서는 아무것도 그리지 않아요.
  if (openNext)
    return <Navigate replace to={`/r/${researchId}/meetings/${openNext.id}`} />;
  return (
    <div
      className="meetings-frame"
      // 시안 A(D-DS-17): PC는 바탕 위 회차 목록과 흰 본문 종이가 남은 높이를 채우고 각자 스크롤해요.
      // 휴대폰은 B안(흰 머리 + 회색 바탕 카드)이라 기본 여백을 그대로 써요.
      data-canvas-flush={wide ? "" : undefined}
      onDragOver={(event) => {
        if (event.dataTransfer.types.includes("Files")) event.preventDefault();
      }}
      onDrop={(event) => {
        const file = event.dataTransfer.files[0];
        if (!file) return;
        event.preventDefault();
        void importFile(file);
      }}
    >
      <WrittenFeedbackDialog
        researchId={researchId}
        open={writing}
        onOpenChange={setWriting}
        imported={imported}
      />
      <div
        className="meetings-layout"
        data-has-record={meetingId ? "" : undefined}
      >
        <RecordList collapsible onImport={(file) => void importFile(file)} />
        <div className="meetings-record">
          {meetingId && <RecordListToggle onImport={(file) => void importFile(file)} />}
          {meetingId ? (
            current ? (
              <MeetingDetail key={current.id} meeting={current} />
            ) : (
              <>
                <BackLink to={`/r/${researchId}/meetings`}>
                  {t("미팅 목록")}
                </BackLink>
                <EmptyState
                  title={t("미팅을 열 수 없어요")}
                  description={t(
                    "이 연구에서 미팅을 찾을 수 없어요. 미팅 목록에서 다시 선택해 주세요.",
                  )}
                />
              </>
            )
          ) : (
            <>
              <div className="meetings-record-head">
                <PageHeader title={t("미팅")} />
              </div>
              {pageParams.get("type") === "review" ? (
                <ReviewPreview researchId={researchId} />
              ) : (
                <NextMeetingPreview researchId={researchId} />
              )}
            </>
          )}
        </div>
      </div>
      <FormDialog
        busy={form.saving}
        open={creating}
        onOpenChange={setCreating}
        title={t("미팅 만들기")}
        description={t("날짜는 나중에 정해도 돼요.")}
      >
        <form noValidate onSubmit={create}>
          <DialogBody>
            <LabeledInput
              label={t("미팅 이름")}
              required
              value={title}
              onChange={setTitle}
              placeholder={t("예: 제6차 논문 지도")}
            />
            <div className="form-grid">
              <LabeledInput
                label={t("날짜")}
                type="date"
                value={date}
                onChange={(nextDate) => {
                  setDate(nextDate);
                  setCadenceSuggested(false);
                }}
              />
              <LabeledInput
                label={t("시각")}
                type="time"
                value={time}
                onChange={(nextTime) => {
                  setTime(nextTime);
                  setCadenceSuggested(false);
                }}
                disabled={!date}
              />
            </div>
            {cadenceSuggested && (
              <p className="student-inline-note">
                {t("미팅 주기 기준으로 미리 채웠어요. 직접 바꿀 수 있어요.")}
              </p>
            )}
            <div className="button-row">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={form.saving}
                onClick={() => {
                  const next = new URLSearchParams();
                  next.set("type", "poll");
                  next.set("new", "poll");
                  if (title.trim()) next.set("title", title.trim());
                  setCreating(false);
                  navigate(`/r/${researchId}/meetings?${next.toString()}`);
                }}
              >
                <Icon name="clock" variant="fill" size={15} />
                {t("시간 조율")}
              </Button>
            </div>
            <ErrorNotice error={form.error} />
          </DialogBody>
          <SaveActions
            saving={form.saving}
            onCancel={() => setCreating(false)}
            label={t("미팅 만들기")}
          />
        </form>
      </FormDialog>
    </div>
  );
}

function MeetingDetail({ meeting }: { meeting: Meeting }) {
  const choiceId = useId();
  // 부분 시안: 준비·기록·정리 탭(1 지금 단계 점 · 2 끝낸 단계 체크) · 준비 구역 머리(3 접기)
  const tabsLook = part("meeting-tabs");
  const sectionLook = part("prep-section");
  const [foldedSections, setFoldedSections] = useState<ReadonlySet<string>>(
    new Set(),
  );
  function sectionFold(key: string, title: string) {
    if (sectionLook !== 3) return null;
    const open = !foldedSections.has(key);
    return (
      <Button
        variant="ghost"
        size="icon-xs"
        className="section-fold"
        aria-expanded={open}
        aria-label={title}
        onClick={() =>
          setFoldedSections((current) => {
            const next = new Set(current);
            if (next.has(key)) next.delete(key);
            else next.add(key);
            return next;
          })
        }
      >
        <Icon name="chevron-down" size={14} />
      </Button>
    );
  }
  const folded = (key: string) =>
    sectionLook === 3 && foldedSections.has(key) ? "" : undefined;
  const back = useBackState();
  const navigate = useNavigate();
  const openDetail = useOpenDetail();
  const { data, save, remove, savePreparation, refresh, mode } =
    useWorkspace();
  /** 같은 발언으로 만든 할 일이 있으면 새로 만들지 않고 그 할 일을 엽니다(04 결정안 3절). */
  function openSameQuoteTask(text: string) {
    const existing = taskFromSameQuote(data.tasks, meeting.id, text);
    if (!existing) return false;
    openDetail({ kind: "task", id: existing.id });
    toast.info(t("이 발언으로 만든 할 일이 있어 그 할 일을 열었어요."));
    return true;
  }
  const [params, setParams] = useSearchParams();
  const researchId = meeting.researchId;
  const research = data.researches.find((item) => item.id === researchId);
  const recorder = useOptionalRecorder();
  const recordingHere =
    recorder?.session?.meetingId === meeting.id &&
    recorder.state !== "idle";
  const written = meeting.recordType === "written";
  const wantsTranscript = params.get("src") === "transcript";
  // D26·D27 탭은 하나의 상태예요. 주소의 ?tab=이 있으면 그 탭, 없으면 처음 열 때 진행 상태로 한 번 정합니다.
  // 열어 둔 사이에 정리할 것이 바뀌어도 탭이 저절로 옮겨 가지 않게 처음 값을 붙들어 둡니다.
  const urlTab = tabFromUrl(params, written);
  const [autoTab] = useState(() =>
    initialMeetingTab(meeting, {
      recording:
        recorder?.session?.meetingId === meeting.id &&
        recorder.state !== "idle",
      organizePending: organizePending(meeting, data),
    }),
  );
  const tab: MeetingTab = urlTab ?? autoTab;
  // 지금 단계: 준비 중 → 준비, 기록 중 → 기록, 기록 완료 → 정리. 취소·서면 피드백에는 단계 표시가 없어요.
  const stage: MeetingTab | null = written
    ? null
    : meeting.status === "preparing"
      ? "prepare"
      : meeting.status === "recording"
        ? "record"
        : meeting.status === "recorded"
          ? "organize"
          : null;
  function stageLabel(value: MeetingTab, label: string): ReactNode {
    if (!stage || (tabsLook !== 1 && tabsLook !== 2)) return label;
    const steps: MeetingTab[] = ["prepare", "record", "organize"];
    const done = steps.indexOf(value) < steps.indexOf(stage);
    return (
      <>
        {tabsLook === 2 && done && (
          <span className="meeting-stage-check" aria-hidden="true">
            <Icon name="check" size={14} />
          </span>
        )}
        {label}
        {value === stage && (
          <span className="meeting-stage-now">
            <span className="sr-only">{t("지금 단계")}</span>
          </span>
        )}
      </>
    );
  }
  // 즉석 녹음(?start=1)으로 들어오면 기록 탭의 녹음 칸이 한 번 시작해요. 새로고침에 다시 시작하지 않게 지웁니다.
  const [autoStart, setAutoStart] = useState(() => params.get("start") === "1");
  useEffect(() => {
    if (params.get("start") !== "1") return;
    const nextParams = new URLSearchParams(params);
    nextParams.delete("start");
    setParams(nextParams, { replace: true });
  }, [params, setParams]);
  // 기록 화면의 모드(IA v2 08 §4.3): 머리의 버튼과 띠가 씁니다.
  const viewMode = recordMode(
    meeting,
    recordingHere,
    tab === "organize" ? null : tab,
  );
  useEffect(() => {
    if (tab !== "record" || !wantsTranscript) return;
    // 전사문 바로가기는 기록 탭 안의 녹음 칸까지 내려 줍니다. 이미 보이면 움직이지 않아요(QA-61).
    const timer = window.setTimeout(() => {
      revealSection(document.getElementById("meeting-recording"));
    }, 60);
    return () => window.clearTimeout(timer);
  }, [tab, wantsTranscript]);
  const [editingMeta, setEditingMeta] = useState(false);
  // 목록 줄 메뉴의 '기록 정보 편집'(04 §2.2)은 ?edit=info로 와서 정보 창을 엽니다.
  useEffect(() => {
    if (params.get("edit") !== "info") return;
    metaBase.current = latest.current;
    setMeta({
      title: latest.current.title,
      date: latest.current.date ?? "",
      time: latest.current.time ?? "",
      status: latest.current.status,
    });
    metaForm.setError(null);
    setEditingMeta(true);
    const rest = new URLSearchParams(params);
    rest.delete("edit");
    setParams(rest, { replace: true });
  }, [params, setParams]);
  const [meta, setMeta] = useState({
    title: meeting.title,
    date: meeting.date ?? "",
    time: meeting.time ?? "",
    status: meeting.status,
  });
  const metaForm = useSaving();
  const [preparing, setPreparing] = useState(false);
  const [goal, setGoal] = useState(meeting.goal);
  const [taskIds, setTaskIds] = useState(meeting.taskIds);
  const [versionIds, setVersionIds] = useState(meeting.versionIds);
  const [questionIds, setQuestionIds] = useState(meeting.questionIds);
  const [draftQuestions, setDraftQuestions] = useState<Question[]>([]);
  const [newQuestion, setNewQuestion] = useState("");
  const [draftTasks, setDraftTasks] = useState<Task[]>([]);
  const [newTask, setNewTask] = useState("");
  const prepForm = useSaving();
  const draftKey = `rms-meeting-draft-${meeting.id}`;
  const [restoredDraft] = useState(() => {
    try {
      return restoreMemoDraft(sessionStorage.getItem(draftKey));
    } catch {
      return null;
    }
  });
  const [memo, setMemo] = useState(restoredDraft?.text ?? meeting.memo);
  const [memoState, setMemoState] = useState<
    "saved" | "dirty" | "saving" | "error"
  >(memo === meeting.memo ? "saved" : "dirty");
  // 메모를 고친 적이 없으면 '저장됨'을 띄우지 않습니다. 탭만 바꿔도 저장된 것처럼 보였어요.
  const [memoTouched, setMemoTouched] = useState(memo !== meeting.memo);
  const [memoError, setMemoError] = useState<string | null>(null);
  const [memoConflict, setMemoConflict] = useState(false);
  const [memoTick, setMemoTick] = useState(0);
  const latest = useRef(meeting);
  latest.current = meeting;
  // 준비 체크와 '준비에서 빼기'는 같은 미팅 기록을 고칩니다. 앞 저장이 끝나기 전에 다시 누르면 앞 변경이
  // 빠진 기록으로 저장해 충돌하므로, 누른 순서대로 하나씩 저장해요(홈 '가져갈 것'과 같은 규칙).
  const preparationQueue = useRef<Promise<void>>(Promise.resolve());
  const metaBase = useRef(meeting);
  const prepBase = useRef(meeting);
  const draftMemo = useRef(memo);
  draftMemo.current = memo;
  const memoPending = useRef(false);
  const composingMemo = useRef(false);
  // 메모에서 고른 문장으로 피드백·결정·질문을 채우려고 메모 칸을 기억합니다.
  const memoField = useRef<HTMLTextAreaElement>(null);
  const memoHost = useRef<HTMLDivElement>(null);
  const memoBackdrop = useRef<HTMLDivElement>(null);
  const memoOverlay = useRef<HTMLDivElement>(null);
  const [pointed, setPointed] = useState<string | null>(null);
  // 항목이 딸리지 않은 형광펜을 누르면 그 자리에 [형광펜 지우기](04 §5.3)
  const [eraseAt, setEraseAt] = useState<{
    x: number;
    y: number;
    start: number;
    end: number;
    kind: MarkKind;
  } | null>(null);
  const sourceItems = recordItems(meeting, data);
  const memoMarks = validMarks(
    relocateMarks(meeting.memoMarks, meeting.memo, memo),
    memo,
  );
  /** 미팅 중에 다시 볼 목표나 질문을 준비했는지. 서면 피드백에는 준비가 없습니다. */
  const hasPrepared =
    !written && (!!meeting.goal.trim() || meeting.questionIds.length > 0);
  /** 적은 글·녹음·피드백·요약 가운데 하나라도 있는 기록인지 */
  const hasRecord =
    !!memo.trim() ||
    meeting.status === "recorded" ||
    sourceItems.feedback.length > 0 ||
    sourceItems.decisions.length > 0 ||
    !!meeting.summary ||
    data.recordings.some(
      (item) => item.meetingId === meeting.id && !item.archivedAt,
    );
  const anchors = sourceAnchors(memo, meeting.memoRevision, [
    ...sourceItems.feedback.map((item) => ({
      kind: "feedback" as const,
      item,
    })),
    ...sourceItems.decisions.map((item) => ({
      kind: "decision" as const,
      item,
    })),
    ...sourceItems.questions.map((item) => ({
      kind: "question" as const,
      item,
    })),
    ...sourceItems.tasks.map((item) => ({ kind: "task" as const, item })),
  ]);
  const anchorNumbers = new Map(
    anchors.map((anchor) => [anchor.id, anchor.number]),
  );
  const paper = usePaper();
  const past = !written && meeting.status === "recorded" && !recordingHere;
  const paperRecord = paper !== "off" && past && tab === "record";
  const paperPrepare = paper !== "off" && !written && tab === "prepare";
  const paperMeeting = paperPrepare || paperRecord || (paper !== "off" && past && tab === "organize");
  const showNotes = paperRecord && paper === "open" && sourceItems.feedback.length > 0;
  /** 한 문장에 걸린 피드백이 모두 교수님 확인을 받았는지 */
  const isSettled = (piece: MemoPiece) => {
    const linked = sourceItems.feedback.filter((item) => piece.anchors.includes(item.id));
    return showNotes && linked.length > 0 && linked.every((item) => feedbackHistory(data, item).state === "confirmed");
  };
  function openAnchor(kind: string, id: string) {
    const next = new URLSearchParams(window.location.search);
    next.set("detail", `${kind}:${id}`);
    navigate(
      { search: `?${next.toString()}` },
      { state: { layer: "detail", depth: 1 } },
    );
    setPointed(id);
  }
  const memoSelection = useTextareaSelection(memoField, memoHost);
  const savedMemo = useRef<string | null>(
    restoredDraft?.text === meeting.memo
      ? meeting.memo
      : restoredDraft
        ? restoredDraft.baseMemo
        : meeting.memo,
  );
  const savedRevision = useRef<number | null>(
    restoredDraft?.text === meeting.memo
      ? meeting.memoRevision
      : restoredDraft
        ? restoredDraft.baseRevision
        : meeting.memoRevision,
  );
  const entryBase = useRef<BaseRecord | null>(null);
  const [entry, setEntry] = useState<
    "feedback" | "decision" | "question" | null
  >(null);
  const [entryTitle, setEntryTitle] = useState("");
  const [entryBody, setEntryBody] = useState("");
  const [entryReason, setEntryReason] = useState("");
  const [entryReplaces, setEntryReplaces] = useState("");
  // 메모·전사문에서 고른 문장으로 채워 열었는지. 대화상자 안내 문구가 달라집니다.
  const [entryFrom, setEntryFrom] = useState<"memo" | "transcript" | null>(
    null,
  );
  // 전사문에서 고른 글의 녹음 위치. 피드백으로 저장할 때 함께 남겨요.
  const [entrySource, setEntrySource] = useState<AudioSource | null>(null);
  // 고치는 중인 결정. 없으면 새로 추가하는 것입니다.
  const [editingDecision, setEditingDecision] = useState<Decision | null>(null);
  const entryForm = useSaving();
  // 결정 사항에서 바로 할 일을 만듭니다(검수 H-5). 미팅 준비 목록과는 따로 저장돼요.
  const [taskFrom, setTaskFrom] = useState<Decision | null>(null);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskTitleError, setTaskTitleError] = useState("");
  const taskTitleInput = useRef<HTMLInputElement>(null);
  const taskForm = useSaving();
  const [linkQuestionId, setLinkQuestionId] = useState<string | null>(null);
  const [targetMeetingId, setTargetMeetingId] = useState("");
  const questionForm = useSaving();
  // 보관한 할 일·자료는 준비 목록과 숫자에서 뺍니다. 순서를 바꿔도 숨은 id는 제자리를 지켜요(reorderIds).
  const linkedTasks = orderedBy(
    data.tasks.filter(
      (item) => meeting.taskIds.includes(item.id) && !item.archivedAt,
    ),
    meeting.taskIds,
  );
  // 준비와 정리에서는 할 일에 연결된 의견을 여백에 답니다. 준비는 위에서부터 자연스럽게 쌓고, 정리만 할 일 높이에 맞춥니다.
  const noteTasks =
    paper === "off"
      ? []
      : tab === "prepare"
        ? paper === "open"
          ? linkedTasks
          : []
        : tab === "organize"
          ? sourceItems.tasks
          : [];
  const besideTasks = paperMeeting && !paperRecord ? taskNotes(noteTasks, data) : [];
  if (tab === "prepare" && besideTasks.length > 1) {
    besideTasks.sort((a, b) => {
      const aRevise = feedbackHistory(data, a.feedback).state === "changes_requested" ? 0 : 1;
      const bRevise = feedbackHistory(data, b.feedback).state === "changes_requested" ? 0 : 1;
      return aRevise - bRevise;
    });
  }
  const marked = new Set(besideTasks.map((note) => note.taskId));
  const paperRef = useNoteAlignment(showNotes || (paper === "open" && tab === "organize" && besideTasks.length > 0));
  const linkedVersions = data.versions.filter(
    (item) => meeting.versionIds.includes(item.id) && !item.archivedAt,
  );
  const linkedQuestions = data.questions.filter(
    (item) =>
      meeting.questionIds.includes(item.id) || item.meetingId === meeting.id,
  );
  // 준비 목록은 미팅에 저장한 순서(questionIds·taskIds)대로 보여요.
  const preparedQuestions = orderedBy(
    data.questions.filter(
      (item) => meeting.questionIds.includes(item.id) && !item.archivedAt,
    ),
    meeting.questionIds,
  );
  // 정리(AI 요약·제안)는 기록 탭의 요약과 정리 탭의 AI 제안이 같은 상태를 씁니다.
  const organize = useOrganize(meeting, () => commitMemo());
  // 준비 요약의 숫자는 하나의 계산을 씁니다(MT-13). 질문은 아직 열린 것만 셉니다.
  const preparedSet = new Set(meeting.preparedIds ?? []);
  const openPrepared = preparedQuestions.filter(
    (question) => question.status === "open",
  );
  // 연구 전체 결정의 연결(무엇을 바꿨고 무엇으로 바뀌었는지)에서 이 미팅 것만 고릅니다.
  const allDecisions = decisionLog(data.decisions, data.meetings, researchId);
  const decisions = allDecisions.filter(
    (entry) => entry.decision.meetingId === meeting.id,
  );
  const replaceable = replaceableDecisions(
    allDecisions,
    editingDecision ?? undefined,
  );
  async function commitMemo(overwrite = false): Promise<Meeting | null> {
    if (memoPending.current || composingMemo.current) return null;
    if (draftMemo.current === savedMemo.current) return latest.current;
    const current = latest.current;
    if (!overwrite && hasMemoConflict(savedMemo.current, current.memo)) {
      setMemoConflict(true);
      setMemoState("error");
      setMemoError(
        t(
          "다른 창이나 공동연구자가 메모를 먼저 저장했을 수 있어요. 작성한 내용은 그대로 있어요. 저장본과 비교한 뒤 저장 방법을 골라 주세요.",
        ),
      );
      return null;
    }
    if (draftMemo.current.length > MEMO_MAX) {
      setMemoState("error");
      setMemoError(
        t(
          "메모는 50,000자까지 저장할 수 있어요. 지금 {count}자예요. 넘친 부분을 원고로 옮기거나 줄여 주세요. 입력한 메모는 그대로 있어요.",
          { count: draftMemo.current.length.toLocaleString() },
        ),
      );
      return null;
    }
    memoPending.current = true;
    setMemoConflict(false);
    setMemoState("saving");
    setMemoError(null);
    const text = draftMemo.current;
    try {
      const stored = await save("meetings", {
        ...current,
        memo: text,
        memoRevision: current.memoRevision + 1,
        // 형광펜은 같은 글자를 새 메모에서 찾아 자리를 옮겨 함께 저장합니다(08 §3.1).
        ...(current.memoMarks?.length
          ? {
              memoMarks: relocateMarks(current.memoMarks, current.memo, text),
            }
          : {}),
      });
      savedMemo.current = text;
      savedRevision.current = stored.memoRevision;
      latest.current = stored;
      if (draftMemo.current === text) {
        setMemoState("saved");
        try {
          sessionStorage.removeItem(draftKey);
        } catch {}
      } else {
        setMemoState("dirty");
        setMemoTick((value) => value + 1);
      }
      return stored;
    } catch (e) {
      setMemoState("error");
      setMemoError(friendlyErrorWith(e, t("입력한 메모는 그대로 있어요.")));
      return null;
    } finally {
      memoPending.current = false;
    }
  }
  function loadSavedMemo() {
    const current = latest.current;
    savedMemo.current = current.memo;
    savedRevision.current = current.memoRevision;
    draftMemo.current = current.memo;
    setMemo(current.memo);
    setMemoConflict(false);
    setMemoState("saved");
    setMemoError(null);
    try {
      sessionStorage.removeItem(draftKey);
    } catch {}
  }
  useEffect(() => {
    if (memoPending.current) return;
    if (draftMemo.current === savedMemo.current) {
      savedMemo.current = meeting.memo;
      savedRevision.current = meeting.memoRevision;
      draftMemo.current = meeting.memo;
      setMemo(meeting.memo);
      setMemoState("saved");
    } else if (hasMemoConflict(savedMemo.current, meeting.memo)) {
      setMemoConflict(true);
      setMemoState("error");
      setMemoError(
        t(
          "저장된 메모가 바뀌었어요. 작성한 내용은 그대로 있어요. 저장본과 비교한 뒤 저장 방법을 골라 주세요.",
        ),
      );
    }
  }, [meeting.memo, meeting.memoRevision]);
  useEffect(() => {
    if (memo === savedMemo.current) {
      // 고쳤다가 저장본과 같게 되돌리면 저장할 것이 없어요. '작성 중'에 머물거나
      // 되돌리기 전 임시본이 새로고침 뒤 살아나지 않게 정리합니다.
      if (!memoConflict && !memoPending.current) {
        setMemoState((state) => (state === "dirty" ? "saved" : state));
        try {
          sessionStorage.removeItem(draftKey);
        } catch {}
      }
      return;
    }
    try {
      sessionStorage.setItem(
        draftKey,
        JSON.stringify({
          text: memo,
          baseMemo: savedMemo.current,
          baseRevision: savedRevision.current,
        }),
      );
    } catch {}
    if (memoConflict) return;
    setMemoTouched(true);
    setMemoState("dirty");
    const timer = setTimeout(() => {
      void commitMemo();
    }, 800);
    return () => clearTimeout(timer);
  }, [memo, memoTick, memoConflict]);
  useNavigationGuard({
    dirty: memo !== savedMemo.current,
    busy: memoState === "saving",
    label: t("미팅 메모"),
    saveForLogout: async () =>
      !!(await commitMemo()) && savedMemo.current === memo,
    exportDraft: () => ({
      title: t("미팅 메모 · {title}", { title: meeting.title }),
      text: memo,
    }),
    onDiscard: loadSavedMemo,
  });
  /**
   * 고른 메모 글에 형광펜을 칠하거나(겹치면) 지웁니다(04 §5.2). 누르는 즉시 저장합니다.
   * 종류(`kind`)를 주면 지우지 않고 그 종류로 칠합니다(겹치면 종류가 바뀜, 6단계).
   */
  async function toggleMemoMark(kind?: MarkKind) {
    const field = memoField.current;
    if (!field) return;
    const start = field.selectionStart,
      end = field.selectionEnd;
    if (start === end) return;
    let base = latest.current;
    if (draftMemo.current !== savedMemo.current) {
      const saved = await commitMemo();
      if (!saved) return;
      base = saved;
    }
    if (base.memo !== draftMemo.current) return;
    const marked = !kind && overlapsMark(base.memoMarks, base.memo, start, end);
    const marks = marked
      ? removeMarks(base.memoMarks, base.memo, start, end)
      : addMark(base.memoMarks, base.memo, start, end, kind);
    if (
      !marked &&
      marks.length >= MARK_LIMIT &&
      validMarks(base.memoMarks, base.memo).length >= MARK_LIMIT
    ) {
      toast.error(
        t("형광펜은 {count}개까지 칠할 수 있어요.", { count: MARK_LIMIT }),
      );
      return;
    }
    try {
      const stored = await save("meetings", { ...base, memoMarks: marks });
      latest.current = stored;
      memoSelection.clear();
    } catch (error) {
      toast.error(friendlyError(error));
    }
  }
  /** 누른 형광펜 하나를 지우거나(종류 없이) 종류를 바꿉니다(04 §5.3, 6단계). */
  async function eraseMark(start: number, end: number, kind?: MarkKind) {
    setEraseAt(null);
    let base = latest.current;
    if (draftMemo.current !== savedMemo.current) {
      const saved = await commitMemo();
      if (!saved) return;
      base = saved;
    }
    if (base.memo !== draftMemo.current) return;
    try {
      const stored = await save("meetings", {
        ...base,
        memoMarks: kind
          ? addMark(base.memoMarks, base.memo, start, end, kind)
          : removeMarks(base.memoMarks, base.memo, start, end),
      });
      latest.current = stored;
    } catch (error) {
      toast.error(friendlyError(error));
    }
  }
  /** 메모에서 고른 범위와 겹치는 형광펜의 종류(▾ 목록에서 눌린 것으로 보여 줌) */
  function memoPickedKind(): MarkKind | null {
    const field = memoField.current;
    if (!field || field.selectionStart === field.selectionEnd) return null;
    return kindAt(
      relocateMarks(meeting.memoMarks, meeting.memo, memo),
      memo,
      field.selectionStart,
      field.selectionEnd,
    );
  }
  /** 커서만 놓은 자리가 항목 없는 형광펜 안이면 지우기 메뉴를 띄웁니다. */
  function pickMarkAt(event: React.MouseEvent<HTMLTextAreaElement>) {
    const field = event.currentTarget;
    const host = memoHost.current;
    if (!host || field.selectionStart !== field.selectionEnd) {
      setEraseAt(null);
      return;
    }
    const at = field.selectionStart;
    const mark = validMarks(
      relocateMarks(meeting.memoMarks, meeting.memo, memo),
      memo,
    ).find(
      (item) =>
        item.start < at &&
        at < item.end &&
        !anchors.some(
          (anchor) => anchor.start < item.end && anchor.end > item.start,
        ),
    );
    if (!mark) {
      setEraseAt(null);
      return;
    }
    const rect = host.getBoundingClientRect();
    setEraseAt({
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      start: mark.start,
      end: mark.end,
      kind: readMarkKind(mark.kind),
    });
  }
  /**
   * 고른 메모 글로 피드백·결정·질문·할 일을 창 없이 바로 만듭니다(04 §5.2).
   * 메모에서 만든 것은 이 기록의 공개 범위를 따르고, 6초 안에 되돌리면 보관합니다.
   */
  async function quickCreate(
    kind: "feedback" | "decision" | "question" | "task",
  ) {
    const field = memoField.current;
    if (!field) return;
    const selected = field.value.slice(
      field.selectionStart,
      field.selectionEnd,
    );
    const text = selected.trim();
    const textStart =
      field.selectionStart + (selected.length - selected.trimStart().length);
    if (text.length < 2 || text.length > 2000) {
      toast.error(t("2자 이상 2,000자 이하로 골라 주세요."));
      return;
    }
    let base = latest.current;
    if (draftMemo.current !== savedMemo.current) {
      const saved = await commitMemo();
      if (!saved) return;
      base = saved;
    }
    if (kind === "task" && openSameQuoteTask(text)) {
      memoSelection.clear();
      return;
    }
    const draft = entryFromSelection(text);
    const visibility = base.visibility ?? "private";
    const record = recordBase(researchId);
    const at =
      base.memo.slice(textStart, textStart + text.length) === text
        ? textStart
        : base.memo.indexOf(text);
    const quoted =
      at === -1
        ? {}
        : {
            sourceQuote: text,
            sourceMemoRevision: base.memoRevision,
            sourceStart: at,
            sourceEnd: at + text.length,
          };
    memoSelection.clear();
    try {
      let created: {
        kind: "feedback" | "decision" | "question" | "task";
        id: string;
      };
      if (kind === "feedback") {
        const stored = await save("feedback", {
          ...record,
          origin: "manual",
          meetingId: meeting.id,
          title: draft?.title ?? titleFromText(text, 40),
          body: text,
          notes: "",
          status: "unprocessed",
          visibility,
          ...quoted,
        });
        created = { kind, id: stored.id };
      } else if (kind === "decision") {
        const stored = await save("decisions", {
          ...record,
          origin: "manual",
          meetingId: meeting.id,
          text,
          visibility,
          ...quoted,
        });
        created = { kind, id: stored.id };
      } else if (kind === "question") {
        const stored = await save("questions", {
          ...record,
          origin: "manual",
          meetingId: meeting.id,
          text,
          status: "open",
          visibility,
          ...quoted,
        } as Question);
        created = { kind, id: stored.id };
      } else {
        const stored = await save("tasks", {
          ...record,
          origin: "manual",
          title: titleFromText(text),
          description: text.length > 80 ? text : "",
          status: "todo",
          dueDate: null,
          priority: "normal",
          visibility,
          feedbackIds: [],
          sourceRecordId: meeting.id,
          ...quoted,
        } as Task);
        created = { kind, id: stored.id };
      }
      const collection = {
        feedback: "feedback",
        decision: "decisions",
        question: "questions",
        task: "tasks",
      } as const;
      toast.success(
        {
          feedback: t("피드백을 만들었어요."),
          decision: t("결정을 만들었어요."),
          question: t("질문을 만들었어요."),
          task: t("할 일을 만들었어요."),
        }[kind],
        {
          duration: 6000,
          action: {
            label: t("보기"),
            onClick: () => {
              const next = new URLSearchParams(window.location.search);
              next.set("detail", `${created.kind}:${created.id}`);
              navigate(
                { search: `?${next.toString()}` },
                { state: { layer: "detail", depth: 1 } },
              );
            },
          },
          cancel: {
            label: t("되돌리기"),
            onClick: () =>
              void remove(collection[created.kind], created.id).catch((error) =>
                toast.error(friendlyError(error)),
              ),
          },
        },
      );
    } catch (error) {
      toast.error(friendlyError(error));
    }
  }
  async function changeTab(next: MeetingTab) {
    if (draftMemo.current !== savedMemo.current) {
      await commitMemo();
    }
    const nextParams = new URLSearchParams(params);
    nextParams.delete("mode");
    nextParams.set("tab", next);
    setParams(nextParams, { replace: true });
  }
  function beginPreparation() {
    prepBase.current = meeting;
    setGoal(meeting.goal);
    setTaskIds([...meeting.taskIds]);
    setVersionIds([...meeting.versionIds]);
    setQuestionIds([...meeting.questionIds]);
    setDraftQuestions([]);
    setNewQuestion("");
    setDraftTasks([]);
    setNewTask("");
    prepForm.setError(null);
    setPreparing(true);
  }
  function addDraftQuestion() {
    if (!newQuestion.trim()) return;
    const question: Question = {
      ...recordBase(researchId),
      origin: "manual",
      meetingId: meeting.id,
      text: newQuestion.trim(),
      status: "open",
    };
    setDraftQuestions((items) => [...items, question]);
    setQuestionIds((ids) => [...ids, question.id]);
    setNewQuestion("");
  }
  function draftTask(title: string, description = ""): Task {
    return {
      ...recordBase(researchId),
      origin: "manual",
      title,
      description,
      status: "todo",
      dueDate: null,
      priority: "normal",
      visibility: "private",
      feedbackIds: [],
    };
  }
  function addDraftTask() {
    if (!newTask.trim()) return;
    const task = draftTask(newTask.trim());
    setDraftTasks((items) => [...items, task]);
    setTaskIds((ids) => [...ids, task.id]);
    setNewTask("");
  }
  function openTaskFrom(decision: Decision) {
    setTaskFrom(decision);
    setTaskTitle(decision.text.split("\n")[0].slice(0, 80));
    setTaskTitleError("");
    taskForm.setError(null);
  }
  async function storeTaskFrom(event: React.FormEvent) {
    event.preventDefault();
    if (!taskFrom) return;
    if (!taskTitle.trim()) {
      // 브라우저 기본 말풍선 대신 칸 아래에 알려 줍니다(QA F-005).
      setTaskTitleError(t("할 일 이름을 적어 주세요."));
      taskTitleInput.current?.focus();
      return;
    }
    const task = draftTask(
      taskTitle.trim(),
      t("{meeting} 결정 사항: {text}", {
        meeting: meeting.title,
        text: taskFrom.text,
      }),
    );
    await taskForm.perform(async () => {
      await save("tasks", task);
      setTaskFrom(null);
      toast.success(t("할 일을 추가했어요"), {
        action: {
          label: t("열기"),
          onClick: () => navigate(`/r/${researchId}/tasks/${task.id}`),
        },
      });
    });
  }
  async function storePreparation(event: React.FormEvent) {
    event.preventDefault();
    if (!goal.trim()) {
      prepForm.setError(t("이번 미팅에서 보여줄 결과를 적어 주세요."));
      return;
    }
    let questions = draftQuestions;
    let selectedIds = questionIds;
    if (newQuestion.trim()) {
      const question: Question = {
        ...recordBase(researchId),
        origin: "manual",
        meetingId: meeting.id,
        text: newQuestion.trim(),
        status: "open",
      };
      questions = [...draftQuestions, question];
      selectedIds = [...questionIds, question.id];
      setDraftQuestions(questions);
      setQuestionIds(selectedIds);
      setNewQuestion("");
    }
    let tasks = draftTasks;
    let selectedTaskIds = taskIds;
    if (newTask.trim()) {
      const task = draftTask(newTask.trim());
      tasks = [...draftTasks, task];
      selectedTaskIds = [...taskIds, task.id];
      setDraftTasks(tasks);
      setTaskIds(selectedTaskIds);
      setNewTask("");
    }
    await prepForm.perform(async () => {
      // 준비에서 새로 적은 할 일은 고른 것만 먼저 만들고, 그다음 준비를 저장합니다.
      for (const task of tasks.filter((item) =>
        selectedTaskIds.includes(item.id),
      )) {
        await save("tasks", task);
        // 만든 할 일은 바로 초안에서 빼야, 뒤에서 막혀 다시 저장할 때 같은 할 일을 또 보내지 않아요.
        setDraftTasks((drafts) => drafts.filter((item) => item.id !== task.id));
      }
      setDraftTasks([]);
      await savePreparation(
        {
          ...prepBase.current,
          goal: goal.trim(),
          taskIds: selectedTaskIds,
          versionIds,
          questionIds: selectedIds,
        },
        questions.filter((item) => selectedIds.includes(item.id)),
      );
      setPreparing(false);
      toast.success(t("미팅 준비를 저장했어요"));
    });
  }
  // 준비 목록 순서 바꾸기. 다른 내용은 건드리지 않고 순서만 저장해요.
  async function reorderPrepared(
    field: "questionIds" | "taskIds",
    visibleIds: string[],
  ) {
    const current = latest.current;
    await savePreparation(
      { ...current, [field]: reorderIds(current[field], visibleIds) },
      [],
    );
  }
  /**
   * 준비 체크·빼기를 누른 순서대로 하나씩 저장합니다. 도구를 잠그지 않아 키보드 초점이 그대로 남고,
   * 각 저장은 앞 저장이 돌려준 기록에서 계산해 충돌하지 않아요. 실패하면 알리고 다음 저장을 이어 가요.
   */
  function oneAtATime(
    change: (meeting: Meeting) => Meeting,
    after?: () => void,
  ) {
    const run = preparationQueue.current.then(async () => {
      try {
        latest.current = await savePreparation(change(latest.current), []);
        after?.();
      } catch (error) {
        toast.error(friendlyError(error));
      }
    });
    preparationQueue.current = run;
    return run;
  }
  // 준비함 표시는 미팅에만 남기고 할 일·질문 상태는 바꾸지 않아요(07 3단계).
  function togglePreparedItem(id: string) {
    return oneAtATime((meeting) => togglePrepared(meeting, id));
  }
  function removeFromPreparation(
    field: "taskIds" | "questionIds",
    id: string,
  ) {
    // 되돌리기는 뺀 항목 하나만 원래 자리에 되돌려요. 그 사이에 바꾼 다른 준비 내용은 그대로 둡니다.
    let index = -1;
    let wasPrepared = false;
    return oneAtATime(
      (meeting) => {
        index = meeting[field].indexOf(id);
        wasPrepared = (meeting.preparedIds ?? []).includes(id);
        return {
          ...meeting,
          [field]: meeting[field].filter((item) => item !== id),
          preparedIds: (meeting.preparedIds ?? []).filter(
            (item) => item !== id,
          ),
        };
      },
      () =>
        toast.success(t("준비에서 뺐어요."), {
          duration: 6000,
          action: {
            label: t("되돌리기"),
            onClick: () =>
              void oneAtATime((meeting) => {
                const ids = meeting[field].filter((item) => item !== id);
                const at = index < 0 ? ids.length : Math.min(index, ids.length);
                const prepared = (meeting.preparedIds ?? []).filter(
                  (item) => item !== id,
                );
                return {
                  ...meeting,
                  [field]: [...ids.slice(0, at), id, ...ids.slice(at)],
                  preparedIds: wasPrepared ? [...prepared, id] : prepared,
                };
              }),
          },
        }),
    );
  }
  function openEntry(
    kind: "feedback" | "decision" | "question",
    existing?: Decision,
    preset?: { text: string; source?: AudioSource },
  ) {
    entryBase.current = existing ?? recordBase(researchId);
    setEditingDecision(existing ?? null);
    const field = memoField.current;
    const draft = preset
      ? entryFromSelection(preset.text)
      : !existing && field
        ? entryFromSelection(
            field.value.slice(field.selectionStart, field.selectionEnd),
          )
        : null;
    setEntryFrom(draft ? (preset ? "transcript" : "memo") : null);
    setEntrySource(preset?.source ?? null);
    setEntry(kind);
    setEntryTitle(kind === "feedback" ? (draft?.title ?? "") : "");
    setEntryBody(existing?.text ?? draft?.body ?? "");
    setEntryReason(existing?.reason ?? "");
    setEntryReplaces(existing?.replacesId ?? "");
    entryForm.setError(null);
  }
  async function storeEntry(event: React.FormEvent) {
    event.preventDefault();
    if (!entryBody.trim() || (entry === "feedback" && !entryTitle.trim())) {
      entryForm.setError(
        entry === "feedback"
          ? t("제목과 피드백 내용을 입력해 주세요.")
          : t("내용을 입력해 주세요."),
      );
      return;
    }
    await entryForm.perform(async () => {
      entryBase.current ??= recordBase(researchId);
      // 원문에서 만든 항목은 공개 범위를 직접 정합니다(04 §5.2): 전사는 늘 나만 보기,
      // 메모는 그 기록을 따름. 고친 결정은 원래 값을 그대로 둡니다.
      const visibility: { visibility?: "private" | "shared" } = editingDecision
        ? {}
        : entryFrom === "transcript"
          ? { visibility: "private" }
          : entryFrom === "memo"
            ? { visibility: latest.current.visibility ?? "private" }
            : {};
      const base = { ...entryBase.current, ...visibility };
      if (entry === "feedback")
        await save("feedback", {
          ...base,
          origin: "manual",
          meetingId: meeting.id,
          title: entryTitle.trim(),
          body: entryBody.trim(),
          notes: "",
          status: "unprocessed",
          ...(entrySource ? { audioSource: entrySource } : {}),
        });
      else if (entry === "decision")
        await save("decisions", {
          ...base,
          origin: editingDecision?.origin ?? "manual",
          meetingId: meeting.id,
          text: entryBody.trim(),
          reason: entryReason.trim() || undefined,
          replacesId: entryReplaces || undefined,
        });
      else {
        const q: Question = {
          ...base,
          origin: "manual",
          meetingId: meeting.id,
          text: entryBody.trim(),
          status: "open",
        };
        await savePreparation(
          {
            ...latest.current,
            questionIds: [...new Set([...latest.current.questionIds, q.id])],
          },
          [q],
        );
      }
      setEntry(null);
      toast.success(t("저장했어요"));
    });
  }
  async function toggleQuestion(question: Question) {
    try {
      await save("questions", {
        ...question,
        status: question.status === "resolved" ? "open" : "resolved",
      });
    } catch (e) {
      toast.error(
        e instanceof Error
          ? e.message
          : t("질문 상태를 바꾸지 못했어요. 다시 시도해 주세요."),
      );
    }
  }
  const allQuestions = [
    ...data.questions.filter((item) => item.researchId === researchId),
    ...draftQuestions,
  ];
  return (
    <div
      className="student-page"
      data-paper-head={paper !== "off" || undefined}
      data-meeting-paper={paperMeeting ? paper : undefined}
    >
      <RecordHeader
        paper={paper !== "off"}
        meeting={meeting}
        mode={viewMode}
        view={tab}
        onView={(next) => void changeTab(next)}
        onEditInfo={() => {
          metaBase.current = meeting;
          setMeta({
            title: meeting.title,
            date: meeting.date ?? "",
            time: meeting.time ?? "",
            status: meeting.status,
          });
          metaForm.setError(null);
          setEditingMeta(true);
        }}
        onStartRecording={() => {
          // 이름 그대로 바로 시작해요(처음 한 번은 동의 창). 탭만 옮기면 같은 버튼을 두 번 누르게 됩니다.
          void changeTab("record").then(() => {
            setAutoStart(true);
            window.setTimeout(
              () =>
                revealSection(
                  document.getElementById("meeting-recording"),
                  "auto",
                ),
              50,
            );
          });
        }}
      />
      <Tabs
        className="tabs-line meeting-stage-tabs"
        label={t("미팅 탭")}
        value={tab}
        onChange={(value) => void changeTab(value as MeetingTab)}
        options={[
          ...(written
            ? []
            : [{ value: "prepare", label: stageLabel("prepare", t("준비")) }]),
          { value: "record", label: stageLabel("record", t("기록")) },
          { value: "organize", label: stageLabel("organize", t("정리")) },
        ]}
      />
      {/* 탭과 본문은 하나의 상태예요. 고른 탭의 본문만 보여 줍니다(D26, MB-02). */}
      <div className="meeting-tab-panel" role="tabpanel" aria-label={tabName(tab)}>
        {tab === "prepare" && !written && (
          <div id="meeting-prepare" className="record-columns">
              <div className="record-with-side">
                <div className="meeting-preparation" data-beside={besideTasks.length > 0 || undefined}>
                  {/* 목표 → 질문 → 자료 → 할 일(D-PRD-17). 홈의 다음 미팅 지정은 머리의 ⋯ 메뉴 한 곳에 둡니다. */}
                  <section className="surface preparation-goal">
                    <div className="section-heading">
                      <h2>{t("미팅 목표")}</h2>
                      <span className="section-heading-actions">
                        {/* 홈의 다음 미팅 카드와 같은 막대: 질문과 할 일 가운데 준비한 개수 */}
                        {openPrepared.length + linkedTasks.length > 0 && (
                          <ReadyBar
                            ready={
                              [...openPrepared, ...linkedTasks].filter((item) =>
                                preparedSet.has(item.id),
                              ).length
                            }
                            total={openPrepared.length + linkedTasks.length}
                          />
                        )}
                        {!!meeting.goal && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={beginPreparation}
                          >
                            <Icon name="edit" size={16} />
                            {t("준비 편집")}
                          </Button>
                        )}
                      </span>
                    </div>
                    {/* 비어 있으면 상태 문장 대신 바로 적을 수 있는 단추를 둬요(MTG-13). */}
                    {meeting.goal ? (
                      <p className="preparation-goal-text">{meeting.goal}</p>
                    ) : (
                      <Button
                        className="preparation-goal-add"
                        variant="outline"
                        onClick={beginPreparation}
                      >
                        <Icon name="edit" size={16} />
                        {t("목표 적기")}
                      </Button>
                    )}
                  </section>
                  <PrepareSide
                    meeting={meeting}
                    notes={
                      besideTasks.length > 0 && (
                        <TaskNotes
                          notes={besideTasks}
                          meetingId={meeting.id}
                          pointed={pointed}
                          onPoint={setPointed}
                        />
                      )
                    }
                  />
                  <div className="preparation-columns">
                    <section
                      className="surface preparation-questions"
                      data-folded={folded("questions")}
                    >
                      <div className="section-heading">
                        {sectionFold("questions", t("물어볼 질문"))}
                        <h2>
                          {t("물어볼 질문")}
                          <SectionCount value={openPrepared.length} />
                        </h2>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEntry("question")}
                        >
                          <Icon name="plus" size={16} />
                          {t("질문 추가")}
                        </Button>
                      </div>
                      {openPrepared.length ? (
                        <SortableList
                          items={openPrepared}
                          getKey={(question) => question.id}
                          label={t("물어볼 질문 순서")}
                          itemName={(question) => question.text.slice(0, 40)}
                          onCommit={(ids) =>
                            reorderPrepared("questionIds", ids)
                          }
                          renderItem={(question) => (
                            <div
                              className="prepare-row"
                            >
                              <Checkbox
                                checked={preparedSet.has(question.id)}
                                aria-label={t("{title} 준비함", {
                                  title: question.text.slice(0, 40),
                                })}
                                onCheckedChange={() =>
                                  void togglePreparedItem(question.id)
                                }
                              />
                              <div className="student-question-row">
                                <p>{question.text}</p>
                              </div>
                            </div>
                          )}
                          renderActions={(question) => (
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              aria-label={t("{title} 준비에서 빼기", {
                                title: question.text.slice(0, 40),
                              })}
                              onClick={() =>
                                void removeFromPreparation(
                                  "questionIds",
                                  question.id,
                                )
                              }
                            >
                              <Icon name="close" size={14} />
                            </Button>
                          )}
                        />
                      ) : null}
                    </section>
                    <section
                      className="surface preparation-materials"
                      data-folded={folded("materials")}
                    >
                      <div className="section-heading">
                        {sectionFold("materials", t("보여줄 자료"))}
                        <h2>
                          {t("보여줄 자료")}
                          <SectionCount value={linkedVersions.length} />
                        </h2>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={beginPreparation}
                        >
                          <Icon name="plus" size={16} />
                          {t("자료 고르기")}
                        </Button>
                      </div>
                      {linkedVersions.length ? (
                        linkedVersions.map((version) => (
                          <Link
                            className="student-simple-row prepare-material"
                            key={version.id}
                            to={`/r/${researchId}/materials/${version.materialId}?version=${version.id}`}
                            state={back(meeting.title)}
                          >
                            <FileGlyph fileName={version.fileName} size="lg" />
                            <span className="grow">
                              <strong>{version.fileName}</strong>
                              <small>
                                {t("{type} · 버전 {number}", {
                                  type:
                                    fileTypeLabel(version.fileName) ?? t("파일"),
                                  number: version.number,
                                })}
                              </small>
                            </span>
                            <Icon name="chevron-right" size={16} />
                          </Link>
                        ))
                      ) : null}
                    </section>
                    <section
                      className="surface preparation-tasks"
                      data-folded={folded("tasks")}
                    >
                      <div className="section-heading">
                        {sectionFold("tasks", t("할 일"))}
                        <h2>
                          {t("할 일")}
                          <SectionCount value={linkedTasks.length} />
                        </h2>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={beginPreparation}
                        >
                          <Icon name="plus" size={16} />
                          {t("할 일 고르기")}
                        </Button>
                      </div>
                      {linkedTasks.length ? (
                        <SortableList
                          items={linkedTasks}
                          getKey={(task) => task.id}
                          label={t("이번 미팅 할 일 순서")}
                          itemName={(task) => task.title}
                          onCommit={(ids) => reorderPrepared("taskIds", ids)}
                          renderItem={(task) => (
                            <div
                              className="prepare-row"
                              onPointerEnter={marked.has(task.id) ? () => setPointed(task.id) : undefined}
                              onPointerLeave={marked.has(task.id) ? () => setPointed((cur) => (cur === task.id ? null : cur)) : undefined}
                              onFocus={marked.has(task.id) ? () => setPointed(task.id) : undefined}
                              onBlur={marked.has(task.id) ? () => setPointed((cur) => (cur === task.id ? null : cur)) : undefined}
                            >
                            <Checkbox
                              checked={preparedSet.has(task.id)}
                              aria-label={t("{title} 준비함", {
                                title: task.title,
                              })}
                              onCheckedChange={() =>
                                void togglePreparedItem(task.id)
                              }
                            />
                            <Link
                              className="student-simple-row"
                              to={`/r/${researchId}/tasks/${task.id}`}
                              state={back(meeting.title)}
                            >
                              <strong className="grow">
                                {marked.has(task.id) ? (
                                  <NoteMark id={task.id} pointed={pointed === task.id}>
                                    {task.title}
                                  </NoteMark>
                                ) : (
                                  task.title
                                )}
                              </strong>
                              <span className="prepare-row-end">
                                <PreparedTaskDue task={task} />
                              </span>
                            </Link>
                            </div>
                          )}
                          renderActions={(task) => (
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              aria-label={t("{title} 준비에서 빼기", {
                                title: task.title,
                              })}
                              onClick={() =>
                                void removeFromPreparation("taskIds", task.id)
                              }
                            >
                              <Icon name="close" size={14} />
                            </Button>
                          )}
                        />
                      ) : null}
                    </section>
                  </div>
                </div>
              </div>
          </div>
        )}
        {tab === "record" && (
        <div className="record-columns">
          <div
            ref={paperRef}
            className="record-with-side"
            data-paper-record={paperRecord || undefined}
            data-notes={showNotes || undefined}
            data-story={showNotes ? "" : undefined}
          >
            <section
              id={written ? "meeting-recording" : undefined}
              className="surface memo-surface"
            >
              {/* 서면 피드백 기록에는 녹음·전사가 없습니다(04 §5.5). */}
              {!written && (
                <RecordingPanel
                  key={meeting.id}
                  researchId={meeting.researchId}
                  meetingId={meeting.id}
                  openTranscript={wantsTranscript}
                  autoStart={autoStart}
                  onAutoStarted={() => setAutoStart(false)}
                  onMemoStart={() => {
                    const field = memoField.current;
                    if (!field) return;
                    field.focus();
                    field.scrollIntoView({ block: "nearest" });
                  }}
                  onAppend={(text) => {
                    if ((draftMemo.current + text).length > 50000)
                      throw new Error(
                        t(
                          "메모는 50,000자까지 쓸 수 있어요. 필요한 부분만 붙여 넣어 주세요.",
                        ),
                      );
                    setMemo(draftMemo.current + text);
                  }}
                  onPick={(pick: TranscriptPick) => {
                    if (pick.kind === "task") {
                      const text = pick.text.trim();
                      if (!text || openSameQuoteTask(text)) return;
                      const record = recordBase(researchId);
                      void save("tasks", {
                        ...record,
                        origin: "manual",
                        title: titleFromText(text),
                        description: text.length > 80 ? text : "",
                        status: "todo",
                        dueDate: null,
                        priority: "normal",
                        visibility: "private",
                        feedbackIds: [],
                        sourceRecordId: meeting.id,
                        sourceQuote: text,
                      } as Task)
                        .then((stored) => {
                          toast.success(t("할 일을 만들었어요."), {
                            duration: 6000,
                            action: {
                              label: t("보기"),
                              onClick: () => {
                                const next = new URLSearchParams(
                                  window.location.search,
                                );
                                next.set("detail", `task:${stored.id}`);
                                navigate(
                                  { search: `?${next.toString()}` },
                                  { state: { layer: "detail", depth: 1 } },
                                );
                              },
                            },
                            cancel: {
                              label: t("되돌리기"),
                              onClick: () =>
                                void remove("tasks", stored.id).catch((error) =>
                                  toast.error(friendlyError(error)),
                                ),
                            },
                          });
                        })
                        .catch((error) => toast.error(friendlyError(error)));
                      return;
                    }
                    openEntry(pick.kind, undefined, {
                      text: pick.text,
                      source: pick.source,
                    });
                  }}
                />
              )}
              {/* 좁은 폭에서는 녹음 칸과 이 메모 칸 사이에 요약·피드백 단추 줄이 들어가 한 덩어리로 묶어 둡니다. */}
              <div className="memo-body">
              <div className="section-heading">
                <h2>{paperRecord ? <RecordSource kind="memo" /> : written ? t("받은 서면 피드백") : t("미팅 메모")}</h2>
                {/* 고를 문장이 생긴 뒤에만 알려 줘요. 빈 칸 위에 설명을 먼저 쌓지 않습니다. */}
                {!!memo.trim() && (
                  <p className="memo-hint">
                    {t("문장을 선택하면 피드백이나 할 일로 남길 수 있어요.")}
                  </p>
                )}
                <span role="status" className={`save-state ${memoState}`}>
                  {(memoTouched || memoState === "error") && (
                    <>
                      <span />
                      {memoState === "saved"
                        ? mode === "preview"
                          ? t("이 브라우저에 저장됨")
                          : t("저장됨")
                        : memoState === "saving"
                          ? t("저장 중")
                          : memoState === "error"
                            ? t("저장 실패")
                            : t("작성 중")}
                    </>
                  )}
                </span>
              </div>
              <div className="selection-host memo-marked" ref={memoHost}>
                {/* 형광펜은 글 칸 뒤에 같은 글을 그려 칠합니다(글 칸 안에는 표시를 넣을 수 없음). */}
                <div
                  className="memo-backdrop"
                  aria-hidden="true"
                  ref={memoBackdrop}
                >
                  {memoPieces(
                    memo,
                    relocateMarks(meeting.memoMarks, meeting.memo, memo),
                    anchors,
                  ).map((piece) => (
                    <MemoPieceView
                      key={piece.start}
                      piece={piece}
                      pointed={pointed}
                      paper={showNotes && sourceItems.feedback.some((item) => piece.anchors.includes(item.id))}
                      inlineNum={showNotes}
                      settled={isSettled(piece)}
                    />
                  ))}
                  {"\n"}
                </div>
                {/* 번호만 글 칸 위에 올려 누를 수 있게 합니다(04 §5.3). */}
                {anchors.length > 0 && (
                  <div className="memo-backdrop memo-overlay" ref={memoOverlay}>
                    {memoPieces(memo, undefined, anchors).map((piece) => (
                      <MemoPieceView
                        key={piece.start}
                        piece={piece}
                        inlineNum={showNotes}
                        settled={isSettled(piece)}
                        onOpen={(number) => {
                          const anchor = anchors.find(
                            (item) => item.number === number,
                          );
                          if (anchor) openAnchor(anchor.kind, anchor.id);
                        }}
                      />
                    ))}
                    {"\n"}
                  </div>
                )}
                <textarea
                  ref={memoField}
                  onPointerMove={showNotes ? (event) => {
                    const marks = memoBackdrop.current?.querySelectorAll<HTMLElement>("[data-story-ids]");
                    const match = marks && Array.from(marks).find((mark) =>
                      Array.from(mark.getClientRects()).some((rect) =>
                        event.clientX >= rect.left && event.clientX <= rect.right &&
                        event.clientY >= rect.top && event.clientY <= rect.bottom));
                    setPointed(match?.dataset.storyIds?.split(" ")[0] ?? null);
                  } : undefined}
                  onPointerLeave={showNotes ? () => setPointed(null) : undefined}
                  onScroll={(event) => {
                    if (memoBackdrop.current)
                      memoBackdrop.current.scrollTop =
                        event.currentTarget.scrollTop;
                    if (memoOverlay.current)
                      memoOverlay.current.scrollTop =
                        event.currentTarget.scrollTop;
                  }}
                  className="meeting-memo"
                  aria-label={
                    written ? t("받은 서면 피드백 원문") : t("미팅 원문 메모")
                  }
                  value={memo}
                  onCompositionStart={() => {
                    composingMemo.current = true;
                  }}
                  onCompositionEnd={(e) => {
                    composingMemo.current = false;
                    draftMemo.current = e.currentTarget.value;
                    setMemo(e.currentTarget.value);
                    setMemoTick((v) => v + 1);
                  }}
                  onChange={(e) => {
                    draftMemo.current = e.target.value;
                    setMemo(e.target.value);
                  }}
                  onBlur={() => {
                    void commitMemo();
                  }}
                  onMouseUp={pickMarkAt}
                  onKeyDown={() => setEraseAt(null)}
                  placeholder={
                    written
                      ? t("받은 서면 피드백 원문을 붙여 넣거나 이어서 정리해 주세요.")
                      : t("예: 교수님 피드백, 결정한 내용, 다시 확인할 질문")
                  }
                />
                <SelectionToolbar
                  anchor={eraseAt}
                  onDismiss={() => setEraseAt(null)}
                  label={t("형광펜")}
                  actions={
                    eraseAt
                      ? [
                          // 누른 형광펜의 종류를 바꾸거나 지웁니다(6단계).
                          ...(markKindOptions(
                            eraseAt.kind,
                            (kind) =>
                              void eraseMark(eraseAt.start, eraseAt.end, kind),
                          ).options ?? []),
                          {
                            key: "erase",
                            icon: "close",
                            label: t("형광펜 지우기"),
                            onSelect: () =>
                              void eraseMark(eraseAt.start, eraseAt.end),
                          },
                        ]
                      : []
                  }
                />
                <SelectionToolbar
                  anchor={memoSelection.anchor}
                  onDismiss={memoSelection.clear}
                  label={t("고른 메모로 기록 만들기")}
                  actions={[
                    {
                      key: "mark",
                      icon: "edit",
                      label: t("형광펜"),
                      onSelect: () => void toggleMemoMark(),
                      ...markKindOptions(
                        memoPickedKind(),
                        (kind) => void toggleMemoMark(kind),
                      ),
                    },
                    {
                      key: "feedback",
                      icon: "plus",
                      label: t("피드백"),
                      onSelect: () => void quickCreate("feedback"),
                    },
                    {
                      key: "task",
                      icon: "plus",
                      label: t("할 일"),
                      onSelect: () => void quickCreate("task"),
                    },
                    {
                      key: "decision",
                      icon: "plus",
                      label: t("결정"),
                      onSelect: () => void quickCreate("decision"),
                    },
                    {
                      key: "question",
                      icon: "plus",
                      label: t("질문"),
                      onSelect: () => void quickCreate("question"),
                    },
                  ]}
                />
              </div>
              {/* 긴 메모를 쓰는 동안에도 저장 실패와 이유가 보이도록 화면 아래에 붙입니다. */}
              <div className={memoState === "error" ? "memo-save-error" : undefined}>
                <ErrorNotice error={memoError} />
                {memoConflict ? (
                  <div className="stack">
                    <Disclosure
                      className="student-details"
                      summary={t("저장본과 비교하기 · 원문 v{revision}", {
                        revision: meeting.memoRevision,
                      })}
                    >
                      <p className="student-body-text">
                        {meeting.memo || t("저장된 메모가 없어요.")}
                      </p>
                    </Disclosure>
                    <div className="button-row">
                      <Button variant="outline" onClick={loadSavedMemo}>
                        {t("저장본으로 바꾸기")}
                      </Button>
                      <Button
                        disabled={memoState === "saving"}
                        onClick={() => void commitMemo(true)}
                      >
                        {t("내 작성 내용으로 저장")}
                      </Button>
                    </div>
                  </div>
                ) : (
                  memoState === "error" && (
                    <div className="button-row">
                      <Button variant="outline" onClick={() => void commitMemo()}>
                        {t("다시 저장")}
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() =>
                          void refresh().catch((e) =>
                            toast.error(
                              e instanceof Error
                                ? e.message
                                : t(
                                    "저장본을 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.",
                                  ),
                            ),
                          )
                        }
                      >
                        {t("최신 저장본 확인")}
                      </Button>
                    </div>
                  )
                )}
              </div>
              {hasRecord && (
              <div className="memo-actions">
                <span className="meta">
                  {t("{count}자", { count: memo.length.toLocaleString() })}
                </span>
                {/* 메모 다음 걸음(시안 A): 정리 탭으로 넘어가 할 일·질문·결정을 고릅니다. */}
                <Button
                  variant="link"
                  size="sm"
                  onClick={() => void changeTab("organize")}
                >
                  {t("정리하기")}
                </Button>
              </div>
              )}
              </div>
            </section>
            {/* 아직 적은 것도 녹음도 없으면 요약과 피드백도 없으므로 칸을 만들지 않아요(N21). */}
            {(hasRecord || hasPrepared) && (
            <FoldableSide
              paper={showNotes}
              showAll={!anchors.some((anchor) => anchor.kind === "feedback")}
              parts={[
                ...(hasRecord
                  ? [
                      { id: "summary", label: t("요약") },
                      {
                        id: "work",
                        label: t("피드백"),
                        count: sourceItems.feedback.length,
                        left: sourceItems.openFeedback,
                      },
                      ...(memoMarks.length
                        ? [
                            {
                              id: "marks",
                              label: t("형광펜"),
                              count: memoMarks.length,
                            },
                          ]
                        : []),
                    ]
                  : []),
                ...(hasPrepared
                  ? [{ id: "prepared", label: t("준비한 것") }]
                  : []),
              ]}
            >
              <RecordSide
                paper={showNotes}
                preparedOnly={!hasRecord}
                meeting={meeting}
                numbers={anchorNumbers}
                onPoint={setPointed}
                pointed={pointed}
                organize={organize}
                memoText={memo}
                onAddFeedback={() => openEntry("feedback")}
                onAddDecision={() => openEntry("decision")}
                onAddQuestion={() => openEntry("question")}
                onShowPreparation={() => void changeTab("prepare")}
                onShowOrganize={() => void changeTab("organize")}
                marks={memoMarks.map((mark) => ({
                  start: mark.start,
                  end: mark.end,
                  kind: readMarkKind(mark.kind),
                  text: memo.slice(mark.start, mark.end),
                }))}
                onPickMark={(mark) => {
                  // 메모 칸에서 그 자리를 골라 보이게 합니다(새 형광펜을 만들지 않음).
                  const field = memoField.current;
                  if (!field) return;
                  field.focus();
                  field.setSelectionRange(mark.start, mark.end);
                  field.scrollIntoView({ block: "nearest" });
                }}
              />
            </FoldableSide>
            )}
          </div>
        </div>
        )}
        {tab === "organize" && (
        <div id="meeting-decisions" className="meeting-organize" ref={besideTasks.length ? paperRef : undefined}
          data-beside={(besideTasks.length > 0 && !organize.suggestions.length) || undefined}>
          <div className="organize-main">
          {/* 서면 피드백은 정리 탭이 먼저 열려요. 받은 글을 위에 두어 읽으면서 정리합니다. */}
          {written && memo.trim() && (
            <section className="written-source" aria-label={t("받은 글")}>
              <p>{memo.trim()}</p>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void changeTab("record")}
              >
                {t("기록에서 보기")}
              </Button>
            </section>
          )}
          <NextPlan
            meeting={meeting}
            organize={organize}
            marked={organize.suggestions.length ? undefined : marked}
            canRun={!!memo.trim() || organize.hasMyRecording}
          />
          <div className="meeting-outcomes">
          <section className="surface organize-questions">
            <div className="section-heading">
              {/* 개수는 아직 여쭤볼(미해결) 질문만 셉니다. 해결한 줄은 아래에 '해결됨'으로 남아요. */}
              <h2>
                {t("질문")}
                <SectionCount
                  value={
                    linkedQuestions.filter((q) => q.status === "open").length
                  }
                />
              </h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => openEntry("question")}
              >
                <Icon name="plus" size={16} />
                {t("질문 추가")}
              </Button>
            </div>
            {linkedQuestions.length > 0 && (
              <ol className="outcome-list">
                {linkedQuestions.map((question) => {
                  const resolved = question.status === "resolved";
                  return (
                    <OutcomeRow
                      key={question.id}
                      detail={{ kind: "question", id: question.id }}
                      muted={resolved}
                      lead={
                        <button
                          type="button"
                          className="log-circle"
                          aria-pressed={resolved}
                          aria-label={
                            resolved
                              ? t("{text} 다시 열기", { text: question.text })
                              : t("{text} 해결", { text: question.text })
                          }
                          onClick={() => void toggleQuestion(question)}
                        >
                          {resolved && <Icon name="check" size={12} />}
                        </button>
                      }
                      notes={
                        question.origin && (
                          <small>{originLabels[question.origin]}</small>
                        )
                      }
                      actions={
                        resolved
                          ? []
                          : [
                              {
                                icon: "calendar",
                                label: t("다른 미팅 준비에 추가"),
                                onClick: () => {
                                  setLinkQuestionId(question.id);
                                  setTargetMeetingId("");
                                  questionForm.setError(null);
                                },
                              },
                            ]
                      }
                    >
                      {question.text}
                    </OutcomeRow>
                  );
                })}
              </ol>
            )}
          </section>
          <section className="surface organize-decisions">
            <div className="section-heading">
              <h2>
                {t("결정 사항")}
                <SectionCount value={decisions.length} />
              </h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => openEntry("decision")}
              >
                <Icon name="plus" size={16} />
                {t("결정 추가")}
              </Button>
            </div>
            {decisions.length > 0 && (
              <ol className="outcome-list">
                {decisions.map(({ decision, replaces, replacedBy }) => (
                  <OutcomeRow
                    key={decision.id}
                    detail={{ kind: "decision", id: decision.id }}
                    muted={!!replacedBy}
                    lead={<Icon name="decision" size={20} />}
                    notes={
                      <>
                        {decision.origin && (
                          <small>{originLabels[decision.origin]}</small>
                        )}
                        {decision.reason && (
                          <small>
                            {t("이유: {reason}", { reason: decision.reason })}
                          </small>
                        )}
                        {replaces && (
                          <small>
                            {t("이전 결정: {text}", { text: replaces.text })}
                          </small>
                        )}
                        {replacedBy && (
                          <small>
                            {t("이후 바뀜: {text}", { text: replacedBy.text })}
                          </small>
                        )}
                      </>
                    }
                    actions={[
                      {
                        icon: "edit",
                        label: t("편집"),
                        onClick: () => openEntry("decision", decision),
                      },
                      {
                        icon: "plus",
                        label: t("할 일에 추가"),
                        onClick: () => openTaskFrom(decision),
                      },
                    ]}
                  >
                    {decision.text}
                  </OutcomeRow>
                ))}
              </ol>
            )}
          </section>
          </div>
          </div>
          {besideTasks.length > 0 && !organize.suggestions.length && (
            <aside className="organize-notes" aria-label={t("할 일에 연결된 의견")}>
              <TaskNotes notes={besideTasks} meetingId={meeting.id} />
            </aside>
          )}
        </div>
        )}
      </div>
      <FormDialog
        busy={prepForm.saving}
        open={preparing}
        onOpenChange={(open) => {
          if (!prepForm.saving) setPreparing(open);
        }}
        title={t("미팅 준비 편집")}
        description={t(
          "여기서 고르거나 빼도 기존 할 일과 자료는 바뀌지 않아요. 새로 적은 할 일은 저장할 때 만들어져요.",
        )}
      >
        <form noValidate onSubmit={storePreparation}>
          <DialogBody>
            <label className="field">
              <span className="field-name">
                {t("보여줄 결과")} <span className="required-mark">*</span>
              </span>
              <Textarea
                value={goal}
                maxLength={5000}
                onChange={(e) => setGoal(e.target.value)}
                placeholder={t("예: 비교 기준 3가지를 정리한 선행연구 표")}
                required
              />
            </label>
            <div className="student-picker">
              <h3>{t("할 일")}</h3>
              {data.tasks
                .filter((item) => item.researchId === researchId)
                .map((task) => (
                  <label
                    className="student-choice-row"
                    key={task.id}
                    htmlFor={`${choiceId}-task-${task.id}`}
                  >
                    <Checkbox
                      id={`${choiceId}-task-${task.id}`}
                      checked={taskIds.includes(task.id)}
                      onCheckedChange={(next) =>
                        setTaskIds((ids) =>
                          next
                            ? [...ids, task.id]
                            : ids.filter((id) => id !== task.id),
                        )
                      }
                    />
                    <span>
                      {task.title}
                      <small>
                        {taskLabels[task.status]} ·{" "}
                        {task.dueDate
                          ? formatDate(task.dueDate)
                          : t("기한 미정")}
                      </small>
                    </span>
                  </label>
                ))}
              {draftTasks.map((task) => (
                <label
                  className="student-choice-row"
                  key={task.id}
                  htmlFor={`${choiceId}-draft-${task.id}`}
                >
                  <Checkbox
                    id={`${choiceId}-draft-${task.id}`}
                    checked={taskIds.includes(task.id)}
                    onCheckedChange={(next) =>
                      setTaskIds((ids) =>
                        next
                          ? [...ids, task.id]
                          : ids.filter((id) => id !== task.id),
                      )
                    }
                  />
                  <span>
                    {task.title}
                    <small>{t("새 할 일 · 저장하면 만들어져요")}</small>
                  </span>
                </label>
              ))}
              <div className="inline-form">
                <Input
                  value={newTask}
                  maxLength={300}
                  onChange={(e) => setNewTask(e.target.value)}
                  placeholder={t("예: 비교 기준 표에 근거 문헌 추가")}
                  aria-label={t("준비에 추가할 새 할 일")}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      if (!isImeComposing(e)) addDraftTask();
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  aria-label={t("새 할 일 추가")}
                  onClick={addDraftTask}
                >
                  <Icon name="plus" size={16} />
                </Button>
              </div>
            </div>
            <div className="student-picker">
              <h3>{t("보여줄 자료")}</h3>
              {data.versions
                .filter((v) => v.researchId === researchId)
                .map((version) => (
                  <label
                    className="student-choice-row"
                    key={version.id}
                    htmlFor={`${choiceId}-version-${version.id}`}
                  >
                    <Checkbox
                      id={`${choiceId}-version-${version.id}`}
                      checked={versionIds.includes(version.id)}
                      onCheckedChange={(next) =>
                        setVersionIds((ids) =>
                          next
                            ? [...ids, version.id]
                            : ids.filter((id) => id !== version.id),
                        )
                      }
                    />
                    <span>
                      {version.fileName}
                      <small>
                        {t("{type} · 버전 {number}", {
                          type: fileTypeLabel(version.fileName) ?? t("파일"),
                          number: version.number,
                        })}
                      </small>
                    </span>
                  </label>
                ))}
              {!data.versions.some((v) => v.researchId === researchId) && (
                <InlineEmpty>
                  {t(
                    "아직 올린 파일이 없어요. 여기서 바로 PDF를 올릴 수 있어요.",
                  )}
                </InlineEmpty>
              )}
              <QuickPdfUpload
                researchId={researchId}
                onUploaded={(version) =>
                  setVersionIds((ids) => [...new Set([...ids, version.id])])
                }
              />
            </div>
            <div className="student-picker">
              <h3>{t("물어볼 질문")}</h3>
              {allQuestions
                .filter(
                  (q) => q.status === "open" || questionIds.includes(q.id),
                )
                .map((question) => (
                  <label
                    className="student-choice-row"
                    key={question.id}
                    htmlFor={`${choiceId}-question-${question.id}`}
                  >
                    <Checkbox
                      id={`${choiceId}-question-${question.id}`}
                      checked={questionIds.includes(question.id)}
                      onCheckedChange={(next) =>
                        setQuestionIds((ids) =>
                          next
                            ? [...ids, question.id]
                            : ids.filter((id) => id !== question.id),
                        )
                      }
                    />
                    <span>{question.text}</span>
                  </label>
                ))}
              <div className="inline-form">
                <Input
                  value={newQuestion}
                  maxLength={2000}
                  onChange={(e) => setNewQuestion(e.target.value)}
                  placeholder={t("예: 설문 문항 수를 줄여도 될까요?")}
                  aria-label={t("준비에 추가할 질문")}
                  onKeyDown={(e) => {
                    // 한글 조합을 끝내는 Enter로 질문이 덜 쓴 채 추가되지 않게 한다.
                    if (e.key === "Enter") {
                      // Enter here adds a question; it must never submit the
                      // surrounding form, and the Enter that finishes Korean
                      // composition must not add a half-typed question.
                      e.preventDefault();
                      if (!isImeComposing(e)) addDraftQuestion();
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  aria-label={t("질문 추가")}
                  onClick={addDraftQuestion}
                  disabled={!newQuestion.trim()}
                >
                  <Icon name="plus" size={17} />
                </Button>
              </div>
            </div>
            <ErrorNotice error={prepForm.error} />
          </DialogBody>
          <SaveActions
            saving={prepForm.saving}
            onCancel={() => setPreparing(false)}
            label={t("준비 저장")}
          />
        </form>
      </FormDialog>
      <FormDialog
        busy={metaForm.saving}
        open={editingMeta}
        onOpenChange={setEditingMeta}
        title={t("미팅 정보 편집")}
      >
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void metaForm.perform(async () => {
              if (!meta.title.trim())
                throw new Error(t("미팅 이름을 입력해 주세요."));
              await save("meetings", {
                ...metaBase.current,
                title: meta.title.trim(),
                date: meta.date || null,
                time: meta.date && meta.time ? meta.time : null,
                status: meta.status,
              });
              setEditingMeta(false);
              toast.success(t("미팅 정보를 저장했어요"));
            });
          }}
        >
          <DialogBody>
            <LabeledInput
              label={t("미팅 이름")}
              required
              value={meta.title}
              onChange={(title) => setMeta((v) => ({ ...v, title }))}
            />
            <div className="form-grid">
              <LabeledInput
                label={t("날짜")}
                type="date"
                value={meta.date}
                onChange={(date) => setMeta((v) => ({ ...v, date }))}
              />
              <LabeledInput
                label={t("시각")}
                type="time"
                value={meta.time}
                onChange={(time) => setMeta((v) => ({ ...v, time }))}
                disabled={!meta.date}
              />
            </div>
            <label className="field">
              <span className="field-name">{t("미팅 상태")}</span>
              <SelectField
                className="native-select"
                value={meta.status}
                onChange={(e) =>
                  setMeta((v) => ({
                    ...v,
                    status: e.target.value as Meeting["status"],
                  }))
                }
              >
                {Object.entries(meetingLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </SelectField>
            </label>
            <p className="student-inline-note">
              {t("날짜나 상태를 바꿔도 고른 할 일의 기한은 바뀌지 않아요.")}
            </p>
            <ErrorNotice error={metaForm.error} />
          </DialogBody>
          <SaveActions
            saving={metaForm.saving}
            onCancel={() => setEditingMeta(false)}
          />
        </form>
      </FormDialog>
      <FormDialog
        busy={entryForm.saving}
        open={entry !== null}
        onOpenChange={(open) => {
          if (!open) setEntry(null);
        }}
        description={
          entryFrom === "memo"
            ? t("메모에서 고른 문장을 채워 뒀어요. 확인하고 저장하세요.")
            : entryFrom === "transcript"
              ? t("고른 문장을 넣었어요. 확인하고 저장해 주세요.")
              : editingDecision
                ? undefined
                : t("내용을 적고 저장하세요.")
        }
        title={
          entry === "feedback"
            ? t("피드백 직접 추가")
            : entry === "decision"
              ? editingDecision
                ? t("결정 사항 편집")
                : t("결정 사항 추가")
              : t("질문 추가")
        }
      >
        <form noValidate onSubmit={storeEntry}>
          <DialogBody>
            {entry === "feedback" && (
              <LabeledInput
                label={t("제목")}
                required
                value={entryTitle}
                onChange={setEntryTitle}
              />
            )}
            <label className="field">
              <span className="field-name">
                {t("내용")} <span className="required-mark">*</span>
              </span>
              <Textarea
                value={entryBody}
                maxLength={entry === "feedback" ? 20000 : 10000}
                onChange={(e) => setEntryBody(e.target.value)}
                required
                rows={5}
              />
            </label>
            {entry === "decision" && (
              <>
                <label className="field">
                  <span className="field-name">{t("이유")}</span>
                  <Textarea
                    value={entryReason}
                    maxLength={REASON_MAX}
                    onChange={(e) => setEntryReason(e.target.value)}
                    rows={2}
                    placeholder={t("왜 이렇게 정했는지 한두 문장으로 적어요.")}
                  />
                </label>
                {replaceable.length > 0 && (
                  <label className="field">
                    <span className="field-name">{t("바꾸는 이전 결정")}</span>
                    <SelectField
                      className="native-select"
                      value={entryReplaces}
                      onChange={(e) => setEntryReplaces(e.target.value)}
                    >
                      <option value="">{t("없음")}</option>
                      {replaceable.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.text.slice(0, 60)}
                        </option>
                      ))}
                    </SelectField>
                  </label>
                )}
              </>
            )}
            {entryFrom === "transcript" && (
              <p className="transcript-notice">
                {t(
                  "이 글로 만든 항목은 나만 볼 수 있어요.",
                )}
                {entry === "feedback" &&
                  (entrySource
                    ? ` ${t("피드백에서 고른 문장의 녹음을 들을 수 있어요.")}`
                    : ` ${t("이 문장에 연결할 녹음 구간이 없어요.")}`)}
              </p>
            )}
            {!editingDecision && (
              <p className="student-footnote">
                {t("직접 작성한 항목으로 저장돼요.")}
              </p>
            )}
            <ErrorNotice error={entryForm.error} />
          </DialogBody>
          <SaveActions
            saving={entryForm.saving}
            onCancel={() => setEntry(null)}
          />
        </form>
      </FormDialog>
      <FormDialog
        busy={taskForm.saving}
        open={taskFrom !== null}
        onOpenChange={(open) => {
          if (!open) setTaskFrom(null);
        }}
        title={t("할 일에 추가")}
        description={t(
          "결정 사항은 그대로 두고, 할 일 목록에 새 할 일을 만들어요. 기한과 우선순위는 할 일 화면에서 정할 수 있어요.",
        )}
      >
        <form noValidate data-own-validation onSubmit={storeTaskFrom}>
          <DialogBody>
            <LabeledInput
              label={t("할 일 이름")}
              required
              value={taskTitle}
              onChange={(value) => {
                setTaskTitle(value);
                setTaskTitleError("");
              }}
              error={taskTitleError || undefined}
              inputRef={taskTitleInput}
            />
            <p className="student-footnote">
              {t("설명에 이 미팅과 결정 사항이 함께 적혀요.")}
            </p>
            <ErrorNotice error={taskForm.error} />
          </DialogBody>
          <SaveActions
            saving={taskForm.saving}
            onCancel={() => setTaskFrom(null)}
            label={t("할 일 추가")}
          />
        </form>
      </FormDialog>
      <FormDialog
        busy={questionForm.saving}
        open={linkQuestionId !== null}
        onOpenChange={(open) => {
          if (!open) setLinkQuestionId(null);
        }}
        title={t("다른 미팅 준비에 추가")}
        description={t(
          "질문을 복사하지 않고 같은 질문을 추가해요. 해결 여부도 함께 바뀌어요.",
        )}
      >
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void questionForm.perform(async () => {
              const target = data.meetings.find(
                (m) => m.id === targetMeetingId,
              );
              if (!target || !linkQuestionId)
                throw new Error(t("미팅을 선택해 주세요."));
              await save("meetings", {
                ...target,
                questionIds: [
                  ...new Set([...target.questionIds, linkQuestionId]),
                ],
              });
              setLinkQuestionId(null);
              toast.success(t("선택한 미팅 준비에 질문을 추가했어요"));
            });
          }}
        >
          <DialogBody>
            <label className="field">
              <span className="field-name">{t("추가할 미팅")}</span>
              <SelectField
                className="native-select"
                value={targetMeetingId}
                onChange={(e) => setTargetMeetingId(e.target.value)}
                required
              >
                <option value="">{t("미팅 선택")}</option>
                {data.meetings
                  .filter(
                    (m) =>
                      m.researchId === researchId &&
                      m.id !== meeting.id &&
                      m.status !== "cancelled",
                  )
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title} · {formatDate(m.date)}
                    </option>
                  ))}
              </SelectField>
            </label>
            <ErrorNotice error={questionForm.error} />
          </DialogBody>
          <SaveActions
            saving={questionForm.saving}
            onCancel={() => setLinkQuestionId(null)}
            label={t("추가")}
          />
        </form>
      </FormDialog>
    </div>
  );
}

/** 원문 조각 하나: 형광펜·밑줄·짚기 바탕, 끝나는 항목의 번호(04 §5.3) */
function MemoPieceView({
  piece,
  pointed,
  onOpen,
  paper,
  inlineNum,
  settled,
}: {
  piece: MemoPiece;
  paper?: boolean;
  /** 여백 보기에서는 각주 숫자를 형광펜 안쪽 끝(마침표 오른쪽 어깨)에 연속으로 붙입니다. */
  inlineNum?: boolean;
  /** 이 문장의 피드백이 모두 확인을 받았으면 형광을 걷습니다. */
  settled?: boolean;
  pointed?: string | null;
  onOpen?(number: number): void;
}) {
  const className = [
    piece.anchors.length ? "memo-anchor" : "",
    pointed && piece.anchors.includes(pointed) ? "is-pointed" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const numNode =
    piece.numbers.length > 0 && (onOpen || inlineNum) ? (
      <span
        className="memo-anchor-num"
        data-settled={settled || undefined}
        data-punct={/[.?!,。]$/.test(piece.text) ? "" : undefined}
        aria-hidden={!onOpen || undefined}
      >
        <span className="memo-anchor-num-group">
          {onOpen
            ? piece.numbers.map((number) => (
                <button
                  key={number}
                  type="button"
                  aria-label={t("원문 {number}번 항목 열기", { number })}
                  onClick={() => onOpen(number)}
                >
                  {number}
                </button>
              ))
            : piece.numbers.map((number) => <span key={number}>{number}</span>)}
        </span>
      </span>
    ) : null;
  const body = piece.marked ? (
    <mark className={className || undefined} data-kind={piece.kind}
      data-settled={(paper && settled) || undefined}
      data-story-ids={paper && piece.anchors.length ? piece.anchors.join(" ") : undefined}>
      {piece.text}
      {inlineNum && numNode}
    </mark>
  ) : (
    <span className={className || undefined}
      data-settled={(paper && settled) || undefined}
      data-story-ids={paper && piece.anchors.length ? piece.anchors.join(" ") : undefined}>
      {piece.text}
      {inlineNum && numNode}
    </span>
  );
  return (
    <>
      {paper && !!piece.anchors.length && <Baseline source={piece.anchors.join(" ")} />}
      {body}
      {!inlineNum && numNode}
    </>
  );
}
