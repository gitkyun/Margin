import { t } from "@/lib/i18n";
import { useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icons";
import { MeetingSuggestions } from "@/components/margin/MeetingSuggestions";
import { AINote } from "@/components/margin/AINote";
import { usePaper } from "@/components/margin/Paper";
import { Textarea } from "@/components/ui/textarea";
import { useConfirm } from "@/components/ConfirmDialog";
import { WorkbenchLoading } from "@/pages/assistant/AssistantThinking";
import { friendlyError } from "@/lib/supabase";
import { useWorkspace } from "@/lib/workspace";
import { keepSummary } from "@/lib/meeting-summary";
import { useExperience } from "@/lib/experience";
import { useAICapabilities, resolveAISelection } from "@/lib/ai-capabilities";
import {
  AINotConfiguredError,
  useAINotConfigured,
} from "@/lib/ai-availability";
import { useAIUsage } from "@/lib/ai-usage";
import { aiUnavailableReason } from "@/lib/ai-unavailable";
import { AIUnavailableNote } from "@/components/ai/AIUnavailableNote";
import {
  formatDate,
  kstDateKey,
  uid,
  type Meeting,
  type SavedAICandidate,
  type WorkspaceData,
} from "@/lib/domain";
import { recordItems } from "@/lib/record-view";
import {
  mergeSuggestions,
  type SuggestionGroup,
} from "@/lib/organize-suggestions";

/** 이 기록에서 나온, 아직 고르지 않은 정리 제안(본인 것만 서버가 내려줌) */
export function organizeCandidates(
  meeting: Pick<Meeting, "id">,
  candidates: readonly SavedAICandidate[],
  recordingIds: ReadonlySet<string>,
): SavedAICandidate[] {
  return candidates
    .filter(
      (c) =>
        c.status === "pending" &&
        c.mode === "organize_meeting" &&
        (c.contexts?.some(
          (x) =>
            (x.kind === "meetings" && x.id === meeting.id) ||
            (x.kind === "recordings" && recordingIds.has(x.id)),
        ) ??
          false),
    )
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/**
 * D26 '끝났고 정리할 것이 남음': 고르지 않은 AI 제안이 있거나, 메모는 있는데 이 기록에서
 * 고른 할 일·결정·질문이 아직 하나도 없을 때예요. 이때 미팅을 열면 정리 탭부터 보여요.
 */
export function organizePending(
  meeting: Meeting,
  data: Pick<
    WorkspaceData,
    "aiCandidates" | "recordings" | "feedback" | "decisions" | "questions" | "tasks"
  >,
): boolean {
  const recordingIds = new Set(
    data.recordings.filter((r) => r.meetingId === meeting.id).map((r) => r.id),
  );
  const suggestions = organizeCandidates(
    meeting,
    data.aiCandidates,
    recordingIds,
  ).some((c) => c.candidate.category !== "summary");
  if (suggestions) return true;
  const items = recordItems(meeting, data);
  return (
    !!meeting.memo.trim() &&
    !items.tasks.length &&
    !items.decisions.length &&
    !items.questions.length
  );
}

/**
 * 기록 탭 요약 칸의 [요약 만들기]와 정리 탭의 [기록에서 할 일 찾기](IA v2 04 §5.4 ①, 08 §5.2).
 * 한 번 실행하면 요약과 할 일·결정·질문 제안이 함께 나옵니다.
 * 고르는 단계 없이 이 기록의 메모와 내 전사문을 보냅니다(서버가 내 전사문만 읽음).
 */
export function useOrganize(
  meeting: Meeting,
  prepare: () => Promise<Meeting | null>,
) {
  const { data, runAI, mode, user } = useWorkspace();
  const caps = useAICapabilities();
  const usage = useAIUsage();
  const notConfigured = useAINotConfigured();
  const [running, setRunning] = useState(false);
  const [startedAt, setStartedAt] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [dropped, setDropped] = useState(0);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  const recordingIds = new Set(
    data.recordings.filter((r) => r.meetingId === meeting.id).map((r) => r.id),
  );
  const mine = data.recordings.some(
    (r) =>
      r.meetingId === meeting.id && r.createdBy === user.id && !r.archivedAt,
  );
  const pending = organizeCandidates(meeting, data.aiCandidates, recordingIds);
  const summary = [...pending]
    .reverse()
    .find((c) => c.candidate.category === "summary");
  const suggestions = pending.filter((c) => c.candidate.category !== "summary");
  // 'AI 사용 불가' 공용 상태(QA-44): 다른 AI 자리와 같은 판단·문구를 씁니다.
  const blocked = aiUnavailableReason(mode, notConfigured);

  async function run() {
    if (running || blocked) return;
    const selection = resolveAISelection(
      caps.isError ? [] : caps.data?.models,
      {
        model: user.preferences?.model,
        thinking: user.preferences?.thinking,
      },
    );
    if (!selection.model) {
      setError(t("사용 가능한 모델을 확인한 뒤 다시 보내 주세요."));
      return;
    }
    const stored = await prepare();
    if (!stored) return;
    const abort = new AbortController();
    controller.current = abort;
    setRunning(true);
    setStartedAt(Date.now());
    setError(null);
    setDropped(0);
    try {
      const result = await runAI(
        {
          mode: "organize_meeting",
          researchId: stored.researchId,
          meetingId: stored.id,
          sourceText: stored.memo,
          sourceRevision: stored.memoRevision,
          clientRunId: uid(),
          ...selection,
        },
        abort.signal,
      );
      setDropped(result.droppedQuotes ?? 0);
    } catch (e) {
      if (abort.signal.aborted) setError(t("멈췄어요."));
      else if (!(e instanceof AINotConfiguredError))
        setError(
          e instanceof Error
            ? e.message
            : t(
                "연구 도우미에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.",
              ),
        );
    } finally {
      if (controller.current === abort) controller.current = null;
      setRunning(false);
      void usage.refetch();
    }
  }
  function stop() {
    controller.current?.abort();
  }
  return {
    run,
    stop,
    running,
    startedAt,
    error,
    dropped,
    blocked,
    summary,
    suggestions,
    /** 이 기록에 내 녹음이 있는지(요약 안내 문구) */
    hasMyRecording: mine,
  };
}

export type Organize = ReturnType<typeof useOrganize>;

/** ① 요약 구획 본문 */
export function SummaryBody({
  meeting,
  organize,
  canRun,
}: {
  meeting: Meeting;
  organize: Organize;
  /** 메모나 내 녹음이 있는지 */
  canRun: boolean;
}) {
  const { save } = useWorkspace();
  const [confirmDialog, confirm] = useConfirm();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [expanded, setExpanded] = useState(false);
  const blockedId = useId();
  const saved = meeting.summary;
  const proposal = organize.summary;

  // 저장이 끝나기 전에 또 누르면 같은 제안을 두 번 처리해요.
  const settling = useRef(false);
  const [settled, setSettled] = useState(false);
  async function settle(task: () => Promise<void>, failed?: string) {
    if (settling.current) return;
    settling.current = true;
    setSettled(true);
    try {
      await task();
    } catch (e) {
      toast.error(failed ?? friendlyError(e));
    } finally {
      settling.current = false;
      setSettled(false);
    }
  }
  async function keep() {
    if (!proposal || settling.current) return;
    if (
      meeting.visibility === "shared" &&
      !(await confirm({
        title: t("공동연구자도 이 요약을 볼 수 있어요."),
        description: t("받아쓴 글에만 있던 내용이 담길 수 있어요."),
        confirmLabel: t("저장"),
      }))
    )
      return;
    await settle(async () => {
      await keepSummary(save, meeting, proposal);
      toast.success(t("요약을 저장했어요."));
    }, t("저장하지 못했어요. 다시 선택해 주세요."));
  }
  async function dismiss() {
    if (!proposal) return;
    await settle(async () => {
      await save("aiCandidates", { ...proposal, status: "dismissed" });
    });
  }
  async function saveEdit() {
    if (!saved || !draft.trim()) return;
    try {
      await save("meetings", {
        ...meeting,
        summary: {
          ...saved,
          text: draft.trim(),
          editedAt: new Date().toISOString(),
        },
      });
      setEditing(false);
    } catch (e) {
      toast.error(friendlyError(e));
    }
  }

  const runButton = (label: string, outline = false) => (
    <Button
      size="sm"
      variant="outline"
      className={outline ? undefined : "organize-run"}
      disabled={!!organize.blocked || !canRun || organize.running}
      aria-describedby={organize.blocked ? blockedId : undefined}
      onClick={() => void organize.run()}
    >
      <Icon name="sparkles" variant="fill" size={15} />
      {label}
    </Button>
  );
  const sendNote = organize.hasMyRecording
    ? t("이 기록의 메모와 내가 받아쓴 글로 요약하고 할 일 제안을 찾아요.")
    : t("이 기록의 메모로 요약하고 할 일 제안을 찾아요.");

  return (
    <>
      {confirmDialog}
      {organize.running ? (
        <div className="organize-running">
          <WorkbenchLoading
            label={t("요약하고 있어요")}
            startedAt={organize.startedAt}
            kind="organize"
          />
          <Button size="sm" variant="ghost" onClick={organize.stop}>
            {t("멈추기")}
          </Button>
        </div>
      ) : proposal ? (
        <div className="organize-proposal">
          <span className="organize-tag">{t("AI 제안")}</span>
          <p className="organize-text">{proposal.candidate.body}</p>
          <div className="record-side-actions">
            <Button size="sm" disabled={settled} onClick={() => void keep()}>
              {t("요약 저장")}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={settled}
              onClick={() => void dismiss()}
            >
              {t("제안 닫기")}
            </Button>
          </div>
        </div>
      ) : saved ? (
        editing ? (
          <div className="organize-edit">
            <Textarea
              aria-label={t("요약")}
              rows={6}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
            <div className="record-side-actions">
              <Button size="sm" onClick={() => void saveEdit()}>
                {t("저장")}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setEditing(false)}
              >
                {t("취소")}
              </Button>
            </div>
          </div>
        ) : (
          <div className="organize-saved">
            <p
              className="organize-text"
              data-clamped={expanded ? undefined : ""}
            >
              {saved.text}
            </p>
            {saved.text.split("\n").length > 6 || saved.text.length > 240 ? (
              <button
                type="button"
                className="organize-more"
                onClick={() => setExpanded((v) => !v)}
              >
                {expanded ? t("접기") : t("더 보기")}
              </button>
            ) : null}
            <p className="record-side-note">
              {t("연구 도우미가 쓴 요약 · {date}", {
                date: formatDate(kstDateKey(saved.createdAt)),
              })}
              {saved.editedAt ? ` · ${t("고침")}` : ""}
            </p>
            {saved.memoRevision !== meeting.memoRevision && (
              <p className="record-side-note">
                {t("원문이 바뀌었어요. 요약은 바뀌기 전 내용 기준이에요.")}
              </p>
            )}
            <div className="record-side-actions">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setDraft(saved.text);
                  setEditing(true);
                }}
              >
                {t("편집")}
              </Button>
              {runButton(t("다시 요약하기"), true)}
            </div>
          </div>
        )
      ) : (
        <>
          <p className="record-side-empty">{t("요약이 아직 없어요.")}</p>
          {runButton(t("요약 만들기"))}
          <p className="record-side-note">
            {canRun ? sendNote : t("메모를 적거나 녹음하면 요약할 수 있어요.")}
          </p>
        </>
      )}
      <AIUnavailableNote
        id={blockedId}
        className="record-side-note"
        reason={organize.blocked}
      />
      {organize.error && !organize.running && (
        <p className="record-side-note organize-error" role="alert">
          {organize.error}
        </p>
      )}
      {organize.dropped > 0 && !organize.running && (
        <p className="record-side-note" role="status">
          {t("원문에서 확인하지 못한 제안 {count}개는 뺐어요.", {
            count: organize.dropped,
          })}
        </p>
      )}
    </>
  );
}

const KIND_LABEL = {
  feedback: () => t("피드백"),
  decision: () => t("결정"),
  question: () => t("질문"),
  task: () => t("할 일"),
} as const;

/** 기본으로 먼저 보여 주는 AI 제안 개수(초과분은 '더 보기'로 펼침) */
export const SUGGESTION_PREVIEW_LIMIT = 5;

/** 고르기 버튼 이름: 할 일은 '다음 미팅까지' 계획에, 나머지는 정리 탭의 그 목록에 들어갑니다(D14). */
const ADOPT_LABEL = {
  feedback: () => t("피드백에 추가"),
  decision: () => t("결정에 추가"),
  question: () => t("질문에 추가"),
  task: () => t("할 일에 추가"),
} as const;

/**
 * ② AI 제안(D14): 고른 계획 아래에 접어 두고, 펼치면 원문과 '할 일에 추가'가 보입니다.
 * 같은 출처의 같은 제안은 한 줄로 합쳐(mergeSuggestions) 고르거나 닫으면 함께 닫아요.
 */
export function SuggestionRows({
  meeting,
  organize,
  defaultOpen = false,
}: {
  meeting: Meeting;
  organize: Organize;
  defaultOpen?: boolean;
}) {
  const w = useExperience();
  const [busy, setBusy] = useState<string | null>(null);
  const [override, setOpen] = useState<boolean | null>(defaultOpen ? true : null);
  const [expandedFor, setExpandedFor] = useState<string | null>(null);
  const regionId = useId();
  const groups = mergeSuggestions(organize.suggestions);
  const paper = usePaper();
  const open = override ?? (paper === "open");
  if (!groups.length) return null;
  const merged = organize.suggestions.length - groups.length;
  const expanded = expandedFor === meeting.id;
  const hiddenCount = Math.max(0, groups.length - SUGGESTION_PREVIEW_LIMIT);
  const visible = expanded
    ? groups
    : groups.slice(0, SUGGESTION_PREVIEW_LIMIT);

  async function adoptOne(c: SavedAICandidate) {
    const value = c.candidate;
    const category = value.category ?? "feedback";
    const body = (value.body ?? value.title).trim();
    // 메모에서 나온 것만 메모 인용·위치를 남깁니다(전사 글은 메모 검사를 통과하지 못하고, 전사는 비공개).
    const fromMemo =
      value.sourceKind !== "transcript" &&
      !!value.sourceQuote &&
      meeting.memo.includes(value.sourceQuote);
    const quote = fromMemo
      ? {
          sourceQuote: value.sourceQuote,
          sourceMemoRevision: meeting.memoRevision,
          ...(meeting.memo.slice(value.sourceStart, value.sourceEnd) ===
          value.sourceQuote
            ? { sourceStart: value.sourceStart, sourceEnd: value.sourceEnd }
            : {}),
        }
      : {};
    const base = { id: uid(), researchId: meeting.researchId };
    const target =
      category === "decision"
        ? {
            kind: "decisions",
            value: { ...base, meetingId: meeting.id, text: body, ...quote },
          }
        : category === "question"
          ? {
              kind: "questions",
              value: {
                ...base,
                meetingId: meeting.id,
                text: body,
                status: "open",
                ...quote,
              },
            }
          : category === "task"
            ? {
                kind: "tasks",
                value: {
                  ...base,
                  title: value.title.slice(0, 200),
                  description: body === value.title ? "" : body,
                  status: "todo",
                  priority: "normal",
                  dueDate: null,
                  feedbackIds: [],
                  sourceRecordId: meeting.id,
                  ...quote,
                },
              }
            : {
                kind: "feedback",
                value: {
                  ...base,
                  meetingId: meeting.id,
                  title: value.title.slice(0, 200),
                  body,
                  notes: "",
                  status: "unprocessed",
                  ...quote,
                },
              };
    setBusy(c.id);
    try {
      await w.action("rms_adopt_candidate", {
        candidateId: c.id,
        kind: target.kind,
        value: target.value,
      });
      return true;
    } catch {
      toast.error(t("저장하지 못했어요. 다시 선택해 주세요."));
      return false;
    } finally {
      setBusy(null);
    }
  }
  async function closeAll(items: SavedAICandidate[]) {
    await Promise.all(
      items.map((c) => w.save("aiCandidates", { ...c, status: "dismissed" })),
    );
  }
  async function adopt(group: SuggestionGroup) {
    // 저장하지 못했으면 겹친 제안을 남겨 둬야 다시 고를 수 있어요.
    if ((await adoptOne(group.lead)) && group.duplicates.length)
      await closeAll(group.duplicates).catch(() => undefined);
  }
  async function dismiss(group: SuggestionGroup) {
    if (busy) return;
    setBusy(group.lead.id);
    try {
      await closeAll([group.lead, ...group.duplicates]);
    } catch (e) {
      toast.error(friendlyError(e));
    } finally {
      setBusy(null);
    }
  }
  // '확인 필요' 제안(QA-35)은 한꺼번에 선택하지 않고 하나씩 확인하고 고르게 합니다(접힌 제안 포함).
  const ready = groups.filter((g) => !g.lead.candidate.needsConfirmation);
  const needsCheck = groups.length - ready.length;
  async function adoptAll() {
    for (const group of ready) await adopt(group);
    if (needsCheck > 0)
      toast.info(
        t(
          "확인이 필요한 제안 {count}개는 남겨 뒀어요. 하나씩 확인하고 선택해 주세요.",
          { count: needsCheck },
        ),
      );
  }

  return (
    <div className="organize-suggestions" data-paper={paper === "open" || undefined} aria-label={t("AI 제안")}>
      <div className="record-side-row-head">
        <Button
          size="sm"
          variant="ghost"
          aria-expanded={open}
          aria-controls={regionId}
          onClick={() => setOpen(!open)}
        >
          <Icon name={open ? "chevron-down" : "chevron-right"} size={14} />
          {t("AI 제안 {count}개", { count: groups.length })}
        </Button>
        {open && ready.length > 1 && (
          <Button
            size="sm"
            variant="ghost"
            disabled={!!busy}
            onClick={() => void adoptAll()}
          >
            {t("모두 선택")}
          </Button>
        )}
      </div>
      {merged > 0 && (
        <p className="record-side-note">
          {t("같은 원문에서 겹친 제안 {count}개는 하나로 합쳤어요.", {
            count: merged,
          })}
        </p>
      )}
      <div id={regionId} hidden={!open}>
        <MeetingSuggestions memo={meeting.recordType === "written" ? "" : meeting.memo} groups={visible}>
        {(group, placed) => {
          const c = group.lead;
          const category = (c.candidate.category ??
            "feedback") as keyof typeof KIND_LABEL;
          const kind = (KIND_LABEL[category]?.() ?? t("피드백")) +
            (c.candidate.needsConfirmation ? " · " + t("확인 필요") : "");
          const transcript = c.candidate.sourceKind === "transcript";
          const source = transcript
            ? t("내가 받아쓴 글")
            : paper === "open" && meeting.recordType === "written"
              ? t("서면 피드백")
              : t("메모");
          const title = <strong>{c.candidate.title}</strong>;
          const check = c.candidate.needsConfirmation && (
            // 원문만으로 종류·주체가 애매한 제안(QA-35): 선택하기 전에 무엇을 확인할지 보여 줍니다.
            <small className="organize-quote" data-needs-confirmation="">
              {c.candidate.confirmNote ||
                t(
                  "원문만으로는 종류를 정하기 어려워요. 선택하기 전에 확인해 주세요.",
                )}
            </small>
          );
          const actions = (
            <>
              <Button
                size="sm"
                variant="outline"
                disabled={busy === c.id}
                onClick={() => void adopt(group)}
              >
                {ADOPT_LABEL[category]?.() ?? t("선택")}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={busy === c.id}
                onClick={() => void dismiss(group)}
              >
                {t("제안 닫기")}
              </Button>
            </>
          );
          return paper === "open" ? (
            <AINote
              key={c.id}
              kind={kind}
              quote={placed ? undefined : c.candidate.sourceQuote}
              source={source}
              actions={actions}
            >
              {title}
              {check}
            </AINote>
          ) : (
            <div key={c.id} className="organize-suggestion">
              <span className="organize-tag">{kind}</span>
              {title}
              {check}
              {c.candidate.sourceQuote && (
                <small className="organize-quote">
                  {source}: “{c.candidate.sourceQuote}”
                </small>
              )}
              <div className="record-side-actions">{actions}</div>
            </div>
          );
        }}
        </MeetingSuggestions>
        {hiddenCount > 0 && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="organize-more-toggle"
            aria-expanded={expanded}
            onClick={() => setExpandedFor(expanded ? null : meeting.id)}
          >
            {expanded
              ? t("접기")
              : t("{count}개 더 보기", { count: hiddenCount })}
          </Button>
        )}
      </div>
    </div>
  );
}
