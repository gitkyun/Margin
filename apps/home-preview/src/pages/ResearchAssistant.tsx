import { usePanelNav } from "@/lib/use-panel-nav";
import { PanelModeActions } from "@/components/margin-panel/PanelModeActions";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { isImeComposing } from "@/lib/ime";
import { Textarea } from "@/components/ui/textarea";
import { FileUploadRow } from "@/components/ui/file-upload";
import { Input } from "@/components/ui/input";
import {
  DEFAULT_THINKING,
  isAIModelAvailable,
  resolveAISelection,
  useAICapabilities,
} from "@/lib/ai-capabilities";
import { AIModelSelector } from "@/components/ai/AIModelSelector";
import { ComposerModelSettings } from "@/components/ai/ComposerModelSettings";
import { ComposerGooMenu } from "@/components/ai/ComposerGooMenu";
import {
  AIComposerBanner,
  AIComposerUsage,
} from "@/components/ai/AIComposerBanner";
import {
  ComposerAttachmentCards,
  ComposerCommandMenu,
  ComposerCommandPill,
  ComposerContextMeter,
  ComposerQueue,
  extractPaperSearchQuery,
  filterComposerCommands,
  findComposerCommand,
  type QueuedQuestion,
} from "@/components/ai/ComposerCommands";
import { useAIUsage } from "@/lib/ai-usage";
import {
  AINotConfiguredError,
  useAINotConfigured,
} from "@/lib/ai-availability";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { writingDocumentId } from "@/lib/side-panel";
import { contextKey, viewingContext } from "@/lib/viewing-context";
import { isSourceChanged, refreshSourceContexts } from "@/lib/assistant-source";
import {
  canInsertInto,
  canSuggestIn,
  insertIntoEditor,
  openSuggestEdits,
} from "@/lib/editor-flush";
import {
  draftQuestion,
  draftRequestMax,
  lastAsked,
  nextSteps,
  taskLink,
} from "@/lib/assistant-next";
import { assistantStarters, type Starter } from "@/lib/assistant-starters";
import {
  assistantMessage,
  claimRun,
  clearPendingRun,
  loadPendingRun,
  RESUME_GIVE_UP_MS,
  RESUME_NOT_STARTED_MS,
  RESUME_POLL_MS,
  savePendingRun,
  type StoredRunResult,
} from "@/lib/ai-resume";
import { executeAI, rpc } from "@/lib/repository";
import { localizeServerMessage } from "@/lib/server-messages";
import { SaveDraftDialog, type DraftSource } from "./assistant/SaveDraftDialog";
import { toast } from "sonner";
import { useExperience, uploadPrivate, privateBlob } from "@/lib/experience";
import { Hint } from "@/components/ui/hint";
import { canReadWithAI, readPDFText } from "@/lib/pdf-text";
import { useNavigationGuard } from "@/lib/navigation-guard";
import { useFileDrop, ASSISTANT_ACCEPT } from "@/lib/use-file-drop";
import {
  formatDateTime,
  recordBase,
  now,
  uid,
  type AIInput,
  type AIContext,
  type AIConversation,
  type Attachment,
  type AICandidate,
  type SavedAICandidate,
  type Task,
} from "@/lib/domain";
import { useOpenDetail } from "@/lib/item-detail";
import { sourceHref, sourceTarget } from "@/lib/ai-source-links";
import {
  ATTACHMENT_TEXT_MAX,
  assertAttachmentText,
  attachmentExt,
  attachmentMime,
} from "@/lib/attachment-limits";
import { aiUnavailableReason } from "@/lib/ai-unavailable";
import { AIUnavailableNote } from "@/components/ai/AIUnavailableNote";
import { keepSummary, summaryProposalOf } from "@/lib/meeting-summary";
import { useConfirm } from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { useDisabledReason } from "@/components/common";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AssistantSuggestions,
  MAX_SOURCES,
  type AssistantPanelTab,
  type BatchCandidateResult,
} from "./assistant/AssistantPanel";
const EXTRACT_PENDING_MARKER = "[AI 문서 분석 중]"; // i18n-ignore
import { pendingSuggestions } from "@/lib/assistant-runs";
import { AnswerActions, questionBefore } from "./assistant/AnswerActions";
import { NextSteps } from "./assistant/NextSteps";
import { AnswerTasks } from "./assistant/AnswerTasks";
import {
  messageFileContexts,
  restorePendingContexts,
} from "./assistant/conversation-contexts";
import { MessageFileChips } from "./assistant/MessageFileChips";
import { AssistantMessageText } from "./assistant/AssistantMessageText";
import { AssistantMascot } from "@/components/brand/Brand";
import { readAgentProfile } from "@/lib/research-agent";
import {
  researchModelLabel,
  workingMascot,
} from "@/lib/assistant-presentation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogFooter,
} from "@/components/ui/dialog";
import { Icon } from "@/components/icons";
import { assistantSteps, type AssistantStep } from "@/lib/assistant-steps";
import { AnswerSteps, AssistantThinking } from "./assistant/AssistantThinking";
import { aiWaitKindForMode } from "@/lib/ai-wait";
import { LiveWaveform } from "@/components/recording/LiveWaveform";
import { useDictation } from "@/lib/use-dictation";
import { t } from "@/lib/i18n";
import AIPrompt, { type PromptCommand } from "@/components/kokonut/ai-prompt";
import AIInputSearch from "@/components/kokonut/ai-input-search";
import AIVoice from "@/components/kokonut/ai-voice";
import { COMPOSER_COMMANDS } from "@/components/ai/ComposerCommands";

const clockLabel = (sec: number) =>
  `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;

/** 지금 화면에 맞춰 권할 것이 없을 때 쓰는 예시 질문 */
const GENERIC_STARTERS = [
  t("다음 미팅 전에 끝낼 일이 뭐가 있지?"),
  t("이 피드백은 어떻게 고치면 좋을까?"),
  t("이 문단에서 더 구체적으로 쓸 곳을 찾아 줘"),
];

/** 사이드 창에서는 화면 주소 대신 쓰는 빈 값(바뀌지 않게 하나만 둡니다) */

/** 답이 없고 후보만 온 요청은 후보를 글로 이어 붙여 대화에 남깁니다. */
const candidateText = (x: AICandidate) =>
  `${x.title}\n${x.body ?? x.method ?? ""}\n${x.assumptions ? t("확인할 가정: {assumptions}", { assumptions: x.assumptions }) : ""}`;

/**
 * 연구 도우미. 사이드 창(IA v2 06 §2.1) 안에서 묻고 답하고, 제안·실행 내역은 창 안의 보기로 봅니다.
 * 예전 전체 화면(`/r/:id/assistant`)은 이 창으로 옮겨 가 5단계에 지웠습니다(01 §3.3).
 * 다른 화면 위에 뜨므로 그 화면의 주소 값을 연구 도우미 설정으로 읽지 않습니다.
 */

function pickDropHandlers<T extends Record<string, unknown>>(props: T) {
  const { onDragEnter, onDragOver, onDragLeave, onDrop } = props;
  return { onDragEnter, onDragOver, onDragLeave, onDrop } as Pick<
    React.HTMLAttributes<HTMLDivElement>,
    "onDragEnter" | "onDragOver" | "onDragLeave" | "onDrop"
  >;
}

export function ResearchAssistant({
  active = true,
  onClose,
  openView,
  onViewChange,
}: {
  active?: boolean;
  onClose?: () => void;
  /** 사이드 창의 보기(대화 | 제안 | 실행 내역)가 바뀔 때. 휴대폰 층의 [⋯] 메뉴가 지금 보기를 알게 합니다. */
  onViewChange?: (view: "chat" | AssistantPanelTab) => void;
  /** 사이드 창을 주소·자료 창에서 열 때의 보기와 놓을 근거 칩(`at`이 바뀌면 다시 적용) */
  openView?: {
    view: "chat" | AssistantPanelTab;
    at: number;
    context?: AIContext;
  };
} = {}) {
  const { researchId = "" } = useParams(),
    w = useExperience(),
    navigate = useNavigate(),
    location = useLocation(),
    { data, user, save, runAI, mode, refresh } = w;
  // 계정 설정에서 고른 나만의 연구 도우미 이름. 고르지 않았으면 기본 마스코트.
  const agent = readAgentProfile(user.preferences);
  const panelNav = usePanelNav<"suggestions" | "history">("assistant");
  const panelView = panelNav.stack.includes("suggestions")
    ? "suggestions"
    : "chat";
  const historyOpen = panelNav.view === "history";
  const [historyChoice, setHistoryChoice] = useState<AIConversation | null>(
    null,
  );
  const [suggestionRunId, setSuggestionRunId] = useState<string | null>(null);
  const [confirmDialog, confirm] = useConfirm();
  useEffect(() => {
    if (!openView) return;
    setSuggestionRunId(null);
    // 실행 내역 보기는 12-02에 대화 기록으로 합쳤어요. 예전 링크(view=runs)는 대화로 열어요.
    if (openView.view === "suggestions") panelNav.push("suggestions");
    else panelNav.reset();
    // 자료 창의 [연구 도우미에게 묻기](06 §5): 그 글·자료를 근거 칩으로 놓습니다. 보내기는 사용자가 합니다.
    if (openView.context) void addContext(openView.context);
  }, [openView?.at]);
  useEffect(() => {
    onViewChange?.(panelView);
  }, [panelView]);
  // 실행 내역에서 고른 답(runId). 그 대화로 바꾼 뒤 그 답까지 스크롤합니다.
  const [jumpToRun, setJumpToRun] = useState<string | null>(null);
  const [conversation, setConversation] = useState<AIConversation | null>(null),
    [draft, setDraft] = useState(""),
    [contexts, setContexts] = useState<AIContext[]>([]),
    [task, setTask] = useState<AIInput["mode"]>("ask_research"),
    [model, setModel] = useState(String(user.preferences?.model ?? "")),
    [thinking, setThinking] = useState(
      String(user.preferences?.thinking || DEFAULT_THINKING),
    ),
    [lastRunId, setLastRunId] = useState(""),
    [lastUsedCredits, setLastUsedCredits] = useState<number | undefined>(),
    [running, setRunning] = useState(false),
    [waiting, setActiveRun] = useState<{
      first: boolean;
      steps: AssistantStep[];
      startedAt: number;
      mode: AIInput["mode"];
    } | null>(null),
    [answered, setAnswered] = useState<{
      at: string;
      steps: AssistantStep[];
      elapsedMs: number;
    } | null>(null),
    [viewingSources, setViewingSources] = useState<{
      contexts: AIContext[];
      index?: number;
    } | null>(null),
    [error, setError] = useState(""),
    [uploading, setUploading] = useState(false),
    [attachmentFile, setAttachmentFile] = useState<File | null>(null),
    [attachmentError, setAttachmentError] = useState(""),
    [uploadProgress, setUploadProgress] = useState<number | null>(null),
    [adopting, setAdopting] = useState<SavedAICandidate | null>(null),
    [candidateTitle, setCandidateTitle] = useState(""),
    [candidateBody, setCandidateBody] = useState(""),
    [saveBusy, setSaveBusy] = useState(false),
    [commandDismissed, setCommandDismissed] = useState(false),
    [commandIndex, setCommandIndex] = useState(0),
    [queue, setQueue] = useState<QueuedQuestion[]>([]),
    [voiceOpen, setVoiceOpen] = useState(false),
    [sourcePickerOpen, setSourcePickerOpen] = useState(false),
    [webSearch, setWebSearch] = useState(false),
    [calendar, setCalendar] = useState(false),
    // 초안 쓰기(06 §2.3): 묻고 답하기에 정해 둔 지시문을 붙여 보냅니다.
    [drafting, setDrafting] = useState(false),
    [voiceSeconds, setVoiceSeconds] = useState(0),
    [voiceReview, setVoiceReview] = useState<{
      before: string;
      spoken: string;
    } | null>(null);
  const candidateReason = useDisabledReason(
      !saveBusy &&
        (!candidateTitle.trim()
          ? t("제목을 입력하면 저장할 수 있어요.")
          : !candidateBody.trim() &&
            t("기록할 내용을 입력하면 저장할 수 있어요.")),
    ),
    unavailableId = useId();
  const aiNotConfigured = useAINotConfigured();
  const dictation = useDictation(() => draft, setDraft);
  const usage = useAIUsage();
  const caps = useAICapabilities(),
    selection = resolveAISelection(caps.isError ? [] : caps.data?.models, {
      model,
      thinking,
    }),
    abort = useRef<AbortController | null>(null),
    runId = useRef(""),
    sequence = useRef(0),
    fileInput = useRef<HTMLInputElement>(null),
    scrollRef = useRef<HTMLDivElement>(null),
    stickToBottom = useRef(true),
    end = useRef<HTMLDivElement>(null),
    composerRef = useRef<HTMLTextAreaElement>(null),
    lastSentRef = useRef(""),
    restoreDraftRef = useRef<string | null>(null),
    restoreContextsRef = useRef<AIContext[] | null>(null),
    skipRestoreOnCancel = useRef(false),
    queueRef = useRef<QueuedQuestion[]>([]),
    voiceBeforeRef = useRef(""),
    voiceAnalyserRef = useRef<AnalyserNode | null>(null),
    pendingFile = useRef<{
      file: File;
      record: Attachment;
      uploaded: boolean;
    } | null>(null);
  queueRef.current = queue;
  const conversations = data.conversations
      .filter((c) => c.researchId === researchId && !c.archivedAt)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    runs = data.aiRuns.filter((r) => r.researchId === researchId),
    // 본문 안 수정 제안은 글 편집 화면에서만 다룹니다(IA v2 05 §3.6).
    pending = pendingSuggestions(data.aiCandidates, researchId),
    messages = conversation?.messages ?? [];
  const linkedContexts = conversation?.contexts ?? [];
  /**
   * 답 하나의 근거. 답에 남긴 근거, 없으면 대화에 묶인 근거를 씁니다. 근거 목록과 근거 누르기가 같은 값을 써야
   * 번호가 어긋나지 않아요(지금 입력창에 붙인 자료는 그 답의 근거가 아니에요).
   */
  const messageSources = (message: { contexts?: AIContext[] }) =>
    message.contexts ?? linkedContexts;
  const effectiveContexts = contexts.length ? contexts : linkedContexts;
  const pendingResume = loadPendingRun(researchId);
  const activeRun = runs.find(
    (r) =>
      r.status === "running" &&
      ![
        "inline_edit",
        "continue_writing",
        "suggest_edits",
        "transcribe_recording",
        "extract_document",
        "punctuate_transcript",
      ].includes(r.mode) &&
      (r.mode !== "translate_paper" || pendingResume?.runId === r.id),
  );
  const working = running || !!activeRun;
  // 근거가 바뀌어 서버가 받지 않은 요청(06 §2.2, 09 A7). 안내 문구가 그대로일 때만 [다시 보내기]를 둡니다.
  const [staleSource, setStaleSource] = useState<{
    message: string;
    text: string;
    mode: AIInput["mode"];
    draft: boolean;
    contexts: AIContext[];
  } | null>(null);

  // `/` 명령 메뉴: 입력 맨 앞이 `/`이고 줄바꿈이 없을 때만 열어요.
  const slashQuery =
    draft.startsWith("/") && !draft.includes("\n") ? draft.slice(1) : null;
  const commandMenuOpen = slashQuery !== null && !commandDismissed;
  const filteredCommands = useMemo(
    () => (slashQuery === null ? [] : filterComposerCommands(slashQuery)),
    [slashQuery],
  );
  const draftCommand = {
    id: "draft",
    label: t("초안 쓰기"),
    description: t("이 연구의 기록으로 글 초안을 써요"),
    icon: "edit",
  };
  const activeCommand = webSearch
    ? {
        id: "web_search",
        label: t("웹 검색"),
        description: t("Google에서 공개 웹 근거를 찾아요"),
        icon: "globe",
      }
    : calendar
      ? {
          id: "calendar",
          label: t("일정 확인"),
          description: t("이 연구의 미팅·할 일·주요 목표 일정을 확인해요"),
          icon: "calendar",
        }
      : drafting
        ? draftCommand
        : findComposerCommand(task);
  const composerCommands = [
    ...COMPOSER_COMMANDS,
    draftCommand,
    {
      id: "web_search",
      label: t("웹 검색"),
      description: t("Google에서 공개 웹 근거를 찾아요"),
      icon: "globe",
    },
    {
      id: "calendar",
      label: t("일정 확인"),
      description: t("이 연구의 미팅·할 일·주요 목표 일정을 확인해요"),
      icon: "calendar",
    },
    {
      id: "find_papers",
      label: t("논문 찾기"),
      description: t("자료 탭에서 영어 검색어로 논문을 찾아요"),
      icon: "search",
      shortcut: true,
    },
    {
      id: "check_citations",
      label: t("인용 점검"),
      description: t("글 편집 화면의 인용 탭을 열어요"),
      icon: "quote",
      shortcut: true,
    },
  ];
  function openPaperSearchShortcut() {
    const query = extractPaperSearchQuery(draft, t("논문 찾기"));
    const params = new URLSearchParams(location.search);
    params.set("panel", "materials");
    params.set("panelView", "search");
    if (query) params.set("panelQuery", query);
    else params.delete("panelQuery");
    navigate(
      {
        pathname: location.pathname,
        search: `?${params.toString()}`,
        hash: location.hash,
      },
      { replace: true, state: location.state },
    );
  }
  function openCitationCheckShortcut() {
    const currentWritingId = writingDocumentId(location.pathname);
    const currentDoc = currentWritingId
      ? data.documents.find(
          (doc) =>
            doc.id === currentWritingId &&
            doc.researchId === researchId &&
            !doc.archivedAt,
        )
      : undefined;
    if (currentDoc) {
      const params = new URLSearchParams(location.search);
      params.set("panel", "citations");
      params.delete("panelView");
      params.delete("panelQuery");
      navigate(
        {
          pathname: location.pathname,
          search: `?${params.toString()}`,
          hash: location.hash,
        },
        { replace: true, state: location.state },
      );
      return;
    }
    const latestDoc = data.documents
      .filter((doc) => doc.researchId === researchId && !doc.archivedAt)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
    if (!latestDoc) {
      toast.info(t("인용을 점검할 글이 아직 없어요."));
      return;
    }
    navigate(`/r/${researchId}/docs/w/${latestDoc.id}?panel=citations`);
  }
  function selectComposerCommand(id?: string) {
    if (id === "find_papers") {
      openPaperSearchShortcut();
      return;
    }
    if (id === "check_citations") {
      openCitationCheckShortcut();
      return;
    }
    setWebSearch(id === "web_search");
    setCalendar(id === "calendar");
    setDrafting(id === "draft");
    setTask(
      id === "web_search" || id === "calendar" || id === "draft" || !id
        ? "ask_research"
        : (id as AIInput["mode"]),
    );
  }

  useEffect(() => {
    setCommandIndex(0);
  }, [slashQuery]);

  // 받아쓰기 중 실제 시계(초)와 마이크 파형 분석기를 연결해요.
  useEffect(() => {
    if (!dictation.listening) {
      setVoiceSeconds(0);
      return;
    }
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      setVoiceSeconds(Math.floor((Date.now() - startedAt) / 1000));
    }, 500);
    return () => window.clearInterval(timer);
  }, [dictation.listening]);

  useEffect(() => {
    if (!dictation.listening || !dictation.stream) {
      voiceAnalyserRef.current = null;
      return;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const source = ctx.createMediaStreamSource(dictation.stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);
    if (ctx.state === "suspended") void ctx.resume();
    voiceAnalyserRef.current = analyser;
    return () => {
      voiceAnalyserRef.current = null;
      source.disconnect();
      void ctx.close().catch(() => {});
    };
  }, [dictation.listening, dictation.stream]);

  useNavigationGuard({
    // 사이드 창은 화면을 옮겨도 남아 있으므로 쓰던 질문이 사라지지 않습니다.
    dirty: false,
    busy: uploading,
    label: t("AI 질문"),
  });
  useEffect(
    () => () => {
      // 화면을 떠나면 이 화면의 기다림만 멈춥니다. 서버는 답을 끝까지 만들어 저장하고, 다시 열면
      // 이어 받습니다(응답 속도 작업 6-1). 실행을 멈추는 것은 [중단]을 눌렀을 때뿐이에요.
      sequence.current++;
      abort.current?.abort();
    },
    [],
  );
  const conversationsRef = useRef(conversations);
  conversationsRef.current = conversations;
  // 화면을 떠났다 돌아왔을 때 그 사이 서버가 만든 답을 이어 받습니다(응답 속도 작업 6-1).
  useEffect(() => {
    if (mode !== "connected" || runId.current) return;
    const pendingRun = loadPendingRun(researchId);
    if (!pendingRun) return;
    if (Date.now() - pendingRun.startedAt > RESUME_GIVE_UP_MS) {
      clearPendingRun(researchId, pendingRun.runId);
      return;
    }
    if (!claimRun(pendingRun.runId)) return;
    const seq = ++sequence.current;
    const live = () => seq === sequence.current;
    runId.current = pendingRun.runId;
    setLastRunId(pendingRun.runId);
    setActiveRun({
      first: false,
      steps: pendingRun.steps,
      startedAt: pendingRun.startedAt,
      mode: pendingRun.mode,
    });
    setRunning(true);
    const deliver = async (result: StoredRunResult) => {
      if (result.status === "failed")
        setError(
          localizeServerMessage(
            result.error ?? t("AI 응답을 받지 못했어요. 다시 질문해 주세요."),
          ),
        );
      if (result.status !== "complete" || !result.output) return;
      const target = conversationsRef.current.find(
        (c) => c.id === pendingRun.conversationId,
      );
      if (!target || target.messages.some((m) => m.runId === pendingRun.runId))
        return;
      const answeredAt = result.completedAt ?? now();
      const elapsedMs = Math.max(
        0,
        Date.parse(answeredAt) - pendingRun.startedAt,
      );
      const saved = await save("conversations", {
        ...target,
        messages: [
          ...target.messages,
          assistantMessage(
            { ...result.output, runId: pendingRun.runId },
            {
              createdAt: answeredAt,
              steps: pendingRun.steps.map((s) => s.done),
              elapsedMs,
              webSearch: pendingRun.webSearch,
              calendar: pendingRun.calendar,
              contexts: pendingRun.contexts,
              candidateText,
            },
          ),
        ],
      });
      setLastUsedCredits(result.creditsUsed);
      if (!conversationRef.current || conversationRef.current.id === saved.id)
        setConversation(saved);
    };
    void (async () => {
      try {
        while (live()) {
          const result = await rpc<StoredRunResult | null>(
            "rms_ai_run_result",
            { p_id: pendingRun.runId },
          ).catch(() => undefined);
          if (!live()) return;
          if (result && result.status !== "running") {
            await deliver(result);
            break;
          }
          // 서버가 실행을 시작하기 전에 떠났거나 너무 오래됐으면 더 기다리지 않습니다.
          const waited = Date.now() - pendingRun.startedAt;
          if (
            (result === null && waited > RESUME_NOT_STARTED_MS) ||
            waited > RESUME_GIVE_UP_MS
          ) {
            setError(
              t("떠나 있던 사이의 답을 확인하지 못했어요. 다시 질문해 주세요."),
            );
            break;
          }
          await new Promise((done) => setTimeout(done, RESUME_POLL_MS));
        }
      } catch (e) {
        if (live()) setError((e as Error).message);
      } finally {
        if (live()) {
          clearPendingRun(researchId, pendingRun.runId);
          setRunning(false);
          runId.current = "";
          void refresh();
        }
      }
    })();
    // 처음 열 때 한 번만 확인합니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [researchId, mode]);
  useEffect(() => {
    if ((!messages.length && !running) || !stickToBottom.current) return;
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length, running]);
  useEffect(() => {
    if (!jumpToRun) return;
    const answer = scrollRef.current?.querySelector(
      `[data-run="${CSS.escape(jumpToRun)}"]`,
    );
    if (!answer) return;
    stickToBottom.current = false;
    answer.scrollIntoView({ block: "start" });
    setJumpToRun(null);
  }, [jumpToRun, conversation?.id, panelView]);
  async function prepareAttachmentContext(
    context: AIContext,
  ): Promise<AIContext> {
    if (context.kind !== "attachments") return context;
    const stored = data.attachments.find(
      (attachment) => attachment.id === context.id,
    );
    if (
      !stored ||
      !(
        stored.mimeType === "application/pdf" ||
        stored.fileName.toLowerCase().endsWith(".pdf")
      )
    )
      return context;
    if (stored.textExtractionVersion === 2)
      return { ...context, text: stored.text };
    const extracted = await readPDFText(await privateBlob(stored, mode));
    const updated = await save("attachments", {
      ...stored,
      text: extracted.text,
      textExtractionVersion: 2 as const,
    });
    return { ...context, text: updated.text };
  }
  async function addContext(c: AIContext) {
    let extracting = false;
    try {
      if (c.kind === "attachments") {
        extracting = true;
        setUploading(true);
        setError("");
        c = await prepareAttachmentContext(c);
      }
      if (task === "organize_meeting") {
        setContexts([c]);
        return;
      }
      if (contexts.length >= MAX_SOURCES) {
        toast.info(
          t("기록과 파일은 {max}개까지 붙일 수 있어요.", { max: MAX_SOURCES }),
        );
        return;
      }
      setContexts((current) =>
        current.some((item) => item.kind === c.kind && item.id === c.id)
          ? current
          : [...current, c],
      );
    } catch (error) {
      setError(
        t(
          "PDF 전체 본문을 준비하지 못했어요. 파일을 확인하거나 다시 첨부해 주세요.",
        ) +
          " " +
          (error as Error).message,
      );
    } finally {
      if (extracting) setUploading(false);
    }
  }
  async function attach(file?: File) {
    const previousPending = pendingFile.current;
    if (!file && !previousPending) return;
    setAttachmentFile(file ?? previousPending?.file ?? null);
    setAttachmentError("");
    setUploading(true);
    setError("");
    setUploadProgress(null);
    try {
      let p = previousPending;
      let needsAIMultimodal = false;
      if (file) {
        // 형식·글자 수 한도는 파일 서버·DB와 같은 공용 값(lib/attachment-limits, QA-27)을 씁니다.
        const ext = attachmentExt(file.name);
        const type = attachmentMime(ext);
        if (!type) throw new Error(t("PDF, TXT, MD 파일만 첨부할 수 있어요."));
        let text = "";
        const cleanFile = new File([file], file.name, { type });
        if (ext === "pdf") {
          if ((await file.slice(0, 5).text()) !== "%PDF-")
            throw new Error(
              t("PDF 파일을 읽지 못했어요. 올바른 PDF 파일인지 확인해 주세요."),
            );
          try {
            const extracted = await readPDFText(file, ATTACHMENT_TEXT_MAX);
            text = extracted.text;
            if (extracted.unreadablePages.length > 0 && mode === "connected") {
              needsAIMultimodal = true;
            }
          } catch (pdfError) {
            // 글자 층이 없거나 읽지 못한 PDF만 AI 문서 읽기로 넘겨요. 길이·쪽수 한도 초과는 그대로 알려요.
            if (mode === "connected" && canReadWithAI(pdfError)) {
              needsAIMultimodal = true;
              text = EXTRACT_PENDING_MARKER;
            } else {
              throw pdfError;
            }
          }
        } else {
          text = await file.text();
        }
        assertAttachmentText(text);
        if (!needsAIMultimodal && !text.trim())
          throw new Error(
            t(
              "읽을 수 있는 글자가 없어요. 스캔한 파일은 글자를 추출한 뒤 첨부해 주세요.",
            ),
          );
        const base = recordBase(researchId);
        p = {
          file: cleanFile,
          record: {
            ...base,
            title: file.name,
            fileName: file.name,
            storagePath: `${user.id}/${researchId}/${base.id}.${ext}`,
            size: file.size,
            mimeType: type,
            ...(ext === "pdf" ? { textExtractionVersion: 2 as const } : {}),
            text,
            visibility: "private",
          },
          uploaded: false,
        };
        pendingFile.current = p;
      }
      if (!p) return;
      if (!p.uploaded) {
        await uploadPrivate(
          p.file,
          p.record.storagePath,
          mode,
          setUploadProgress,
        );
        p.uploaded = true;
      }
      let saved = await save("attachments", p.record);
      if (needsAIMultimodal || saved.text === EXTRACT_PENDING_MARKER) {
        const extracted = await executeAI({
          mode: "extract_document",
          researchId,
          attachmentId: saved.id,
          clientRunId: crypto.randomUUID(),
          sourceText: "",
        });
        const aiText = extracted.answer?.trim();
        if (!aiText) {
          throw new Error(t("문서에서 읽을 수 있는 내용을 찾지 못했어요."));
        }
        saved = await save("attachments", {
          ...saved,
          // 서버도 같은 한도로 막지만, DB가 거절하기 전에 알아듣기 쉬운 문구로 알려요.
          text: assertAttachmentText(aiText),
          ...(saved.mimeType === "application/pdf"
            ? { textExtractionVersion: 2 as const }
            : {}),
        });
      }
      await addContext({
        kind: "attachments",
        id: saved.id,
        title: saved.title,
      });
      pendingFile.current = null;
      setAttachmentFile(null);
      toast.success(t("자료를 첨부했어요. 나만 볼 수 있어요."));
    } catch (e) {
      const message = (e as Error).message;
      // 앞서 올린 파일의 재시도는 새로 고른 파일과 함께 표시하지 않아요.
      if (
        !file ||
        !previousPending ||
        pendingFile.current !== previousPending
      ) {
        setAttachmentError(message);
      }
      setError(message);
    } finally {
      setUploading(false);
      setUploadProgress(null);
      if (fileInput.current) fileInput.current.value = "";
    }
  }
  function startVoiceInput() {
    voiceBeforeRef.current = draft;
    setVoiceReview(null);
    dictation.start();
  }
  function stopVoiceInput() {
    const spoken = draft;
    dictation.stop();
    if (spoken.trim()) {
      setVoiceReview({ before: voiceBeforeRef.current, spoken });
    }
  }
  function selectCommand(id: AIInput["mode"]) {
    setTask(id);
    setCommandDismissed(false);
    setDraft("");
    composerRef.current?.focus();
  }
  function enqueueCurrentDraft() {
    const text = draft.trim();
    if (!text) return;
    setQueue((prev) => [
      ...prev,
      {
        id: uid(),
        text,
        mode: task,
        webSearch,
        calendar,
        draft: drafting && !webSearch && !calendar,
        contexts: webSearch || calendar ? [] : [...effectiveContexts],
      },
    ]);
    setDraft("");
  }

  /**
   * `retryQuestion`을 주면 입력창 대신 그 질문을 다시 보내요(답변 아래 ‘다시 답하기’).
   * 이때는 입력창을 건드리지 않고, 일반 전송은 보내는 즉시 입력창을 비워요.
   */
  async function send(
    retryQuestion?: string,
    override?: {
      mode?: AIInput["mode"];
      conversation?: AIConversation | null;
      model?: string;
      thinking?: string;
      fromComposer?: boolean;
      webSearch?: boolean;
      calendar?: boolean;
      draft?: boolean;
      contexts?: AIContext[];
      /** 실패하면 입력창에 되돌려 놓을 칩(기본: 이번에 보낸 입력창의 칩) */
      restore?: AIContext[];
      onWebSource?: (source: { url: string; title: string }) => void;
    },
  ) {
    if (dictation.listening) dictation.stop();
    setVoiceReview(null);
    const useWebSearch = override?.webSearch ?? webSearch;
    const useCalendar = !useWebSearch && (override?.calendar ?? calendar);
    const useDraft =
      !useWebSearch && !useCalendar && (override?.draft ?? drafting);
    const activeMode =
      useWebSearch || useCalendar || useDraft
        ? "ask_research"
        : (override?.mode ?? task);
    const linked =
      (override?.conversation !== undefined
        ? override.conversation
        : conversation
      )?.contexts ?? [];
    let requestContexts =
      useWebSearch || useCalendar
        ? []
        : [
            ...(override?.contexts ??
              (contexts.length ? contexts : useCalendar ? [] : linked)),
          ];
    const requestSelection = resolveAISelection(
      caps.isError ? [] : caps.data?.models,
      {
        model: override?.model ?? selection.model,
        thinking: override?.thinking ?? selection.thinking,
      },
    );
    const question = retryQuestion ?? draft;
    if ((!override && working) || unavailable || !question.trim()) return;
    if (useDraft && question.trim().length > draftRequestMax()) {
      setError(
        t("초안 요청은 {count}자까지 쓸 수 있어요.", {
          count: draftRequestMax().toLocaleString(),
        }),
      );
      return;
    }
    if (!requestSelection.model) {
      setError(t("사용 가능한 모델을 확인한 뒤 다시 보내 주세요."));
      return;
    }
    // 기록을 붙이지 않아도 서버가 이 연구의 기록에서 알맞은 것을 찾아 읽어요.
    if (
      activeMode === "organize_meeting" &&
      requestContexts.length > 0 &&
      (requestContexts.length !== 1 || requestContexts[0]?.kind !== "meetings")
    ) {
      setError(
        t(
          "미팅 정리는 미팅 메모 하나로만 할 수 있어요. 다른 자료는 새 대화에서 사용해 주세요.",
        ),
      );
      return;
    }
    // 자료 요약은 붙인 파일이 없으면 이 연구에 가장 최근에 올린 파일을 읽어요.
    if (
      activeMode === "read_material" &&
      !requestContexts.length &&
      !override?.contexts
    ) {
      const latest = data.attachments
        .filter((a) => a.researchId === researchId && !a.archivedAt)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
      if (!latest) {
        setError(t("요약할 파일이 없어요. PDF·TXT·MD 파일을 첨부해 주세요."));
        return;
      }
      requestContexts = [
        { kind: "attachments", id: latest.id, title: latest.title },
      ];
    }
    // Keep the original composer entries for removal/restoration; prepared copies must
    // never mutate the contexts preserved on earlier messages.
    const composerRequestContexts = contexts.filter((context) =>
      requestContexts.includes(context),
    );
    if (
      !useWebSearch &&
      !useCalendar &&
      requestContexts.some((context) => context.kind === "attachments")
    ) {
      setUploading(true);
      setError("");
      try {
        const prepared: AIContext[] = [];
        for (const context of requestContexts)
          prepared.push(await prepareAttachmentContext(context));
        requestContexts = prepared;
      } catch (error) {
        setError(
          t(
            "PDF 전체 본문을 준비하지 못했어요. 파일을 확인하거나 다시 첨부해 주세요.",
          ) +
            " " +
            (error as Error).message,
        );
        return false;
      } finally {
        setUploading(false);
      }
    }
    const text = question.trim();
    if (retryQuestion === undefined || override?.fromComposer) {
      setDraft("");
      lastSentRef.current = text;
      restoreDraftRef.current = text;
    } else {
      restoreDraftRef.current = null;
    }
    restoreContextsRef.current = override?.restore ?? composerRequestContexts;
    if (requestContexts.length)
      setContexts((current) =>
        current.filter((context) => !composerRequestContexts.includes(context)),
      );
    const seq = ++sequence.current,
      id = uid(),
      controller = new AbortController();
    runId.current = id;
    setLastRunId(id);
    setLastUsedCredits(undefined);
    abort.current = controller;
    const research = data.researches.find((r) => r.id === researchId);
    const baseConv =
      override?.conversation !== undefined
        ? override.conversation
        : conversation;
    const run = {
      first: !baseConv?.messages.some((m) => m.role === "assistant"),
      steps: [] as AssistantStep[],
      startedAt: Date.now(),
      mode: activeMode,
    };
    run.steps = useWebSearch
      ? [
          {
            doing: t("웹 검색 응답을 기다리고 있어요"),
            done: t("웹 검색 모드 답변 받음"),
          },
        ]
      : assistantSteps({
          first: run.first,
          researchName: research?.name ?? "",
          hasDirection: !!(
            research?.purpose?.trim() ||
            research?.questions?.some((q) => q.trim())
          ),
          contexts: requestContexts,
        });
    setActiveRun(run);
    stickToBottom.current = true;
    setRunning(true);
    setError("");
    let succeeded = false;
    let savedConversation: AIConversation | null = null;
    try {
      let c = baseConv ?? {
        ...recordBase(researchId),
        title: text.slice(0, 100),
        messages: [],
        contexts: requestContexts,
        visibility: "private" as const,
      };
      const last = c.messages.at(-1);
      // 답을 받지 못한 같은 질문을 다시 보내면 사용자 메시지를 새로 쌓지 않습니다.
      // 근거가 바뀌어 다시 보낼 때(06 §2.2)는 같은 기록의 판만 달라지므로 그 메시지의 칩만 최신으로 바꿉니다.
      const sameRequest =
        last?.role === "user" &&
        last.text === text &&
        !!last.webSearch === useWebSearch &&
        !!last.calendar === useCalendar &&
        !!last.draft === useDraft &&
        JSON.stringify((last.contexts ?? []).map(contextKey)) ===
          JSON.stringify(requestContexts.map(contextKey));
      c = await save("conversations", {
        ...c,
        contexts: useWebSearch || useCalendar ? c.contexts : requestContexts,
        messages:
          sameRequest && last
            ? JSON.stringify(last.contexts ?? []) ===
              JSON.stringify(requestContexts)
              ? c.messages
              : [
                  ...c.messages.slice(0, -1),
                  { ...last, contexts: requestContexts },
                ]
            : [
                ...c.messages,
                {
                  role: "user",
                  text,
                  createdAt: now(),
                  webSearch: useWebSearch,
                  calendar: useCalendar,
                  // '이어서'(06 §2.4)와 다시 답하기가 같은 요청 종류를 쓰도록 남깁니다.
                  mode: activeMode,
                  ...(useDraft ? { draft: true } : {}),
                  contexts: requestContexts,
                },
              ],
      });
      setConversation(c);
      const runStartedAt = Date.now();
      savePendingRun({
        runId: id,
        researchId,
        conversationId: c.id,
        mode: activeMode,
        startedAt: runStartedAt,
        steps: run.steps,
        webSearch: useWebSearch,
        calendar: useCalendar,
        contexts: requestContexts,
      });
      const result = await runAI(
        {
          mode: activeMode,
          researchId,
          question: useDraft ? draftQuestion(text) : text,
          sourceText: "",
          contexts: requestContexts,
          ...requestSelection,
          webSearch: useWebSearch,
          calendar: useCalendar,
          history:
            useWebSearch || useCalendar
              ? []
              : c.messages
                  .slice(-10, -1)
                  .map(({ role, text }) => ({ role, text })),
          conversationId: c.id,
          clientRunId: id,
          resumable: true,
        },
        controller.signal,
      );
      if (seq !== sequence.current || controller.signal.aborted) return;
      setLastUsedCredits(result.creditsUsed);
      // 제안이 나오면 선택할 수 있게 제안 탭을 엽니다.
      for (const source of result.webGrounding?.sources ?? [])
        override?.onWebSource?.(source);
      const answeredAt = now();
      const elapsedMs = Date.now() - runStartedAt;
      const saved = await save("conversations", {
        ...c,
        messages: [
          ...c.messages,
          assistantMessage(result, {
            createdAt: answeredAt,
            steps: run.steps.map((s) => s.done),
            elapsedMs,
            webSearch: useWebSearch,
            calendar: useCalendar,
            contexts: requestContexts,
            candidateText,
          }),
        ],
      });
      savedConversation = saved;
      setConversation(saved);
      setAnswered({ at: answeredAt, steps: run.steps, elapsedMs });
      restoreDraftRef.current = null;
      restoreContextsRef.current = null;
      succeeded = true;
    } catch (e) {
      if (seq === sequence.current && !controller.signal.aborted) {
        if (restoreContextsRef.current) {
          const sentContexts = restoreContextsRef.current;
          setContexts((current) =>
            restorePendingContexts(current, sentContexts),
          );
          restoreContextsRef.current = null;
        }
        if (restoreDraftRef.current !== null) {
          const toRestore = restoreDraftRef.current;
          setDraft((cur) => cur || toRestore);
          restoreDraftRef.current = null;
        }
        if (isSourceChanged(e) && requestContexts.length) {
          const message = t(
            "보고 있던 기록이 바뀌었어요. 최신 내용으로 다시 보낼까요?",
          );
          setStaleSource({
            message,
            text,
            mode: activeMode,
            draft: useDraft,
            contexts: requestContexts,
          });
          setError(message);
        } else
          setError(
            e instanceof AINotConfiguredError ? "" : (e as Error).message,
          );
      }
    } finally {
      if (seq === sequence.current) {
        // 이 화면에서 끝까지 받았으면(성공·실패 모두) 이어 받을 일이 없습니다.
        clearPendingRun(researchId, id);
        setRunning(false);
        runId.current = "";
      }
      await Promise.allSettled([refresh(), usage.refetch()]);
      if (succeeded && seq === sequence.current && queueRef.current.length) {
        const [nextItem, ...rest] = queueRef.current;
        setQueue(rest);
        void send(nextItem.text, {
          mode: nextItem.mode,
          webSearch: nextItem.webSearch ?? false,
          calendar: nextItem.calendar ?? false,
          draft: nextItem.draft ?? false,
          contexts: nextItem.contexts ?? [],
          conversation: savedConversation,
        });
      }
    }
    return succeeded;
  }
  /**
   * [다시 보내기](06 §2.2): 보낸 근거 칩을 지금 기록의 최신 판으로 바꿔 같은 질문을 다시 보냅니다.
   * 입력창에 되돌려 둔 질문을 고쳤으면 고친 질문을 보냅니다. 고른 글이 사라진 칩은 다시 고르게 합니다.
   */
  function resendWithLatest() {
    const stale = staleSource;
    if (!stale || working) return;
    setStaleSource(null);
    const { contexts: fresh, missing } = refreshSourceContexts(
      stale.contexts,
      data,
      researchId,
    );
    if (missing.length) {
      setError(
        t(
          "‘{title}’에서 보낸 부분을 찾지 못했어요. 칩을 빼거나 다시 놓은 뒤 보내 주세요.",
          { title: missing[0].title },
        ),
      );
      return;
    }
    const keys = new Set(fresh.map(contextKey));
    const chips = fresh.filter((f) =>
      contexts.some((c) => contextKey(c) === contextKey(f)),
    );
    setContexts((current) => current.filter((c) => !keys.has(contextKey(c))));
    void send(draft.trim() ? draft : stale.text, {
      mode: stale.mode,
      draft: stale.draft,
      webSearch: false,
      calendar: false,
      contexts: fresh,
      restore: chips,
      fromComposer: true,
    });
  }
  async function cancel(silent = false) {
    sequence.current++;
    abort.current?.abort();
    setRunning(false);
    const id = runId.current;
    clearPendingRun(researchId, id);
    runId.current = "";
    if (!skipRestoreOnCancel.current && restoreContextsRef.current) {
      const sentContexts = restoreContextsRef.current;
      setContexts((current) => restorePendingContexts(current, sentContexts));
    }
    restoreContextsRef.current = null;
    if (!skipRestoreOnCancel.current && restoreDraftRef.current !== null) {
      const toRestore = restoreDraftRef.current;
      setDraft((cur) => cur || toRestore);
    }
    restoreDraftRef.current = null;
    skipRestoreOnCancel.current = false;
    if (id) {
      try {
        await w.cancelRun(id);
      } catch {
        setError(
          t(
            "이 화면에서는 멈췄지만 중단 요청을 저장하지 못했어요. 결과가 나와도 이 대화에는 넣지 않아요.",
          ),
        );
      }
    }
    if (!silent) toast.info(t("실행을 중단했어요. 질문은 그대로 있어요."));
  }
  async function sendQueuedNow(itemId: string) {
    const target = queueRef.current.find((item) => item.id === itemId);
    if (!target) return;
    setQueue((prev) => prev.filter((item) => item.id !== itemId));
    skipRestoreOnCancel.current = true;
    await cancel(true);
    void send(target.text, {
      mode: target.mode,
      webSearch: target.webSearch ?? false,
      calendar: target.calendar ?? false,
      contexts: target.contexts ?? [],
    });
  }
  function adopt(c: SavedAICandidate) {
    setAdopting(c);
    setCandidateTitle(c.title);
    setCandidateBody(c.candidate.body ?? c.candidate.method ?? "");
  }
  function buildCandidatePayload(
    item: SavedAICandidate,
    title: string,
    body: string,
  ) {
    const c = item.candidate,
      meeting = item.contexts?.find((x) => x.kind === "meetings"),
      feedback = item.contexts?.find((x) => x.kind === "feedback");
    let targetKind = "tasks";
    let targetValue: Record<string, unknown> = {};
    if (item.mode === "organize_meeting" && meeting) {
      if (c.category === "decision") {
        targetKind = "decisions";
        targetValue = {
          ...recordBase(researchId),
          meetingId: meeting.id,
          text: body,
          origin: "ai",
          visibility: "private",
        };
      } else if (c.category === "question") {
        targetKind = "questions";
        targetValue = {
          ...recordBase(researchId),
          meetingId: meeting.id,
          text: body,
          status: "open",
          origin: "ai",
          visibility: "private",
        };
      } else {
        targetKind = "feedback";
        targetValue = {
          ...recordBase(researchId),
          title,
          body,
          meetingId: meeting.id,
          sourceQuote: c.sourceQuote,
          sourceMemoRevision: meeting.revision,
          status: "unprocessed",
          notes: "",
          origin: "ai",
          visibility: "private",
        };
      }
    } else if (item.mode === "suggest_revisions" && feedback) {
      targetKind = "plans";
      targetValue = {
        ...recordBase(researchId),
        feedbackId: feedback.id,
        title,
        method: body,
        expectedResult: c.expectedResult ?? "",
        assumptions: c.assumptions ?? "",
        requiredMaterials: c.requiredMaterials ?? "",
        suggestedTasks: c.suggestedTasks ?? [],
        status: "saved",
        origin: "ai",
        visibility: "private",
      };
    } else {
      targetKind = "tasks";
      targetValue = {
        ...recordBase(researchId),
        title,
        description: body,
        status: "todo",
        priority: "normal",
        dueDate: null,
        feedbackIds: feedback ? [feedback.id] : [],
        origin: "ai",
        visibility: "private",
      };
    }
    return { targetKind, targetValue, meeting, feedback };
  }
  async function saveCandidate() {
    if (!adopting) return;
    setSaveBusy(true);
    try {
      const { targetKind, targetValue, meeting, feedback } =
        buildCandidatePayload(adopting, candidateTitle, candidateBody);
      const saved = await w.action<{ id?: string } | null>(
        "rms_adopt_candidate",
        {
          candidateId: adopting.id,
          kind: targetKind,
          value: targetValue,
        },
      );
      setAdopting(null);
      const savedId = saved?.id ?? (targetValue.id as string | undefined);
      const href =
        targetKind === "feedback" && savedId
          ? `/r/${researchId}/feedback/${savedId}`
          : targetKind === "tasks" && savedId
            ? `/r/${researchId}/tasks/${savedId}`
            : targetKind === "plans" && feedback
              ? `/r/${researchId}/feedback/${feedback.id}`
              : meeting
                ? `/r/${researchId}/meetings/${meeting.id}?tab=questions`
                : undefined;
      toast.success(
        t("선택한 내용을 나만 볼 수 있는 기록으로 저장했어요."),
        href
          ? { action: { label: t("열기"), onClick: () => navigate(href) } }
          : undefined,
      );
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaveBusy(false);
    }
  }
  async function batchAdoptCandidates(
    items: SavedAICandidate[],
  ): Promise<BatchCandidateResult> {
    const succeededIds: string[] = [];
    const failed: { id: string; title: string; error: string }[] = [];
    for (const item of items) {
      try {
        const body = item.candidate.body ?? item.candidate.method ?? "";
        const { targetKind, targetValue } = buildCandidatePayload(
          item,
          item.title,
          body,
        );
        await w.action<{ id?: string } | null>("rms_adopt_candidate", {
          candidateId: item.id,
          kind: targetKind,
          value: targetValue,
        });
        succeededIds.push(item.id);
      } catch (e) {
        failed.push({
          id: item.id,
          title: item.title,
          error: (e as Error).message,
        });
      }
    }
    if (succeededIds.length > 0 && failed.length === 0) {
      toast.success(
        t("선택한 {count}개 제안을 나만 볼 수 있는 기록으로 저장했어요.", {
          count: succeededIds.length,
        }),
      );
    } else if (succeededIds.length > 0 && failed.length > 0) {
      toast.info(
        t("{ok}개는 저장했고, {fail}개는 실패했어요.", {
          ok: succeededIds.length,
          fail: failed.length,
        }),
      );
    }
    return { succeededIds, failed };
  }
  async function batchDismissCandidates(
    items: SavedAICandidate[],
  ): Promise<BatchCandidateResult> {
    const succeededIds: string[] = [];
    const failed: { id: string; title: string; error: string }[] = [];
    for (const item of items) {
      try {
        await save("aiCandidates", { ...item, status: "dismissed" });
        succeededIds.push(item.id);
      } catch (e) {
        failed.push({
          id: item.id,
          title: item.title,
          error: (e as Error).message,
        });
      }
    }
    return { succeededIds, failed };
  }
  async function dismiss(c: SavedAICandidate) {
    try {
      await save("aiCandidates", { ...c, status: "dismissed" });
    } catch (e) {
      toast.error((e as Error).message);
    }
  }
  function confirmDraftDiscard() {
    return confirm({
      title: t("작성 중인 질문을 버릴까요?"),
      description: t("대화를 바꾸면 이 질문은 사라져요."),
      confirmLabel: t("질문 버리기"),
      destructive: true,
    });
  }
  async function openConversation(c: AIConversation) {
    if (c.id !== conversation?.id && draft.trim()) {
      if (!(await confirmDraftDiscard())) return false;
      setDraft("");
    }
    setConversation(c);
    setContexts([]);
    setCalendar(c.messages.at(-1)?.calendar ?? false);
    setWebSearch(c.messages.at(-1)?.webSearch ?? false);
    setDrafting(lastAsked(c.messages)?.draft ?? false);
    setError("");
    return true;
  }
  useEffect(() => {
    if (historyOpen || !historyChoice) return;
    // 기록 메뉴가 닫혀 머리로 초점이 돌아온 뒤에 질문을 버릴지 확인합니다.
    setHistoryChoice(null);
    void openConversation(historyChoice).then((opened) => {
      if (opened) panelNav.reset();
    });
  }, [historyOpen, historyChoice]);
  async function startNew() {
    if (draft.trim() && !(await confirmDraftDiscard())) return;
    panelNav.reset();
    setConversation(null);
    setWebSearch(false);
    setCalendar(false);
    setDrafting(false);
    setContexts([]);
    setDraft("");
    setQueue([]);
    setAttachmentFile(null);
    setAttachmentError("");
    setError("");
  }
  // 'AI 사용 불가' 공용 상태(QA-44): 다른 AI 자리와 같은 판단·문구를 씁니다.
  const unavailableReason = aiUnavailableReason(mode, aiNotConfigured);
  const unavailable = !!unavailableReason;
  // 사이드 창: '지금 보는 기록'을 근거 칩으로 저절로 놓습니다(IA v2 06 §2.2).
  // 화면을 옮기면 앞 화면의 칩을 새 대상으로 바꾸고, ×로 뺀 대상은 이 창을 연 동안 다시 놓지 않습니다.
  const viewing = viewingContext(
    location.pathname,
    location.search,
    data,
    researchId,
  );
  const viewingKeyNow = viewing ? contextKey(viewing) : "";
  const placedViewing = useRef("");
  const removedViewing = useRef(new Set<string>());
  useEffect(() => {
    const previous = placedViewing.current;
    const next =
      viewing && !removedViewing.current.has(viewingKeyNow) ? viewing : null;
    placedViewing.current = next ? viewingKeyNow : "";
    setContexts((current) => {
      const rest = current.filter((c) => contextKey(c) !== previous);
      if (!next) return rest.length === current.length ? current : rest;
      return rest.some((c) => contextKey(c) === viewingKeyNow)
        ? rest
        : [next, ...rest];
    });
  }, [viewingKeyNow]);
  // 빈 대화의 첫 화면에서 권할 것(06 §2.6). 사이드 창이면 그 아래 화면 기준입니다.
  const starters = assistantStarters(location.pathname, data, researchId);
  // 답 아래 [글로 저장]·[이 글에 넣기](06 §2.4)
  const [draftSource, setDraftSource] = useState<DraftSource | null>(null);
  // 답 아래 [할 일 추가](06 §2.4): 펼친 답(createdAt)과 지금 추가하는 줄
  const [tasksOpenAt, setTasksOpenAt] = useState<string | null>(null);
  const [taskBusy, setTaskBusy] = useState<string | null>(null);
  const openDetail = useOpenDetail();
  const [summaryBusy, setSummaryBusy] = useState(false);
  /** 답 아래 [요약 저장](06 §2.4): 기록 화면의 [요약 저장](04 §5.4 ①)과 같은 동작입니다. */
  async function saveSummary(
    found: NonNullable<ReturnType<typeof summaryProposalOf>>,
  ) {
    const { meeting, proposal } = found;
    if (summaryBusy) return;
    if (
      (meeting.summary || meeting.visibility === "shared") &&
      !(await confirm({
        title: meeting.summary
          ? t("이 기록의 요약을 바꿀까요?")
          : t("공동연구자도 이 요약을 볼 수 있어요."),
        description: [
          meeting.summary ? t("지금 저장된 요약 대신 이 요약을 저장해요.") : "",
          meeting.visibility === "shared"
            ? meeting.summary
              ? t("공동연구자도 이 요약을 볼 수 있어요.") +
                " " +
                t("받아쓴 글에만 있던 내용이 담길 수 있어요.")
              : t("받아쓴 글에만 있던 내용이 담길 수 있어요.")
            : "",
        ]
          .filter(Boolean)
          .join(" "),
        confirmLabel: t("저장"),
      }))
    )
      return;
    setSummaryBusy(true);
    try {
      await keepSummary(save, meeting, proposal);
      toast.success(t("요약을 저장했어요."), {
        action: {
          label: t("열기"),
          onClick: () => navigate(`/r/${researchId}/meetings/${meeting.id}`),
        },
      });
    } catch {
      toast.error(t("저장하지 못했어요. 다시 선택해 주세요."));
    } finally {
      setSummaryBusy(false);
    }
  }
  const conversationRef = useRef(conversation);
  conversationRef.current = conversation;
  /** 고른 할 일 제안 한 줄을 할 일로 저장하고, 답에 추가했다고 남깁니다. */
  async function addSuggestedTask(answeredAt: string, title: string) {
    const start = conversationRef.current;
    if (!start || taskBusy) return;
    const index = start.messages.findIndex(
      (m) => m.role === "assistant" && m.createdAt === answeredAt,
    );
    if (index < 0) return;
    setTaskBusy(title);
    try {
      const task = await save("tasks", {
        ...recordBase(researchId),
        origin: "ai",
        title,
        description: "",
        status: "todo",
        priority: "normal",
        dueDate: null,
        visibility: "private",
        ...taskLink(lastAsked(start.messages, index)?.contexts ?? []),
      } as Task);
      const latest =
        conversationRef.current?.id === start.id
          ? conversationRef.current
          : start;
      const saved = await save("conversations", {
        ...latest,
        messages: latest.messages.map((m) =>
          m.role === "assistant" && m.createdAt === answeredAt
            ? {
                ...m,
                addedTasks: [
                  ...(m.addedTasks ?? []),
                  { title, taskId: task.id },
                ],
              }
            : m,
        ),
      });
      if (conversationRef.current?.id === saved.id) setConversation(saved);
      toast.success(t("할 일로 추가했어요."));
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setTaskBusy(null);
    }
  }
  const insertTarget =
    viewing?.kind === "documents" && canInsertInto(viewing.id) ? viewing : null;
  const {
    getRootProps: getComposerDropProps,
    getInputProps: getComposerInputProps,
    isDragActive: isComposerDragActive,
    open: openComposerFileDialog,
  } = useFileDrop({
    accept: ASSISTANT_ACCEPT,
    kind: "assistant",
    maxFiles: MAX_SOURCES,
    disabled: uploading || unavailable || working,
    noClick: true,
    noKeyboard: true,
    onSelect: (file) => {
      if (working) return;
      void attach(file);
    },
    onSelectMultiple: (files) => {
      if (working) return;
      void (async () => {
        for (const file of files) {
          await attach(file);
        }
      })();
    },
    onError: (err) => {
      setAttachmentError("");
      setError(err);
    },
  });
  // 연구가 바뀌면 이전 연구의 대화·입력·근거 칩이 남지 않도록 초기화합니다.
  const prevResearchIdRef = useRef(researchId);
  useEffect(() => {
    if (prevResearchIdRef.current === researchId) return;
    prevResearchIdRef.current = researchId;
    setSuggestionRunId(null);
    setConversation(null);
    setDraft("");
    setContexts([]);
    setQueue([]);
    setAttachmentFile(null);
    setAttachmentError("");
    setError("");
    setWebSearch(false);
    setCalendar(false);
    setDrafting(false);
  }, [researchId]);

  const models = caps.data?.models ?? [];
  const selectedModelInfo = models.find((item) => item.id === selection.model);
  const retiredModelFallback =
    !!model &&
    models.length > 0 &&
    !models.some((item) => item.id === model && isAIModelAvailable(item)) &&
    !!selectedModelInfo;
  return (
    <div className="assistant-experience" data-variant="panel">
      {confirmDialog}
      <header className="assistant-panel-head">
        <div className="assistant-panel-head-row">
          <h2>{t("연구 도우미")}</h2>
          <span className="assistant-panel-actions">
            {conversations.length > 0 && (
              <DropdownMenu
                value={conversation?.id}
                open={active && historyOpen}
                onOpenChange={(open) => {
                  if (open) panelNav.push("history");
                  else if (historyOpen) panelNav.back();
                }}
              >
                <DropdownMenuTrigger>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="assistant-history-trigger"
                    aria-label={t("대화 기록")}
                    title={t("대화 기록")}
                    disabled={running || !conversations.length}
                  >
                    <Icon name="history" size={18} />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="assistant-history-menu"
                  nonModal
                >
                  {conversations.map((c) => (
                    <DropdownMenuItem
                      key={c.id}
                      value={c.id}
                      onSelect={() => setHistoryChoice(c)}
                    >
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate">{c.title}</span>
                        <small className="text-[11px] text-[var(--text-tertiary)]">
                          {formatDateTime(c.updatedAt)}
                        </small>
                      </span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            {/* 빈 대화(피그마 프레임 993:634)에는 닫기만 둡니다. 대화나 쓰던 질문이 생기면 새 대화·창 크기 버튼이 나와요. */}
            {(messages.length > 0 ||
              !!draft.trim() ||
              panelView !== "chat") && (
              <>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("새 대화")}
                  title={t("새 대화")}
                  disabled={running}
                  onClick={() => void startNew()}
                >
                  <Icon name="plus" size={18} />
                </Button>
                <PanelModeActions
                  onBack={panelNav.canGoBack ? panelNav.back : undefined}
                />
              </>
            )}
            <Button
              variant="ghost"
              size="icon-sm"
              className="ia-panel-close"
              aria-label={t("연구 도우미 창 닫기")}
              onClick={onClose}
            >
              <Icon name="close" size={18} />
            </Button>
          </span>
        </div>
      </header>
      {panelView === "suggestions" && (
        <div className="assistant-panel assistant-panel-view">
          <AssistantSuggestions
            key={suggestionRunId ?? "all"}
            pending={pending}
            runId={suggestionRunId}
            onShowAll={() => setSuggestionRunId(null)}
            onAdopt={adopt}
            onDismiss={(c) => void dismiss(c)}
            onBatchAdopt={batchAdoptCandidates}
            onBatchDismiss={batchDismissCandidates}
          />
        </div>
      )}
      {/* 제안·실행 내역을 보는 동안에도 대화·입력 중인 글·대기 질문은 그대로 둡니다(숨기기만 함). */}
      <section className="ai-chat-main" hidden={panelView !== "chat"}>
        <div
          ref={scrollRef}
          className="chat-scroll"
          onScroll={() => {
            const el = scrollRef.current;
            if (!el) return;
            stickToBottom.current =
              el.scrollHeight - el.scrollTop - el.clientHeight < 64;
          }}
        >
          {running && !messages.length ? null : !messages.length ? (
            <div className="assistant-welcome">
              {/* 피그마 프레임 993:643: 섹션 머리 + 아이콘 칸 · 제목 · 근거 한 줄 · 화살표 목록 */}
              {unavailable ? (
                <p className="assistant-welcome-note">
                  {agent.name
                    ? t("{name}에게 물어보세요", { name: agent.name })
                    : t("이 연구의 미팅 기록·글·자료를 모두 읽고 답해요.")}
                </p>
              ) : (
                <>
                  <h2 className="assistant-welcome-label">
                    {t("지금 할 수 있는 일")}
                  </h2>
                  <div className="assistant-prompts" role="list">
                    {/* 지금 화면과 기록에 맞춰 해 볼 만한 것(06 §2.6). 없으면 늘 쓰는 예시 질문. */}
                    {(starters.length
                      ? starters
                      : GENERIC_STARTERS.map((prompt) => ({
                          id: prompt,
                          label: prompt,
                          prompt,
                        }))
                    ).map((starter: Starter) => (
                      <div
                        key={starter.id}
                        role="listitem"
                        className="contents"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            selectComposerCommand(starter.mode);
                            setDraft(starter.prompt);
                            composerRef.current?.focus();
                          }}
                        >
                          <span
                            className="assistant-prompt-icon"
                            aria-hidden="true"
                          >
                            <Icon name={starter.icon ?? "chat"} size={20} />
                          </span>
                          <span className="assistant-prompt-copy">
                            <span>{starter.label}</span>
                            {starter.detail && <small>{starter.detail}</small>}
                          </span>
                          <Icon name="chevron-right" size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          ) : (
            messages.map((m, i) => (
              <article
                className={`ai-message ${m.role}`}
                key={i}
                data-run={m.role === "assistant" ? m.runId : undefined}
              >
                {m.role === "user" ? (
                  <>
                    <span className="sr-only">{t("나")}</span>
                    {(m.webSearch || m.calendar || m.draft) && (
                      <small className="assistant-question-mode">
                        {m.webSearch
                          ? t("웹 검색")
                          : m.calendar
                            ? t("일정 확인")
                            : t("초안 쓰기")}
                      </small>
                    )}
                    {messageFileContexts(
                      messages,
                      i,
                      conversation?.contexts ?? [],
                    ).length > 0 && (
                      <MessageFileChips
                        files={messageFileContexts(
                          messages,
                          i,
                          conversation?.contexts ?? [],
                        )}
                        attachments={data.attachments}
                      />
                    )}
                    {/* Kokonut AI Tool Calls 질문 말풍선 원본 클래스 */}
                    <p className="m-0 max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-[var(--surface-muted)] px-3.5 py-2 text-[14px] text-[var(--text)] leading-snug [overflow-wrap:anywhere]">
                      {m.text}
                    </p>
                  </>
                ) : (
                  <>
                    <span className="sr-only">
                      {t("연구 도우미")}
                      {agent.name ? ` · ${agent.name}` : ""}
                    </span>
                    {(m.steps?.length ||
                      (answered?.at === m.createdAt &&
                        i === messages.length - 1)) && (
                      <AnswerSteps
                        steps={
                          m.steps?.length ? m.steps : (answered?.steps ?? [])
                        }
                      />
                    )}
                    <AssistantMessageText
                      text={m.text}
                      contexts={messageSources(m)}
                      webGrounding={m.webGrounding}
                      sourceHref={(context) =>
                        sourceHref(
                          sourceTarget(context, data, researchId),
                          location.pathname,
                          location.search,
                        )
                      }
                      onOpenSources={(index) => {
                        const list = messageSources(m);
                        const context =
                          index === undefined ? undefined : list[index];
                        const target = context
                          ? sourceTarget(context, data, researchId)
                          : null;
                        // 근거를 누르면 그 기록으로 갑니다. 갈 곳이 없는 근거(첨부 파일·지운 기록)는 보낸 근거를 보여 줘요.
                        if (target?.kind === "detail") openDetail(target.ref);
                        else if (target?.kind === "route") navigate(target.to);
                        else setViewingSources({ contexts: list, index });
                      }}
                    />
                    <AnswerActions
                      text={m.text}
                      question={questionBefore(messages, i)}
                      disabled={working || unavailable || uploading}
                      onSaveDraft={() =>
                        setDraftSource({
                          text: m.text,
                          question: questionBefore(messages, i),
                          contexts: m.contexts ?? conversation?.contexts ?? [],
                        })
                      }
                      onInsert={
                        insertTarget
                          ? () => {
                              if (insertIntoEditor(insertTarget.id, m.text))
                                toast.success(
                                  t(
                                    "'{title}'에 넣었어요. 되돌리려면 글에서 ⌘/Ctrl+Z를 눌러요.",
                                    {
                                      title: insertTarget.title,
                                    },
                                  ),
                                );
                            }
                          : undefined
                      }
                      onSaveSummary={(() => {
                        const found = summaryProposalOf(
                          m.runId,
                          data.aiCandidates,
                          data.meetings,
                        );
                        return found?.proposal.status === "pending"
                          ? () => void saveSummary(found)
                          : undefined;
                      })()}
                      summaryBusy={summaryBusy}
                      tasks={
                        m.suggestedTasks?.length
                          ? {
                              count: m.suggestedTasks.length,
                              open: tasksOpenAt === m.createdAt,
                              controls: `answer-tasks-${i}`,
                              onToggle: () =>
                                setTasksOpenAt((at) =>
                                  at === m.createdAt ? null : m.createdAt,
                                ),
                            }
                          : undefined
                      }
                      onRetry={(question) => {
                        const asked = lastAsked(messages, i);
                        void send(question, {
                          webSearch: m.webSearch ?? !!m.webGrounding,
                          calendar: m.calendar ?? false,
                          ...(asked?.mode ? { mode: asked.mode } : {}),
                          draft: asked?.draft ?? false,
                          contexts: asked?.contexts ?? [],
                        });
                      }}
                    />
                    {tasksOpenAt === m.createdAt &&
                      !!m.suggestedTasks?.length && (
                        <AnswerTasks
                          id={`answer-tasks-${i}`}
                          suggestions={m.suggestedTasks}
                          added={m.addedTasks ?? []}
                          busy={taskBusy}
                          disabled={working || unavailable}
                          onAdd={(title) =>
                            void addSuggestedTask(m.createdAt, title)
                          }
                          onOpen={(taskId) =>
                            openDetail({ kind: "task", id: taskId })
                          }
                        />
                      )}
                    {i === messages.length - 1 && !working && (
                      <NextSteps
                        steps={nextSteps(lastAsked(messages, i), {
                          hasTasks: !!m.suggestedTasks?.length,
                          canSuggestEdits:
                            insertTarget !== null &&
                            canSuggestIn(insertTarget.id) &&
                            (m.contexts ?? []).some(
                              (c) =>
                                c.kind === "documents" &&
                                c.id === insertTarget.id,
                            ),
                        })}
                        disabled={unavailable || uploading}
                        onPick={(step) => {
                          if (step.kind === "save")
                            setDraftSource({
                              text: m.text,
                              question: questionBefore(messages, i),
                              contexts:
                                m.contexts ?? conversation?.contexts ?? [],
                            });
                          else if (step.kind === "tasks")
                            setTasksOpenAt(m.createdAt);
                          else if (step.kind === "suggest_edits") {
                            if (insertTarget) openSuggestEdits(insertTarget.id);
                          } else {
                            selectComposerCommand(
                              step.draft ? "draft" : step.mode,
                            );
                            setDraft(step.prompt);
                            composerRef.current?.focus();
                          }
                        }}
                      />
                    )}
                  </>
                )}
              </article>
            ))
          )}
          {!running && messages.at(-1)?.role === "user" && (
            <div className="ai-unanswered" role="status">
              <Icon name="info" size={17} />
              <span>
                {t(
                  "이 질문에는 아직 답변이 없어요. 질문을 확인한 뒤 다시 보낼 수 있어요.",
                )}
              </span>
              <Button
                variant="outline"
                disabled={unavailable}
                onClick={() => {
                  setDraft(messages.at(-1)?.text ?? "");
                }}
              >
                {t("질문 불러오기")}
              </Button>
            </div>
          )}
          {running && waiting && (
            <AssistantThinking
              first={waiting.first}
              steps={waiting.steps}
              mascot={workingMascot(task)}
              question={messages.at(-1)?.text}
              startedAt={waiting.startedAt}
              kind={aiWaitKindForMode(waiting.mode)}
            />
          )}
          <div ref={end} />
        </div>
        <AIUnavailableNote
          id={unavailableId}
          className="assistant-unavailable"
          reason={unavailableReason}
        />
        {/* 피그마 프레임 993:698: 입력창 위 빠른 동작 셋(녹음 · 카톡 붙여넣기 · 한글 파일) */}
        {!unavailable && (
          <div
            className="assistant-quick"
            role="group"
            aria-label={t("빠른 입력")}
          >
            <Button
              type="button"
              variant="secondary"
              size="xs"
              aria-pressed={voiceOpen}
              disabled={uploading || working}
              onClick={() => {
                if (!dictation.supported) {
                  toast.info(
                    t("이 브라우저에서는 음성 입력을 지원하지 않아요."),
                  );
                  return;
                }
                if (voiceOpen) dictation.stop();
                setVoiceOpen((open) => !open);
              }}
            >
              <Icon name="mic" size={14} />
              {t("녹음")}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="xs"
              disabled={uploading || working}
              onClick={() => {
                selectComposerCommand(undefined);
                setDraft((current) =>
                  current.trim()
                    ? current
                    : t("받은 카톡 피드백을 할 일로 나눠 줘:\n"),
                );
                composerRef.current?.focus();
              }}
            >
              <Icon name="chat" size={14} />
              {t("카톡 붙여넣기")}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="xs"
              disabled={uploading || working}
              onClick={() => openComposerFileDialog()}
            >
              <Icon name="file" size={14} />
              {t("한글 파일")}
            </Button>
          </div>
        )}
        <div
          className="assistant-composer-wrap"
          // 끌어 놓기 이벤트만 받습니다(전체 속성을 펴면 키 입력·초점 처리가 입력창과 겹쳐요).
          {...pickDropHandlers(getComposerDropProps())}
          data-kokonut-composer
          data-dragging={isComposerDragActive || undefined}
        >
          <ComposerQueue
            items={queue}
            onMove={(idx, delta) =>
              setQueue((prev) => {
                const next = [...prev];
                const [item] = next.splice(idx, 1);
                next.splice(idx + delta, 0, item);
                return next;
              })
            }
            onReorder={(next) => setQueue(next)}
            onEdit={(itemId, text) => {
              if (text !== undefined) {
                setQueue((prev) =>
                  prev.map((item) =>
                    item.id === itemId ? { ...item, text } : item,
                  ),
                );
                return;
              }
              const target = queue.find((item) => item.id === itemId);
              if (target) {
                setDraft(target.text);
                setTask(target.mode);
                setQueue((prev) => prev.filter((item) => item.id !== itemId));
                composerRef.current?.focus();
              }
            }}
            onSendNow={(itemId) => void sendQueuedNow(itemId)}
            onRemove={(itemId) =>
              setQueue((prev) => prev.filter((item) => item.id !== itemId))
            }
            onClear={() => setQueue([])}
          />
          <fieldset
            disabled={unavailable || uploading}
            className="m-0 min-w-0 border-0 p-0"
          >
            <AIPrompt
              className="max-w-none py-0"
              modelControls={
                <ComposerModelSettings
                  models={models}
                  model={selection.model}
                  thinking={selection.thinking}
                  loading={!unavailable && caps.isPending}
                  failed={caps.isError}
                  disabled={unavailable || uploading || working}
                  onChange={(next) => {
                    setModel(next.model);
                    setThinking(next.thinking);
                  }}
                />
              }
              attachControl={
                <ComposerGooMenu
                  disabled={unavailable || uploading || working}
                  voiceActive={voiceOpen}
                  onAttachFile={() => openComposerFileDialog()}
                  onToggleVoice={() => {
                    if (!dictation.supported) {
                      toast.info(
                        t("이 브라우저에서는 음성 입력을 지원하지 않아요."),
                      );
                      return;
                    }
                    if (voiceOpen) dictation.stop();
                    setVoiceOpen((open) => !open);
                  }}
                  onPickSource={() => setSourcePickerOpen(true)}
                />
              }
              value={draft}
              onValueChange={setDraft}
              inputRef={composerRef}
              selectedCommand={
                activeCommand
                  ? {
                      ...activeCommand,
                      icon: (
                        <Icon
                          name={activeCommand.icon}
                          size={14}
                          variant="fill"
                        />
                      ),
                    }
                  : null
              }
              onCommandChange={(command) => selectComposerCommand(command?.id)}
              commands={composerCommands.map((command) => ({
                ...command,
                icon: <Icon name={command.icon} size={16} />,
              }))}
              disabled={unavailable || uploading}
              busy={working}
              placeholder={
                webSearch
                  ? t("웹에서 확인할 내용을 적어 주세요")
                  : t("피드백을 붙여 넣거나 물어보세요")
              }
              models={models.filter(isAIModelAvailable).map((model) => ({
                name: researchModelLabel(model),
                description: model.description
                  ? t(model.description)
                  : undefined,
                efforts: model.thinking,
                defaultEffort: selection.thinking,
              }))}
              selectedModel={
                models.find((model) => model.id === selection.model)
                  ? researchModelLabel(
                      models.find((model) => model.id === selection.model)!,
                    )
                  : ""
              }
              selectedEffort={selection.thinking}
              onModelChange={(label) => {
                const picked = models.find(
                  (model) => researchModelLabel(model) === label,
                );
                if (picked) setModel(picked.id);
              }}
              onEffortChange={setThinking}
              headerText=""
              header={
                !unavailable && activeCommand ? (
                  <AIComposerBanner
                    usageHref="?settings=usage"
                    command={
                      activeCommand
                        ? {
                            label: activeCommand.label,
                            description: activeCommand.description,
                            icon: activeCommand.icon,
                            onChangeCommand: () => {
                              selectComposerCommand(undefined);
                              setDraft("/");
                              requestAnimationFrame(() => {
                                composerRef.current?.focus();
                              });
                            },
                          }
                        : undefined
                    }
                  />
                ) : null
              }
              tray={
                !webSearch &&
                !calendar &&
                (contexts.length > 0 || uploading) && (
                  <ComposerAttachmentCards
                    contexts={contexts}
                    data={data}
                    uploading={uploading}
                    uploadProgress={uploadProgress}
                    uploadingFile={attachmentFile}
                    disabled={working || uploading}
                    onRemove={(index) => {
                      // 사이드 창에서 '지금 보는 기록'을 ×로 빼면 이 창을 연 동안 다시 놓지 않습니다.
                      const removed = contexts[index];
                      if (
                        removed &&
                        contextKey(removed) === placedViewing.current
                      )
                        removedViewing.current.add(placedViewing.current);
                      setContexts((items) =>
                        items.filter((_, i) => i !== index),
                      );
                    }}
                  />
                )
              }
              onAttach={(files) => {
                if (!working && !unavailable)
                  void (async () => {
                    for (const file of Array.from(files)) await attach(file);
                  })();
              }}
              onStop={() => void cancel()}
              onQueue={(text, command) => {
                const isWeb = command?.id === "web_search" || webSearch;
                const isCal =
                  !isWeb && (command?.id === "calendar" || calendar);
                const isDraft =
                  !isWeb && !isCal && (command?.id === "draft" || drafting);
                setQueue((prev) => [
                  ...prev,
                  {
                    id: uid(),
                    text: text.trim(),
                    mode: (isWeb || isCal || isDraft
                      ? "ask_research"
                      : (command?.id ?? task)) as AIInput["mode"],
                    webSearch: isWeb,
                    calendar: isCal,
                    draft: isDraft,
                    contexts: isWeb || isCal ? [] : [...effectiveContexts],
                  },
                ]);
              }}
              onSubmit={async (text, label, options) => {
                const picked = models.find(
                  (model) => researchModelLabel(model) === label,
                );
                const isWeb = options.command?.id === "web_search" || webSearch;
                const isCal =
                  !isWeb && (options.command?.id === "calendar" || calendar);
                const isDraft =
                  !isWeb &&
                  !isCal &&
                  (options.command?.id === "draft" || drafting);
                const success = await send(text, {
                  mode: (isWeb || isCal || isDraft
                    ? "ask_research"
                    : (options.command?.id ??
                      "ask_research")) as AIInput["mode"],
                  model: picked?.id,
                  thinking: options.effort ?? selection.thinking,
                  fromComposer: true,
                  webSearch: isWeb,
                  calendar: isCal,
                  draft: isDraft,
                });
                if (!success) setDraft((current) => current || text);
              }}
            />
          </fieldset>
          {!webSearch &&
            !calendar &&
            !contexts.length &&
            linkedContexts.length > 0 && (
              <div className="assistant-linked-sources">
                <span>
                  {t("이 대화에서 참고하는 기록 {count}개", {
                    count: linkedContexts.length,
                  })}
                </span>
                <button
                  type="button"
                  disabled={working || uploading}
                  onClick={async () => {
                    if (!conversation) return;
                    try {
                      setConversation(
                        await save("conversations", {
                          ...conversation,
                          contexts: [],
                        }),
                      );
                    } catch (error) {
                      setError((error as Error).message);
                    }
                  }}
                >
                  {t("기록 연결 해제")}
                </button>
              </div>
            )}
          {webSearch && (
            <p className="assistant-web-scope">
              {t(
                "웹 검색에는 질문만 보내요. 선택한 연구 기록과 이전 대화는 보내지 않아요.",
              )}
            </p>
          )}
          {calendar && (
            <p className="assistant-web-scope">
              {t(
                "일정 확인에는 이 연구의 일정만 사용해요. 선택한 파일은 보내지 않아요.",
              )}
            </p>
          )}
          {webSearch && (
            <p className="assistant-web-scope">
              {t("웹 검색은 실제 검색어마다 14크레딧이 추가돼요.")}
            </p>
          )}
          {retiredModelFallback && selectedModelInfo && (
            <p className="assistant-web-scope" role="status">
              {t(
                "이전에 저장한 모델은 더 이상 제공되지 않아 기본 모델({model})로 바뀌었어요.",
                { model: researchModelLabel(selectedModelInfo) },
              )}
            </p>
          )}
          {/* 빈 대화에서는 프레임(993:720)처럼 안내 한 줄만, 답을 받은 뒤에는 이번 사용량을 보여 줘요. */}
          {!unavailable &&
            (lastRunId ? (
              <AIComposerUsage
                runId={lastRunId}
                usedCredits={lastUsedCredits}
              />
            ) : (
              <p className="assistant-footnote">
                {t(
                  "도우미가 나눈 항목은 내가 고르기 전까지 할 일이 되지 않아요.",
                )}
              </p>
            ))}
          {voiceOpen && (
            <AIVoice
              demo={false}
              stream={dictation.stream}
              error={dictation.message}
              listening={dictation.listening}
              onListeningChange={(listening) =>
                listening ? startVoiceInput() : stopVoiceInput()
              }
              onDiscard={() => {
                setDraft(voiceBeforeRef.current);
                setVoiceReview(null);
              }}
              onSend={() => {
                if (draft.trim()) void send(draft, { fromComposer: true });
              }}
            />
          )}
          {dictation.message && (
            <p className="rms-error" role="alert">
              {dictation.message}
            </p>
          )}
        </div>
        {caps.isError && (
          <p className="rms-error" role="alert">
            {t("AI 모델 정보를 불러오지 못했어요.")}{" "}
            <Button
              variant="link"
              size="sm"
              onClick={() => void caps.refetch()}
            >
              {t("다시 불러오기")}
            </Button>
          </p>
        )}
        {error && attachmentError === error && attachmentFile ? (
          <FileUploadRow
            name={attachmentFile.name}
            size={attachmentFile.size}
            state={{
              kind: "failed",
              error,
              retry: pendingFile.current
                ? { label: t("등록 다시 시도"), onClick: () => void attach() }
                : undefined,
            }}
          />
        ) : (
          error && (
            <div className="rms-error" role="alert">
              <span className="margin-error-content">
                <AssistantMascot state="attention" size={36} />
                <span>{error}</span>
              </span>
              {staleSource?.message === error ? (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={working}
                  onClick={resendWithLatest}
                >
                  {t("다시 보내기")}
                </Button>
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    pendingFile.current ? void attach() : void send()
                  }
                >
                  {pendingFile.current
                    ? t("등록 다시 시도")
                    : t("질문 다시 보내기")}
                </Button>
              )}
            </div>
          )
        )}
      </section>
      <input
        {...getComposerInputProps({
          hidden: true,
          disabled: uploading || unavailable || working,
        })}
        ref={(node) => {
          const dropzoneRef = (getComposerInputProps() as any).ref;
          if (typeof dropzoneRef === "function") dropzoneRef(node);
          else if (dropzoneRef && typeof dropzoneRef === "object")
            dropzoneRef.current = node;
          fileInput.current = node;
        }}
      />
      <SaveDraftDialog
        researchId={researchId}
        source={draftSource}
        onClose={() => setDraftSource(null)}
      />
      <Dialog
        open={sourcePickerOpen}
        onOpenChange={(open) => setSourcePickerOpen(open)}
      >
        <DialogContent className="rms-dialog">
          <DialogHeader>
            <DialogTitle>{t("자료 붙이기")}</DialogTitle>
            <DialogDescription>
              {t("이 연구의 글·자료·미팅 기록을 골라 먼저 읽게 할 수 있어요.")}
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <div className="source-picker">
              {[
                ...data.documents
                  .filter((d) => d.researchId === researchId && !d.archivedAt)
                  .map((d) => ({
                    kind: "documents" as const,
                    id: d.id,
                    title: d.title,
                    icon: "file",
                  })),
                ...data.materials
                  .filter((m) => m.researchId === researchId && !m.archivedAt)
                  .map((m) => ({
                    kind: "materials" as const,
                    id: m.id,
                    title: m.title,
                    icon: "file",
                  })),
                ...data.meetings
                  .filter((m) => m.researchId === researchId && !m.archivedAt)
                  .map((m) => ({
                    kind: "meetings" as const,
                    id: m.id,
                    title: m.title,
                    icon: "calendar",
                  })),
              ].length ? (
                [
                  ...data.documents
                    .filter((d) => d.researchId === researchId && !d.archivedAt)
                    .map((d) => ({
                      kind: "documents" as const,
                      id: d.id,
                      title: d.title,
                      icon: "file",
                    })),
                  ...data.materials
                    .filter((m) => m.researchId === researchId && !m.archivedAt)
                    .map((m) => ({
                      kind: "materials" as const,
                      id: m.id,
                      title: m.title,
                      icon: "file",
                    })),
                  ...data.meetings
                    .filter((m) => m.researchId === researchId && !m.archivedAt)
                    .map((m) => ({
                      kind: "meetings" as const,
                      id: m.id,
                      title: m.title,
                      icon: "calendar",
                    })),
                ].map((item) => (
                  <button
                    key={`${item.kind}:${item.id}`}
                    type="button"
                    onClick={() => {
                      void addContext({
                        kind: item.kind,
                        id: item.id,
                        title: item.title,
                      });
                      setSourcePickerOpen(false);
                    }}
                  >
                    <Icon name={item.icon} size={16} />
                    <span>{item.title}</span>
                  </button>
                ))
              ) : (
                <p className="student-empty-inline">
                  {t("붙일 수 있는 글이나 기록이 아직 없어요.")}
                </p>
              )}
            </div>
          </DialogBody>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setSourcePickerOpen(false)}
            >
              {t("닫기")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!viewingSources}
        onOpenChange={(open) => {
          if (!open) setViewingSources(null);
        }}
      >
        <DialogContent className="rms-dialog assistant-source-snapshot">
          <DialogHeader>
            <DialogTitle>{t("이 답변에 보낸 근거")}</DialogTitle>
            <DialogDescription>
              {t(
                "답변을 만들 때 사용한 기록이에요. 다음 질문의 첨부는 바뀌지 않아요.",
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="assistant-source-snapshot-list">
            {viewingSources?.contexts.map((context, index) => (
              <section
                key={`${context.kind}:${context.id}:${index}`}
                data-focused={viewingSources.index === index}
              >
                <h3>
                  {context.title}
                  {context.page
                    ? ` · ${t("{page}쪽", { page: context.page })}`
                    : ""}
                </h3>
                <p>
                  {context.text?.trim() ||
                    t("이 근거의 본문은 대화에 보존되지 않았어요.")}
                </p>
              </section>
            ))}
          </DialogBody>
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!adopting}
        onOpenChange={(v) => {
          if (!v && !saveBusy) setAdopting(null);
        }}
      >
        <DialogContent className="rms-dialog">
          <DialogHeader>
            <DialogTitle>{t("AI 제안 선택")}</DialogTitle>
            <DialogDescription>
              {adopting?.mode === "organize_meeting"
                ? t("정리한 항목을 나만 볼 수 있는 기록으로 저장해요.")
                : adopting?.mode === "suggest_revisions"
                  ? t("수정 방법으로 저장해요. 나만 볼 수 있어요.")
                  : t(
                      "나만 볼 수 있는 할 일로 저장해요. 문서는 바뀌지 않고, 교수 응답도 그대로예요.",
                    )}
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <label className="field">
              {t("제목")}
              <Input
                value={candidateTitle}
                onChange={(e) => setCandidateTitle(e.target.value)}
                maxLength={200}
              />
            </label>
            <label className="field">
              {t("기록할 내용")}
              <Textarea
                rows={7}
                value={candidateBody}
                onChange={(e) => setCandidateBody(e.target.value)}
              />
            </label>
            {candidateReason.node}
          </DialogBody>
          <DialogFooter>
            <Button
              variant="outline"
              disabled={saveBusy}
              onClick={() => setAdopting(null)}
            >
              {t("취소")}
            </Button>
            <Button
              disabled={
                saveBusy || !candidateTitle.trim() || !candidateBody.trim()
              }
              aria-describedby={candidateReason.describedBy}
              onClick={() => void saveCandidate()}
            >
              {t("선택하고 저장")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
