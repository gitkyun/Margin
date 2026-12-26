import { t } from "@/lib/i18n";
import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { undoToast } from "@/lib/undo-toast";
import { useWorkspace } from "@/lib/workspace";
import { privateBlob, uploadPrivate } from "@/lib/experience";
import { friendlyError } from "@/lib/supabase";
import { executeAI } from "@/lib/repository";
import { useNavigationGuard } from "@/lib/navigation-guard";
import { recordBase, type Recording } from "@/lib/domain";
import { recognitionConstructor } from "@/lib/live-speech";
import { downloadTranscript } from "@/lib/live-transcript";
import { isUncertain } from "@/lib/recording-timeline";
import { Icon } from "./icons";
import { Button } from "./ui/button";
import { isCollaborative } from "@/lib/task-groups";
import { SectionCount, useDisabledReason } from "./common";
import { useConfirm } from "./ConfirmDialog";
import { SavedTranscript, type TranscriptPick } from "./SavedTranscript";
import {
  RecordingProvider,
  useOptionalRecorder,
  useRecorder,
  type SaveStep,
  type SaveSteps,
} from "./recording/RecordingProvider";
import {
  saveRecordingConsent,
  useRecordingConsent,
} from "@/lib/recording-consent";
import "./recording/recording-panel.css";
import { LiveWaveform, RestingWave } from "./recording/LiveWaveform";
import { RecordingAudioPlayer } from "./recording/RecordingAudioPlayer";
import { RecordingAlert } from "./recording/RecordingAlert";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogBody,
  DialogFooter,
} from "./ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Input } from "./ui/input";
import { Switch } from "./ui/switch";
import { Checkbox, ProgressIndicator } from "@montage-ui/core";
import { HiddenFileInput } from "@/components/ui/file-upload";

export type { TranscriptPick } from "./SavedTranscript";

const durationText = (n: number) =>
  `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(Math.floor(n % 60)).padStart(2, "0")}`;

function normalizeAudioUpload(
  file: File,
): { ext: "mp4" | "webm" | "ogg"; mimeType: string } | null {
  const lower = file.name.toLowerCase();
  const baseMime = file.type.split(";")[0].trim().toLowerCase();
  if (
    lower.endsWith(".m4a") ||
    lower.endsWith(".mp4") ||
    baseMime === "audio/mp4" ||
    baseMime === "audio/x-m4a" ||
    baseMime === "audio/m4a"
  ) {
    return { ext: "mp4", mimeType: "audio/mp4" };
  }
  if (lower.endsWith(".webm") || baseMime === "audio/webm") {
    return { ext: "webm", mimeType: "audio/webm" };
  }
  if (
    lower.endsWith(".ogg") ||
    lower.endsWith(".oga") ||
    baseMime === "audio/ogg"
  ) {
    return { ext: "ogg", mimeType: "audio/ogg" };
  }
  return null;
}

function probeAudioDuration(file: Blob): Promise<number> {
  if (typeof Audio === "undefined" || typeof URL.createObjectURL !== "function")
    return Promise.resolve(0);
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const audio = new Audio();
    let done = false;
    const finish = (secs: number) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      URL.revokeObjectURL(objectUrl);
      resolve(Number.isFinite(secs) && secs > 0 ? Math.round(secs) : 0);
    };
    const timer = setTimeout(() => finish(0), 3000);
    audio.preload = "metadata";
    audio.onloadedmetadata = () => finish(audio.duration);
    audio.onerror = () => finish(0);
    audio.src = objectUrl;
  });
}

interface RecordingPanelProps {
  researchId: string;
  meetingId: string;
  /** `?src=transcript`로 진입했을 때 저장된 전사문을 바로 펼칩니다(REC-03). */
  openTranscript?: boolean;
  onAppend?: (text: string) => void;
  /** 저장한 전사문에서 고른 글로 피드백·결정·질문을 만들 때 */
  onPick?: (pick: TranscriptPick) => void;
  /** 마이크를 열지 못했을 때 '메모로 시작'(메모 칸으로 옮겨 바로 적기) */
  onMemoStart?: () => void;
  /** 즉석 녹음으로 들어왔을 때 한 번 녹음을 시작합니다(처음이면 동의 확인부터). */
  autoStart?: boolean;
  /** 자동 시작을 한 번 썼을 때. 부모가 요청을 지워야 탭을 나갔다 와도 다시 시작하지 않아요. */
  onAutoStarted?(): void;
}

const STEP_LABEL: Record<SaveStep, () => string> = {
  waiting: () => t("저장 전"),
  saving: () => t("저장 중"),
  done: () => t("저장함"),
  failed: () => t("저장하지 못함"),
};

/** 녹음·받아쓴 원문·고친 글의 저장 상태를 나눠 보여 줍니다(07 3단계). 원문과 고친 글은 함께 저장돼요. */
function SaveStepList({ steps }: { steps: SaveSteps }) {
  const rows: [string, SaveStep][] = [
    [t("녹음 파일"), steps.audio],
    ...(steps.transcript
      ? ([
          [t("받아쓴 원문"), steps.transcript],
          [t("고친 글"), steps.transcript],
        ] as [string, SaveStep][])
      : []),
  ];
  return (
    <ul className="recording-save-steps" aria-label={t("저장 상태")}>
      {rows.map(([name, step]) => (
        <li key={name} data-step={step}>
          <span>{name}</span>
          <span>{STEP_LABEL[step]()}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * 미팅 녹음·실시간 전사 패널.
 * 앱 위에 RecordingProvider(scope="app")가 있으면 그 녹음을 함께 쓰고(다른 화면으로
 * 가도 녹음이 이어져요), 없으면 이 패널에만 묶인 녹음기를 만들어요(예전 동작).
 */
export function RecordingPanel(props: RecordingPanelProps) {
  const shared = useOptionalRecorder();
  if (shared) return <RecordingPanelView {...props} />;
  return (
    <RecordingProvider scope="panel">
      <RecordingPanelView {...props} />
    </RecordingProvider>
  );
}

function RecordingPanelView({
  researchId,
  meetingId,
  openTranscript = false,
  onAppend,
  onPick,
  onMemoStart,
  autoStart = false,
  onAutoStarted,
}: RecordingPanelProps) {
  const { data, user, mode, save, remove } = useWorkspace();
  const recorder = useRecorder();
  const savedConsent = useRecordingConsent();
  const [confirmDialog, confirm] = useConfirm();
  const [renaming, setRenaming] = useState<Recording | null>(null);
  const [renameTitle, setRenameTitle] = useState("");
  const [renameSaving, setRenameSaving] = useState(false);
  const renameBusy = useRef(false);
  const [consent, setConsent] = useState(false),
    [agree, setAgree] = useState(false),
    [punctuating, setPunctuating] = useState(false),
    [uploadingAudio, setUploadingAudio] = useState(false),
    [uploadError, setUploadError] = useState(""),
    [failedUpload, setFailedUpload] = useState<{
      file: File;
      base: ReturnType<typeof recordBase>;
      storagePath: string;
      mimeType: string;
      uploaded: boolean;
    } | null>(null),
    [togglingVisibilityId, setTogglingVisibilityId] = useState<string | null>(
      null,
    ),
    [visibilityErrors, setVisibilityErrors] = useState<Record<string, string>>(
      {},
    ),
    [liveText, setLiveText] = useState(savedConsent.liveText);
  const playbackUrls = useRef(new Map<string, string>()),
    activePunctuation = useRef<AbortController | null>(null),
    audioFileInput = useRef<HTMLInputElement>(null),
    panel = useRef<HTMLElement>(null);
  const mine = recorder.session?.meetingId === meetingId;
  const elsewhere = !!recorder.session && !mine && recorder.state !== "idle";
  const state = mine ? recorder.state : "idle";
  const { speech, transcript, seconds } = recorder;
  const speechSupported = Boolean(recognitionConstructor()),
    busy =
      state === "starting" || state === "finishing" || state === "uploading";
  const downloadReason = useDisabledReason(
      state === "review" &&
        !transcript.trim() &&
        t("글을 적으면 TXT로 받을 수 있어요."),
    ),
    storeReason = useDisabledReason(
      state === "review" &&
        !recorder.hasAudio &&
        t("녹음된 음성이 없어 저장할 수 없어요."),
    ),
    agreeReason = useDisabledReason(
      state === "idle" &&
        !agree &&
        t("참석자 동의에 체크하면 시작할 수 있어요."),
    ),
    speechNoticeId = useId();

  function clearFailedUpload() {
    setUploadError("");
    setFailedUpload(null);
  }

  useNavigationGuard({
    dirty: failedUpload?.uploaded === true,
    busy: uploadingAudio,
    label: t("등록하지 않은 녹음이 있어요."),
    onDiscard: clearFailedUpload,
  });

  useEffect(() => {
    const urls = playbackUrls.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);
  useEffect(() => () => activePunctuation.current?.abort(), [meetingId]);

  // 패널이 화면 밖에 있으면 아래쪽 녹음 막대를 표시해요.
  const { setPanelVisible } = recorder;
  const reviewing = state === "review" || state === "uploading";
  useEffect(() => {
    // 녹음 중에는 아래로 긴 받아쓰기 칸이 아니라 시간과 단추가 있는 칸이 보이는지로 판단해요.
    const el =
      panel.current?.querySelector(".recording-live") ?? panel.current;
    if (!mine || !el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) =>
      setPanelVisible(entry.isIntersecting),
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      setPanelVisible(false);
    };
  }, [mine, reviewing, setPanelVisible]);

  // D13: 처음 한 번 동의를 확인하면 다음 녹음부터는 바로 시작해요. 받아쓰기 선택은 그때그때 바꿀 수 있어요.
  function begin(text: boolean) {
    if (state !== "idle" || elsewhere) return;
    recorder.start({ researchId, meetingId }, { liveText: text });
  }
  function start() {
    if (!agree || state !== "idle" || elsewhere) return;
    setConsent(false);
    void saveRecordingConsent(mode, user.id, {
      at: new Date().toISOString(),
      liveText,
    }).catch(() => undefined);
    begin(liveText);
  }
  function requestStart() {
    if (savedConsent.at) {
      begin(liveText && speechSupported);
      return;
    }
    setAgree(false);
    setConsent(true);
  }
  const autoStarted = useRef(false);
  useEffect(() => {
    if (!autoStart || autoStarted.current) return;
    autoStarted.current = true;
    // 처음 그린 때 한 번만 시작합니다. 이미 진행 중인 녹음이 있으면 건드리지 않아요.
    if (recorder.state === "idle") requestStart();
    onAutoStarted?.();
  }, [autoStart]);
  function changeLiveText(next: boolean) {
    setLiveText(next);
    if (savedConsent.at)
      void saveRecordingConsent(mode, user.id, {
        at: savedConsent.at,
        liveText: next,
      }).catch(() => undefined);
  }

  async function punctuateDraft() {
    if (!transcript.trim() || activePunctuation.current) return;
    const request = new AbortController();
    activePunctuation.current = request;
    setPunctuating(true);
    try {
      const result = await executeAI(
        {
          mode: "punctuate_transcript",
          model: "gemini-4-neon",
          researchId,
          clientRunId: crypto.randomUUID(),
          sourceText: transcript,
        },
        request.signal,
      );
      if (request.signal.aborted) return;
      const text = result.answer?.trim();
      if (!text) {
        toast.error(t("AI가 다듬은 글을 받지 못했어요. 다시 시도해 주세요."));
        return;
      }
      recorder.setTranscript(text);
      toast.success(t("AI가 글을 다듬었어요."));
    } catch {
      if (!request.signal.aborted)
        toast.error(t("AI로 다듬지 못했어요. 다시 시도해 주세요."));
    } finally {
      activePunctuation.current = null;
      setPunctuating(false);
    }
  }

  async function discardDraft() {
    const linked = recorder.linked;
    const ok = await confirm({
      title: linked ? t("받아쓴 글을 버릴까요?") : t("녹음을 버릴까요?"),
      description: linked
        ? t("저장한 음성은 남고, 저장하지 않은 글은 사라져요.")
        : t("저장하지 않은 음성과 글이 사라져요."),
      confirmLabel: t("버리기"),
      destructive: true,
    });
    if (ok) recorder.discard();
  }

  async function dropRecoveredRecording() {
    const ok = await confirm({
      title: t("저장되지 않은 녹음을 버릴까요?"),
      description: t("이 브라우저에 남은 음성과 받아쓴 글이 사라져요."),
      confirmLabel: t("버리기"),
      destructive: true,
    });
    if (ok) await recorder.dropRecovery();
  }

  async function dismissUploadError() {
    if (failedUpload?.uploaded) {
      const ok = await confirm({
        title: t("등록하지 않고 닫을까요?"),
        description: t("이 화면에서 등록을 다시 시도할 수 없어요."),
        confirmLabel: t("그냥 닫기"),
        destructive: true,
      });
      if (!ok) return;
    }
    clearFailedUpload();
  }

  async function handleAudioUpload(
    file: File | undefined,
    retry?: {
      base: ReturnType<typeof recordBase>;
      storagePath: string;
      mimeType: string;
      uploaded: boolean;
    },
  ) {
    if (!file || uploadingAudio || (failedUpload?.uploaded && !retry)) return;
    const normalized = retry
      ? { mimeType: retry.mimeType }
      : normalizeAudioUpload(file);
    if (!normalized) {
      const msg = t("M4A·MP4·WEBM·OGG 음성 파일만 올릴 수 있어요.");
      setUploadError(msg);
      setFailedUpload(null);
      return;
    }
    const base = retry?.base ?? recordBase(researchId);
    const storagePath =
      retry?.storagePath ??
      `${user.id}/${researchId}/${base.id}.${(normalized as { ext: string }).ext}`;
    let uploaded = retry?.uploaded ?? false;
    setUploadingAudio(true);
    setUploadError("");
    try {
      const duration = await probeAudioDuration(file);
      if (!uploaded) {
        const uploadFile = new File([file], file.name, {
          type: normalized.mimeType,
        });
        await uploadPrivate(uploadFile, storagePath, mode);
        uploaded = true;
      }
      const title = file.name.replace(/\.[^.]+$/, "").trim() || t("올린 녹음");
      const nextRecording: Recording = {
        ...base,
        meetingId,
        title,
        storagePath,
        fileName: file.name,
        mimeType: normalized.mimeType,
        size: file.size,
        duration,
        consentAt: new Date().toISOString(),
        visibility: "private",
      };
      await save("recordings", nextRecording);
      setFailedUpload(null);
      setUploadError("");
      toast.success(
        // 미리보기에는 'AI 받아쓰기' 단추가 없어 없는 단추를 누르라고 하지 않아요.
        mode !== "connected"
          ? t("파일을 올렸어요.")
          : file.size > 25 * 1024 * 1024
            ? t("파일을 올렸어요. AI 받아쓰기는 25MB 이하 파일만 지원해요.")
            : t("파일을 올렸어요. ‘AI 받아쓰기’를 눌러 받아쓸 수 있어요."),
      );
    } catch {
      const msg = uploaded
        ? t("음성은 올렸지만 녹음을 등록하지 못했어요.")
        : t("음성 파일을 올리지 못했어요. 다시 시도해 주세요.");
      setUploadError(msg);
      setFailedUpload({
        file,
        base,
        storagePath,
        mimeType: normalized.mimeType,
        uploaded,
      });
    } finally {
      setUploadingAudio(false);
    }
  }

  async function toggleAudioVisibility(r: Recording, skipConfirm = false) {
    if (togglingVisibilityId === r.id) return;
    const nextVisibility: Recording["visibility"] =
      r.visibility === "shared" ? "private" : "shared";
    if (!skipConfirm) {
      const ok = await confirm({
        title:
          nextVisibility === "shared"
            ? t("음성을 공유할까요?")
            : t("음성 공유를 중지할까요?"),
        description:
          nextVisibility === "shared"
            ? t("공동연구자는 음성만 들을 수 있어요. 받아쓴 글은 나만 봐요.")
            : t("공동연구자가 더 이상 녹음을 들을 수 없어요."),
        confirmLabel:
          nextVisibility === "shared" ? t("음성 공유") : t("음성 공유 중지"),
      });
      if (!ok) return;
    }
    setTogglingVisibilityId(r.id);
    setVisibilityErrors((prev) => {
      if (!prev[r.id]) return prev;
      const next = { ...prev };
      delete next[r.id];
      return next;
    });
    try {
      await save("recordings", {
        ...r,
        visibility: nextVisibility,
      });
      toast.success(
        nextVisibility === "shared"
          ? t("음성을 공유했어요.")
          : t("음성 공유를 중지했어요."),
      );
    } catch {
      const msg = t("음성 공유 상태를 바꾸지 못했어요. 다시 시도해 주세요.");
      setVisibilityErrors((prev) => ({ ...prev, [r.id]: msg }));
      toast.error(msg);
    } finally {
      setTogglingVisibilityId((current) => (current === r.id ? null : current));
    }
  }

  /** 저장한 녹음의 이름을 바꿉니다. 받아쓴 글과 음성은 그대로예요. */
  function beginRename(r: Recording) {
    setRenaming(r);
    setRenameTitle(r.title);
  }
  async function storeRename(event: React.FormEvent) {
    event.preventDefault();
    const title = renameTitle.trim();
    if (!renaming || !title || renameBusy.current) return;
    if (title === renaming.title) {
      setRenaming(null);
      return;
    }
    renameBusy.current = true;
    setRenameSaving(true);
    try {
      await save("recordings", { ...renaming, title });
      setRenaming(null);
      toast.success(t("이름을 바꿨어요."));
    } catch (error) {
      toast.error(friendlyError(error));
    } finally {
      renameBusy.current = false;
      setRenameSaving(false);
    }
  }
  /** 미팅 기록의 '보관'과 같아요. 바로 숨기고 6초 동안 되돌릴 수 있습니다. */
  async function archiveRecording(r: Recording) {
    try {
      undoToast(t("보관했어요."), await remove("recordings", r.id));
    } catch (error) {
      toast.error(friendlyError(error));
    }
  }

  async function loadAudioUrl(r: Recording): Promise<string> {
    const cached = playbackUrls.current.get(r.id);
    if (cached) return cached;
    const b = await privateBlob(r, mode);
    const url = URL.createObjectURL(b);
    playbackUrls.current.set(r.id, url);
    return url;
  }
  const liveCapture =
    state === "recording" || state === "paused" || state === "finishing";
  const otherMeeting = elsewhere
    ? data.meetings.find((m) => m.id === recorder.session?.meetingId)
    : undefined;
  // 받아쓴 글이 한 줄이라도 있어야 '틀린 말을 고치라'는 안내가 맞아요.
  const captured = speech.segments.length > 0 || !!speech.text?.trim();
  const collaborative = isCollaborative(data.members, researchId);
  const meetingStatus = data.meetings.find((m) => m.id === meetingId)?.status;
  const saved = data.recordings.filter(
    (r) => r.meetingId === meetingId && !r.archivedAt,
  );
  // 아직 녹음이 없고 끝나지 않은 미팅에서는 '녹음 시작'이 이 화면의 주 행동이라 크게 보여요(REC-01·13).
  // 녹음이 있거나 끝난 미팅에서는 제목 줄의 작은 단추로 물러나고(MTG-03), 취소한 미팅에는 두지 않아요.
  const closed = meetingStatus === "recorded" || meetingStatus === "cancelled";
  const hero = state === "idle" && !elsewhere && !saved.length && !closed;
  const view =
    state === "idle"
      ? hero
        ? "start"
        : "list"
      : state === "review" || state === "uploading"
        ? "review"
        : "live";
  const liveLabel =
    state === "recording"
      ? t("녹음 중")
      : state === "paused"
        ? t("일시정지")
        : state === "finishing"
          ? t("마무리 중")
          : t("마이크 연결 중");
  return (
    <section
      id="meeting-recording"
      className="recording-panel"
      data-view={view}
      data-single-recording={view === "list" && saved.length === 1 && !recorder.error ? "" : undefined}
      ref={panel}
    >
      {view === "start" ? (
        <div className="recording-hero">
          {/* 녹음 중과 같은 자리에 시간과 소리 막대를 둡니다. [녹음 시작]을 누르면 이 줄이 그대로 움직이기 시작해요. */}
          <div className="recording-live-top" aria-hidden="true">
            <span className="recording-live-clock">
              <span className="recording-live-dot" />
              <strong>{durationText(0)}</strong>
            </span>
            <RestingWave />
          </div>
          <div className="recording-hero-copy">
            <h3>{t("녹음하면 글로 옮겨 적어요")}</h3>
            <p>
              {speechSupported
                ? t("받아쓴 글은 나만 볼 수 있어요.")
                : t("이 브라우저에서는 음성만 녹음할 수 있어요.")}
            </p>
          </div>
        </div>
      ) : view === "review" ? (
        <div className="recording-review-head">
          <h3>{t("저장하기 전에 확인해 주세요")}</h3>
          <p>
            {captured
              ? t("녹음을 듣고 틀린 말을 고쳐 주세요. 원문도 함께 저장돼요.")
              : t("녹음을 들으며 필요한 말을 적을 수 있어요.")}
          </p>
        </div>
      ) : (
        <div
          className={
            view === "live" ? "section-heading sr-only" : "section-heading"
          }
        >
          <h3>
            {t("녹음과 받아쓴 글")}
            {saved.length > 1 && <SectionCount value={saved.length} />}
          </h3>
        </div>
      )}
      {(mine || recorder.recovery?.meetingId === meetingId) && recorder.error && (
        <div className="recording-error" role="alert">
          <p className="rms-error">{recorder.error}</p>
          {/* 마이크를 못 열어도 미팅은 이어져요. 메모 칸에서 바로 적을 수 있게 합니다. */}
          {recorder.micFailed && onMemoStart && state === "idle" && (
            <Button size="sm" variant="outline" onClick={onMemoStart}>
              <Icon name="edit" size={15} />
              {t("메모로 시작")}
            </Button>
          )}
        </div>
      )}
      {recorder.recovery &&
        recorder.recovery.meetingId === meetingId &&
        recorder.state === "idle" && (
          <div className="recording-recovery" role="status">
            <p>
              {t("저장되지 않은 녹음이 있어요 · {time}", {
                time: durationText(recorder.recovery.seconds),
              })}
            </p>
            <div className="button-row">
              <Button size="sm" onClick={() => void recorder.recover()}>
                <Icon name="upload" size={15} />
                {t("저장되지 않은 녹음 다시 올리기")}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => void dropRecoveredRecording()}
              >
                {t("버리기")}
              </Button>
            </div>
          </div>
        )}
      {mine && <RecordingAlert alert={recorder.alert} />}
      {state === "idle" ? (
        elsewhere ? (
          <div className="recording-start recording-elsewhere">
            <p>
              {otherMeeting
                ? t(
                    "‘{title}’ 미팅에 진행 중인 녹음이 있어요. 저장하거나 버린 뒤 새로 시작해 주세요.",
                    { title: otherMeeting.title },
                  )
                : t(
                    "다른 미팅에 진행 중인 녹음이 있어요. 저장하거나 버린 뒤 새로 시작해 주세요.",
                  )}
            </p>
            {recorder.session && (
              <Button variant="outline" size="sm" asChild>
                <Link
                  to={`/r/${recorder.session.researchId}/meetings/${recorder.session.meetingId}?tab=record`}
                >
                  {t("녹음 중인 미팅 열기")}
                </Link>
              </Button>
            )}
          </div>
        ) : (
          <div
            className="recording-start"
            hidden={meetingStatus === "cancelled" || undefined}
          >
            <div className="recording-start-actions">
              <HiddenFileInput
                ref={audioFileInput}
                aria-label={t("음성 파일 선택")}
                accept=".m4a,.mp4,.webm,.ogg,audio/mp4,audio/x-m4a,audio/webm,audio/ogg"
                onFiles={(files) => void handleAudioUpload(files[0])}
              />
              <Button
                variant="outline"
                size={hero ? "default" : "sm"}
                disabled={uploadingAudio || failedUpload?.uploaded}
                aria-label={uploadingAudio ? undefined : t("음성 파일 업로드")}
                title={t("음성 파일 업로드")}
                onClick={() => audioFileInput.current?.click()}
              >
                {uploadingAudio ? t("올리는 중") : t("업로드")}
              </Button>
              <Button
                variant={hero ? "default" : "outline"}
                size={hero ? "default" : "sm"}
                disabled={uploadingAudio || failedUpload?.uploaded}
                onClick={requestStart}
              >
                <Icon name="mic" variant="fill" size={16} />
                {t("녹음 시작")}
              </Button>
            </div>
            {savedConsent.at && speechSupported && (
              <label className="student-choice-row">
                <Checkbox
                  checked={liveText}
                  onCheckedChange={(next) => changeLiveText(next)}
                />
                {t("실시간 받아쓰기 켜기")}
              </label>
            )}
            {uploadError && (
              <div className="transcript-notice" role="alert">
                <p className="rms-error">{uploadError}</p>
                <div className="button-row">
                  {failedUpload && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={uploadingAudio}
                      onClick={() =>
                        void handleAudioUpload(failedUpload.file, failedUpload)
                      }
                    >
                      {failedUpload.uploaded
                        ? t("다시 등록")
                        : t("다시 올리기")}
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={uploadingAudio}
                    onClick={() => void dismissUploadError()}
                  >
                    {t("닫기")}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )
      ) : (
        <>
          {view === "live" && (
            <div className="recording-live" data-state={state}>
              {/* 시간이 가장 중요한 정보라 크게, 소리 물결은 남는 폭을 다 씁니다(N122·N123). */}
              <div className="recording-live-top">
                <span className="recording-live-clock">
                  <span className="recording-live-dot" aria-hidden="true" />
                  <strong>{durationText(seconds)}</strong>
                </span>
                <LiveWaveform
                  analyser={recorder.analyser}
                  active={state === "recording"}
                  label={t("마이크 입력 파형")}
                  fill
                />
                {/* 녹음 중·일시정지는 미팅 머리의 배지가 알려 주므로 여기서는 읽어 주기만 합니다. */}
                <span
                  className={
                    state === "recording" || state === "paused"
                      ? "sr-only"
                      : "recording-live-state"
                  }
                  role="status"
                >
                  {liveLabel}
                </span>
              </div>
              <div className="recording-live-actions">
                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={recorder.togglePause}
                >
                  <Icon
                    name={state === "paused" ? "play" : "pause"}
                    size={16}
                  />
                  {state === "paused" ? t("계속 녹음") : t("일시정지")}
                </Button>
                <Button
                  variant="outline"
                  disabled={busy || state !== "recording"}
                  onClick={recorder.markNow}
                  title="⌘/Ctrl+Shift+Enter"
                >
                  <Icon name="mark" variant="fill" size={16} />
                  {t("지금 표시")}
                  {recorder.moments > 0 && (
                    <span className="record-moments" aria-live="polite">
                      <span className="sr-only">
                        {t("표시 {count}개", { count: recorder.moments })}
                      </span>
                      <span aria-hidden="true">{recorder.moments}</span>
                    </span>
                  )}
                </Button>
                {state === "starting" && (
                  // 브라우저의 마이크 허용 창에 답하지 않으면 여기서 기다리므로 나갈 길을 둬요.
                  <Button variant="outline" onClick={recorder.discard}>
                    {t("취소")}
                  </Button>
                )}
                <Button
                  className="recording-live-stop"
                  disabled={busy}
                  onClick={recorder.stop}
                >
                  {state === "finishing"
                    ? t("마지막 문장 확인 중")
                    : t("녹음 마치기")}
                </Button>
              </div>
            </div>
          )}
          {view === "live" ? (
            !recorder.recognitionOn && !speech.segments.length && !speech.message ? (
              // 글자가 나타나지 않는 칸을 크게 비워 두면 메모가 화면 밖으로 밀려나요.
              <p className="recording-voice-only" role="status">
                {t("음성만 녹음하고 있어요. 끝난 뒤 직접 적을 수 있어요.")}
              </p>
            ) : (
              <div className="live-transcript">
                <div className="section-heading">
                  <h4>{t("실시간 받아쓰기")}</h4>
                  <span role="status">
                    {!recorder.recognitionOn
                      ? t("음성만 녹음")
                      : speech.state === "error"
                        ? t("받아쓰기 중단")
                        : state === "paused"
                          ? // 멈춘 것은 바로 위 녹음 칸이 알려 줘요. 같은 말을 두 번 적지 않습니다.
                            ""
                          : state === "finishing"
                            ? t("마무리 중")
                            : speech.state === "listening"
                              ? t("듣는 중")
                              : t("연결 중")}
                  </span>
                </div>
                <div
                  className="live-transcript-text"
                  role="log"
                  aria-label={t("실시간으로 받아쓴 글")}
                  aria-live="off"
                >
                  {speech.segments.length ? (
                    speech.segments.map((part, i) => {
                      const unsure = isUncertain(part.confidence);
                      return (
                        <span
                          key={i}
                          className={
                            part.final ? "speech-final" : "speech-interim"
                          }
                        >
                          <span
                            className={unsure ? "speech-uncertain" : undefined}
                            title={
                              unsure ? t("잘못 받아썼을 수 있어요") : undefined
                            }
                          >
                            {part.text}
                          </span>
                          {unsure && (
                            <span className="sr-only">
                              {" "}
                              ({t("잘못 받아썼을 수 있어요")})
                            </span>
                          )}
                          {!part.final && <small> {t("받아쓰는 중")}</small>}
                          <br />
                        </span>
                      );
                    })
                  ) : (
                    <p className="student-footnote">
                      {recorder.recognitionOn
                        ? t("말을 시작하면 여기에 글자가 나타나요.")
                        : t(
                            "음성만 녹음하고 있어요. 끝난 뒤 직접 적을 수 있어요.",
                          )}
                    </p>
                  )}
                </div>
                {speech.message && (
                  <p className="transcript-notice" role="alert">
                    {speech.message}{" "}
                    {state === "recording" && speech.state === "error" && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={recorder.reconnectSpeech}
                      >
                        {t("음성 인식 다시 연결")}
                      </Button>
                    )}
                  </p>
                )}
              </div>
            )
          ) : (
            <div className="recording-review">
              <RecordingAudioPlayer
                src={recorder.audioUrl}
                initialDuration={seconds}
                label={t("방금 녹음한 내용")}
              />
              <div className="transcript-field">
                <div className="transcript-field-head">
                  <label htmlFor={`${speechNoticeId}-draft`}>
                    {t("받아쓴 글")}
                  </label>
                  {mode === "connected" && (
                    <Button
                      size="xs"
                      variant="outline"
                      disabled={
                        state === "uploading" ||
                        punctuating ||
                        !transcript.trim()
                      }
                      onClick={() => void punctuateDraft()}
                    >
                      <Icon name="sparkles" variant="fill" size={13} />
                      {punctuating ? t("AI로 다듬는 중") : t("AI 다듬기")}
                    </Button>
                  )}
                </div>
                <textarea
                  id={`${speechNoticeId}-draft`}
                  rows={8}
                  maxLength={100000}
                  value={transcript}
                  disabled={state === "uploading"}
                  readOnly={punctuating}
                  aria-describedby={
                    punctuating ? `${speechNoticeId}-punctuating` : undefined
                  }
                  onChange={(e) => {
                    if (!activePunctuation.current)
                      recorder.setTranscript(e.target.value);
                  }}
                  placeholder={t(
                    "받아쓴 글이 없어요. 녹음을 들으며 직접 적어 보세요.",
                  )}
                />
                {punctuating && (
                  <p id={`${speechNoticeId}-punctuating`} role="status">
                    {t("AI로 다듬고 있어요. 끝나면 글을 고칠 수 있어요.")}
                  </p>
                )}
              </div>
              {speech.segments.some((p) => !p.final) && (
                <p className="transcript-notice">
                  {t(
                    "받아쓰기가 끝나지 않은 문장이 있어요. 녹음을 듣고 확인해 주세요.",
                  )}
                </p>
              )}
              {speech.segments.some((p) => isUncertain(p.confidence)) && (
                <p className="transcript-notice">
                  {t(
                    "잘못 받아썼을 수 있는 곳은 저장 후 ‘원문 보기’에서 점선 밑줄로 확인할 수 있어요.",
                  )}
                </p>
              )}
              {!!speech.warnings.length && (
                <p className="transcript-notice">
                  {t(
                    "받아쓰기가 끊겼을 수 있어요. 녹음을 듣고 빠진 말을 확인해 주세요.",
                  )}
                </p>
              )}
              {collaborative && (
                <label className="recording-option">
                  <span>
                    <strong>{t("공동연구자와 음성 공유")}</strong>
                    <small>{t("음성을 공유해도 받아쓴 글은 나만 봐요.")}</small>
                  </span>
                  <Switch
                    checked={recorder.visibility === "shared"}
                    disabled={state === "uploading"}
                    onCheckedChange={(next) =>
                      recorder.setVisibility(next ? "shared" : "private")
                    }
                  />
                </label>
              )}
              {(state === "uploading" ||
                recorder.saveSteps.audio === "failed" ||
                recorder.saveSteps.transcript === "failed") && (
                <SaveStepList steps={recorder.saveSteps} />
              )}
              {recorder.progress !== null && state === "uploading" && (
                <ProgressIndicator
                  percent={Math.min(100, Math.max(0, recorder.progress))}
                  aria-label={t("파일 올리기 진행률")}
                  sx={{ height: "4px", borderRadius: "999px" }}
                />
              )}
              {/* 받아쓴 글이 길어도 '녹음 저장'이 늘 보이게 아래에 붙여 둡니다(REC-02). */}
              <div className="recording-review-bar">
                <Button
                  variant="ghost"
                  disabled={state === "uploading" || punctuating}
                  onClick={() => void discardDraft()}
                >
                  {t("버리기")}
                </Button>
                <Button
                  className="recording-review-txt"
                  variant="ghost"
                  disabled={!transcript.trim()}
                  aria-describedby={downloadReason.describedBy}
                  onClick={() => downloadTranscript(transcript, t("미팅 녹음"))}
                >
                  <Icon name="download" size={16} />
                  {t("TXT 내려받기")}
                </Button>
                <Button
                  className="recording-review-save"
                  disabled={
                    state === "uploading" || punctuating || !recorder.hasAudio
                  }
                  aria-describedby={storeReason.describedBy}
                  onClick={() => void recorder.store()}
                >
                  {state === "uploading"
                    ? t("저장 중")
                    : recorder.uploaded
                      ? t("저장 다시 시도")
                      : t("녹음 저장")}
                </Button>
              </div>
              {downloadReason.node}
              {storeReason.node}
            </div>
          )}
        </>
      )}
      {saved.map((r) => (
        <div key={r.id} className="recording-entry">
          <div className="saved-recording">
            <div className="saved-recording-head">
              <div className="saved-recording-title">
                <strong>{r.title}</strong>
                {/* 길이는 재생 막대에 있고, 나만 보기는 기본값이라 공유 중일 때만 적어요(N175). */}
                {r.visibility === "shared" && (
                  <small>{t("음성 공유 중")}</small>
                )}
              </div>
              {r.createdBy === user.id && (
                <div className="saved-recording-actions">
                  <DropdownMenu>
                    <DropdownMenuTrigger>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        disabled={togglingVisibilityId === r.id}
                        aria-label={t("{title} 메뉴", { title: r.title })}
                      >
                        <Icon name="more" size={18} />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {/* 혼자 하는 연구에는 공유할 사람이 없어요. 이미 공유한 것은 끌 수 있게 둡니다. */}
                      {(collaborative || r.visibility === "shared") && (
                        <DropdownMenuItem
                          onSelect={() => void toggleAudioVisibility(r)}
                        >
                          <Icon
                            name={r.visibility === "shared" ? "lock" : "users"}
                            size={16}
                          />
                          {r.visibility === "shared"
                            ? t("음성 공유 중지")
                            : t("음성 공유")}
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem onSelect={() => beginRename(r)}>
                        <Icon name="edit" size={16} />
                        {t("이름 바꾸기")}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() => void archiveRecording(r)}
                      >
                        <Icon name="archive" size={16} />
                        {t("보관")}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              )}
            </div>
            {visibilityErrors[r.id] && (
              <div className="transcript-notice" role="alert">
                <p className="rms-error">{visibilityErrors[r.id]}</p>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={togglingVisibilityId === r.id}
                  onClick={() => void toggleAudioVisibility(r, true)}
                >
                  {t("다시 시도")}
                </Button>
              </div>
            )}
            <RecordingAudioPlayer
              audioId={`audio-${r.id}`}
              initialDuration={r.duration}
              label={r.title}
              fileName={r.fileName}
              onLoadSrc={() => loadAudioUrl(r)}
            />
          </div>
          {r.createdBy === user.id && (
            <SavedTranscript
              recording={r}
              defaultOpen={openTranscript}
              memoShared={
                data.meetings.find((m) => m.id === meetingId)?.visibility ===
                "shared"
              }
              onAppend={onAppend}
              onPick={onPick}
            />
          )}
        </div>
      ))}
      {confirmDialog}
      <Dialog
        open={!!renaming}
        onOpenChange={(open) => {
          if (!open && !renameSaving) setRenaming(null);
        }}
      >
        <DialogContent className="rms-dialog" showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>{t("녹음 이름 바꾸기")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={storeRename}>
            <DialogBody>
              <Input
                autoFocus
                required
                readOnly={renameSaving}
                value={renameTitle}
                maxLength={200}
                aria-label={t("녹음 이름")}
                onChange={(event) => setRenameTitle(event.target.value)}
              />
            </DialogBody>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={renameSaving}
                onClick={() => setRenaming(null)}
              >
                {t("취소")}
              </Button>
              <Button type="submit" disabled={renameSaving || !renameTitle.trim()}>
                {renameSaving ? t("저장 중") : t("저장")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={consent} onOpenChange={setConsent}>
        <DialogContent className="rms-dialog" showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>{t("녹음을 시작할까요?")}</DialogTitle>
          </DialogHeader>
          <DialogBody>
            {/* 꼭 필요한 확인은 동의 하나라 가장 크게 둡니다(REC-03). */}
            <label
              className="recording-consent"
              data-checked={agree || undefined}
            >
              <Checkbox
                checked={agree}
                onCheckedChange={(next) => setAgree(next)}
              />
              <span>
                {liveText && speechSupported
                  ? t("참석자에게 녹음과 받아쓰기를 알리고 동의를 받았어요.")
                  : t("참석자에게 녹음을 알리고 동의를 받았어요.")}
              </span>
            </label>
            <label className="recording-option">
              <span>
                <strong>{t("실시간 받아쓰기")}</strong>
                <small id={speechNoticeId}>
                  {speechSupported
                    ? t("음성이 브라우저의 음성 인식 서버로 전송될 수 있어요.")
                    : t("이 브라우저에서는 음성만 녹음할 수 있어요.")}
                </small>
              </span>
              <Switch
                checked={liveText && speechSupported}
                disabled={!speechSupported}
                aria-describedby={speechNoticeId}
                onCheckedChange={(next) => setLiveText(next)}
              />
            </label>
            <p className="recording-limit">
              {recorder.scope === "app"
                ? t(
                    "최대 2시간, 500MB까지 녹음돼요. 다른 화면으로 가도 이어져요.",
                  )
                : t("최대 2시간, 500MB까지 녹음돼요.")}
            </p>
            {/* 바로 위 동의 칸이 이유를 말해 주므로 화면 읽기용으로만 남깁니다. */}
            <div className="sr-only">{agreeReason.node}</div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConsent(false)}>
              {t("취소")}
            </Button>
            <Button
              disabled={!agree || state !== "idle" || elsewhere}
              aria-describedby={agreeReason.describedBy}
              onClick={start}
            >
              {t("녹음 시작")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
