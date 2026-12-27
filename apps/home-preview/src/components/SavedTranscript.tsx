import { friendlyError } from "@/lib/supabase";
import { t } from "@/lib/i18n";
import { useEffect, useId, useRef, useState } from "react";
import { formatDateTime, type AudioSource } from "@/lib/domain";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useWorkspace } from "@/lib/workspace";
import { executeAI } from "@/lib/repository";
import { useNavigationGuard } from "@/lib/navigation-guard";
import {
  getLiveTranscript,
  saveLiveTranscript,
  downloadTranscript,
  type LiveTranscript,
} from "@/lib/live-transcript";
import type { Recording } from "@/lib/domain";
import { isUncertain, timeRangeForSelection } from "@/lib/recording-timeline";
import {
  addMark,
  kindAt,
  markedPieces,
  overlapsMark,
  removeMarks,
  validMarks,
} from "@/lib/recording-marks";
import { isMarkKey } from "@/lib/mark-key";
import { markKindLabel } from "@/lib/mark-kinds";
import { markKindOptions } from "./recording/mark-kind-options";
import {
  pickRange,
  sentenceAt,
  sentenceRanges,
  stepSentence,
  type SentencePick,
} from "@/lib/sentence-keys";
import {
  SelectionToolbar,
  selectOffsets,
  useDomSelection,
  type SelectionAction,
} from "./recording/SelectionPopover";
import {
  SyncedTranscript,
  type SyncedTranscriptSegment,
} from "./recording/SyncedTranscript";
import { Button } from "./ui/button";
import { Icon } from "./icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { useConfirm } from "./ConfirmDialog";
import { DisabledReason, StatusBadge } from "./common";
import { Disclosure } from "./ui/disclosure";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "./ui/dialog";

/** 전사문에서 고른 글로 만들 항목과 그 글의 녹음 위치 */
export interface TranscriptPick {
  kind: "feedback" | "task" | "decision" | "question";
  text: string;
  /** 녹음 위치를 찾지 못하면 없어요(직접 고친 문장 등). */
  source?: AudioSource;
}

export function SavedTranscript({
  recording,
  defaultOpen = false,
  memoShared,
  onAppend,
  onPick,
}: {
  recording: Recording;
  /** `?src=transcript` 진입 시 자동으로 펼칩니다(REC-03). */
  defaultOpen?: boolean;
  memoShared: boolean;
  onAppend?: (text: string) => void;
  onPick?: (pick: TranscriptPick) => void;
}) {
  const { mode, user, save } = useWorkspace(),
    cache = useQueryClient();
  const textBox = useRef<HTMLDivElement>(null),
    textHost = useRef<HTMLDivElement>(null),
    [marking, setMarking] = useState(false);
  const query = useQuery({
    queryKey: ["live-transcript", mode, user.id, recording.id],
    queryFn: () => getLiveTranscript(recording.id, user.id, mode),
    retry: 1,
  });
  const [draft, setDraft] = useState<string | null>(null),
    [saving, setSaving] = useState(false),
    [transcribing, setTranscribing] = useState(false),
    [punctuating, setPunctuating] = useState(false),
    [error, setError] = useState(""),
    [append, setAppend] = useState(false),
    [transcriptOpen, setTranscriptOpen] = useState(defaultOpen);
  useEffect(() => {
    if (defaultOpen) {
      setTranscriptOpen(true);
    }
  }, [defaultOpen]);
  useEffect(() => {
    if (draft !== null) {
      setTranscriptOpen(true);
    }
  }, [draft]);
  const base = useRef<LiveTranscript | null>(null),
    saveReasonId = useId();
  const [confirmDialog, confirm] = useConfirm();
  const current = query.data,
    dirty = draft !== null && draft !== base.current?.edited_text;
  // 재생 위치와 전사문 연결: 녹음에 문장별 시간이 있을 때만 쓰고, 없으면 시간을 만들지 않아요.
  const [playMs, setPlayMs] = useState(0);
  const audioId = `audio-${recording.id}`;
  useEffect(() => {
    const audio = document.getElementById(audioId);
    if (!(audio instanceof HTMLAudioElement)) return;
    const sync = () => setPlayMs(audio.currentTime * 1000);
    audio.addEventListener("timeupdate", sync);
    audio.addEventListener("seeked", sync);
    return () => {
      audio.removeEventListener("timeupdate", sync);
      audio.removeEventListener("seeked", sync);
    };
  }, [audioId]);
  const timedSegments: SyncedTranscriptSegment[] | null =
    current &&
    recording.segmentTimes &&
    recording.segmentTimes.length === current.raw_segments.length
      ? current.raw_segments.flatMap((part, i) => {
          const time = recording.segmentTimes?.[i];
          if (!time || !part.text.trim()) return [];
          return [
            {
              startMs: time.startMs,
              endMs: time.endMs,
              text: part.text.trim(),
              pending: !part.final,
              unsure: isUncertain(time.confidence),
            },
          ];
        })
      : null;
  function seekAudio(startMs: number) {
    const audio = document.getElementById(audioId);
    if (!(audio instanceof HTMLAudioElement) || !audio.src) {
      toast.info(t("위의 ‘재생’을 먼저 눌러 주세요."));
      return;
    }
    audio.currentTime = startMs / 1000;
  }
  const selection = useDomSelection(
    textBox,
    textHost,
    draft === null && !!current?.edited_text,
  );
  // 키보드로 읽기(04 §5.1): ↑/↓로 고른 문장 번호와, 화면 낭독기에 알릴 고른 글
  const keyPick = useRef<SentencePick | null>(null),
    [spoken, setSpoken] = useState(""),
    readingHintId = useId();
  // 고른 글이 있을 때 `H`로 형광펜(04 §11). 칠할 수 있을 때만 아래 렌더에서 채웁니다.
  const markShortcut = useRef<(() => void) | null>(null);
  markShortcut.current = null;
  useEffect(() => {
    let previous: { code: string; at: number } | null = null;
    const onKey = (event: KeyboardEvent) => {
      const before =
        previous && event.timeStamp - previous.at < 1000
          ? previous.code
          : undefined;
      previous = { code: event.code, at: event.timeStamp };
      const run = markShortcut.current;
      if (!run || !isMarkKey(event, before)) return;
      event.preventDefault();
      run();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  useNavigationGuard({
    dirty,
    busy: saving,
    label: t("수정 중인 받아쓴 글"),
    exportDraft: () =>
      draft === null ? null : { title: t("수정 중인 받아쓴 글"), text: draft },
    onDiscard: () => {
      setDraft(null);
      base.current = null;
    },
  });
  async function store() {
    if (!base.current || draft === null) return;
    setSaving(true);
    setError("");
    try {
      const saved = await saveLiveTranscript(
        { ...base.current, edited_text: draft },
        recording.researchId,
        user.id,
        mode,
      );
      cache.setQueryData(
        ["live-transcript", mode, user.id, recording.id],
        saved,
      );
      setDraft(null);
      base.current = null;
      toast.success(t("받아쓴 글을 저장했어요."));
    } catch (e) {
      setError(friendlyError(e));
      if ((e as Error & { code?: string }).code === "PT409")
        void query.refetch();
    } finally {
      setSaving(false);
    }
  }
  async function changeMarks(next: Recording["transcriptMarks"]) {
    setMarking(true);
    try {
      await save("recordings", { ...recording, transcriptMarks: next });
    } catch (e) {
      toast.error(friendlyError(e));
    } finally {
      setMarking(false);
    }
  }
  async function punctuateWithAI(existing: LiveTranscript) {
    if (!existing.edited_text.trim() || punctuating) return;
    const ok = await confirm({
      title: t("AI로 다듬을까요?"),
      description: t(
        "띄어쓰기와 문장을 고쳐 지금 글을 바꿔요. 처음 받아쓴 글은 ‘원문 보기’에 남아요.",
      ),
      confirmLabel: t("AI 다듬기"),
    });
    if (!ok) return;
    setPunctuating(true);
    setError("");
    try {
      const result = await executeAI({
        mode: "punctuate_transcript",
        model: "gemini-4-neon",
        researchId: recording.researchId,
        recordingId: recording.id,
        clientRunId: crypto.randomUUID(),
        sourceText: existing.edited_text,
      });
      const text = result.answer?.trim();
      if (!text) {
        throw new Error(
          t("AI가 다듬은 글을 받지 못했어요. 다시 시도해 주세요."),
        );
      }
      const saved = await saveLiveTranscript(
        {
          recording_id: recording.id,
          raw_segments: existing.raw_segments,
          edited_text: text,
          consent_at: existing.consent_at,
          warnings: existing.warnings,
          revision: existing.revision,
        },
        recording.researchId,
        user.id,
        mode,
      );
      cache.setQueryData(
        ["live-transcript", mode, user.id, recording.id],
        saved,
      );
      setTranscriptOpen(true);
      toast.success(t("AI가 글을 다듬었어요."));
    } catch (e) {
      setError(friendlyError(e));
      if ((e as Error & { code?: string }).code === "PT409")
        void query.refetch();
    } finally {
      setPunctuating(false);
    }
  }
  async function transcribeWithAI(existing: LiveTranscript | null) {
    if (existing) {
      const ok = await confirm({
        title: t("다시 받아쓸까요?"),
        description: t(
          "녹음을 처음부터 다시 받아써 지금 글을 바꿔요. 처음 받아쓴 글은 ‘원문 보기’에 남아요.",
        ),
        confirmLabel: t("다시 받아쓰기"),
      });
      if (!ok) return;
    }
    setTranscribing(true);
    setError("");
    try {
      const result = await executeAI({
        mode: "transcribe_recording",
        model: "gemini-4-neon",
        researchId: recording.researchId,
        recordingId: recording.id,
        clientRunId: crypto.randomUUID(),
        sourceText: "",
      });
      const text = result.answer?.trim();
      if (!text) {
        throw new Error(t("녹음에서 받아쓸 말을 찾지 못했어요."));
      }
      const saved = await saveLiveTranscript(
        existing
          ? {
              recording_id: recording.id,
              raw_segments: existing.raw_segments,
              edited_text: text,
              consent_at: existing.consent_at,
              warnings: existing.warnings,
              revision: existing.revision,
            }
          : {
              recording_id: recording.id,
              raw_segments: result.transcriptSegments ?? [
                { text, final: true },
              ],
              edited_text: text,
              consent_at: recording.consentAt || new Date().toISOString(),
              warnings: [],
              revision: 0,
            },
        recording.researchId,
        user.id,
        mode,
      );
      cache.setQueryData(
        ["live-transcript", mode, user.id, recording.id],
        saved,
      );
      setDraft(null);
      base.current = null;
      setTranscriptOpen(true);
      toast.success(t("AI 받아쓰기를 마쳤어요."));
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setTranscribing(false);
    }
  }
  if (query.isPending)
    return (
      <p className="student-footnote" role="status">
        {t("받아쓴 글 불러오는 중")}
      </p>
    );
  if (query.isError)
    return (
      <div className="transcript-notice" role="alert">
        {t("받아쓴 글을 불러오지 못했어요.")}{" "}
        <Button
          size="sm"
          variant="outline"
          onClick={() => void query.refetch()}
        >
          {t("다시 불러오기")}
        </Button>
      </div>
    );
  if (!current) {
    if (mode !== "connected") return null;
    return (
      <div className="saved-transcript">
        <div className="saved-transcript-empty">
          <span className="student-footnote">
            {t("누가 언제 한 말인지 표시해요.")}
          </span>
          <Button
            size="sm"
            variant="outline"
            disabled={transcribing}
            onClick={() => void transcribeWithAI(null)}
          >
            {transcribing ? t("AI 받아쓰는 중") : t("AI 받아쓰기")}
          </Button>
        </div>
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
      </div>
    );
  }
  const value = draft ?? current.edited_text;
  const conflict = Boolean(
    draft !== null &&
    base.current &&
    base.current.revision !== current.revision,
  );
  // 충돌은 위 안내가 이미 알려 주므로 바뀐 것이 없을 때만 이유를 보여요.
  const saveReason =
    draft !== null &&
    !saving &&
    !conflict &&
    !dirty &&
    t("바뀐 내용이 없어요.");
  const marks = validMarks(recording.transcriptMarks, current.edited_text);
  const lostMarks = (recording.transcriptMarks?.length ?? 0) > marks.length;
  const picked = selection.picked;
  const pickActions: SelectionAction[] = [];
  if (picked && draft === null) {
    const text = current.edited_text;
    const marked = overlapsMark(marks, text, picked.start, picked.end);
    if (!marking) {
      const toggleMark = () =>
        void changeMarks(
          marked
            ? removeMarks(marks, text, picked.start, picked.end)
            : addMark(marks, text, picked.start, picked.end),
        );
      markShortcut.current = () => {
        toggleMark();
        selection.clear();
      };
      pickActions.push({
        key: "mark",
        icon: "edit",
        label: marked ? t("형광펜 지우기") : t("형광펜"),
        shortcut: "H",
        onSelect: toggleMark,
        // ▾: 종류를 골라 칠하거나, 칠한 곳의 종류를 바꿔요(6단계).
        ...markKindOptions(
          kindAt(marks, text, picked.start, picked.end),
          (kind) =>
            void changeMarks(
              addMark(marks, text, picked.start, picked.end, kind),
            ),
        ),
      });
    }
    if (onPick) {
      const range = timeRangeForSelection(
        current.raw_segments,
        recording.segmentTimes,
        text,
        picked.start,
        picked.end,
      );
      const source = range
        ? {
            meetingId: recording.meetingId,
            recordingId: recording.id,
            ...range,
          }
        : undefined;
      const pick = (kind: TranscriptPick["kind"]) => () => {
        window.getSelection()?.removeAllRanges();
        onPick({ kind, text: picked.text, source });
      };
      pickActions.push(
        {
          key: "feedback",
          icon: "plus",
          label: t("피드백"),
          onSelect: pick("feedback"),
        },
        {
          key: "task",
          icon: "plus",
          label: t("할 일"),
          onSelect: pick("task"),
        },
        {
          key: "decision",
          icon: "plus",
          label: t("결정"),
          onSelect: pick("decision"),
        },
        {
          key: "question",
          icon: "plus",
          label: t("질문"),
          onSelect: pick("question"),
        },
      );
    }
  }
  /** ↑/↓ 문장 이동, Shift+↑/↓ 범위, Enter 선택 메뉴, Esc 고르기 취소(04 §5.1·§11) */
  function onReadingKey(event: React.KeyboardEvent<HTMLDivElement>) {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      event.nativeEvent.isComposing ||
      !current
    )
      return;
    const box = event.currentTarget;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const text = current.edited_text;
      const ranges = sentenceRanges(text);
      if (!ranges.length) return;
      event.preventDefault();
      let pick = keyPick.current;
      if (!pick && picked) {
        const index = sentenceAt(ranges, picked.start);
        pick = { anchor: index, focus: index };
      }
      const next = stepSentence(
        pick,
        ranges.length,
        event.key === "ArrowDown" ? 1 : -1,
        event.shiftKey,
      );
      if (!next) return;
      keyPick.current = next;
      const { start, end } = pickRange(ranges, next);
      const range = selectOffsets(box, start, end);
      if (range) keepInView(box, range);
      selection.refresh(false);
      setSpoken(text.slice(start, end));
    } else if (event.key === "Enter" && picked) {
      event.preventDefault();
      selection.refresh(true);
      // 막대가 뜨면 첫 버튼으로 들어가 Tab·Enter로 고릅니다. Esc는 이 글로 돌아와요.
      requestAnimationFrame(() =>
        textHost.current
          ?.querySelector<HTMLElement>(".selection-toolbar button")
          ?.focus(),
      );
    } else if (event.key === "Escape" && (picked || keyPick.current)) {
      keyPick.current = null;
      window.getSelection()?.removeAllRanges();
      selection.clear();
      setSpoken("");
    }
  }
  /** 막대를 닫을 때 초점이 막대 안에 있었으면 전사문으로 돌려놓아요. */
  function dismissToolbar() {
    const inside = (document.activeElement as HTMLElement | null)?.closest(
      ".selection-toolbar",
    );
    selection.clear();
    if (inside) textBox.current?.focus();
  }
  const original = (
        <Disclosure key="original" className="transcript-original" summary={t("원문 보기")}>
          {timedSegments?.length ? (
            <SyncedTranscript
              segments={timedSegments}
              currentMs={playMs}
              onSeek={seekAudio}
            />
          ) : current.raw_segments.length ? (
            current.raw_segments.map((part, i) => {
              const unsure = isUncertain(
                recording.segmentTimes?.[i]?.confidence,
              );
              return (
                <p key={i}>
                  {!part.final && (
                    <StatusBadge tone="cautionary">{t("미확정")}</StatusBadge>
                  )}{" "}
                  <span
                    className={unsure ? "speech-uncertain" : undefined}
                    title={unsure ? t("잘못 받아썼을 수 있어요") : undefined}
                  >
                    {part.text}
                  </span>
                  {unsure && (
                    <span className="sr-only">
                      {" "}
                      ({t("잘못 받아썼을 수 있어요")})
                    </span>
                  )}
                </p>
              );
            })
          ) : (
            <p>{t("받아쓰기 원문이 없어요.")}</p>
          )}
        </Disclosure>
  );
  const actions = (
        <div key="actions" className="transcript-actions">
          <span className="transcript-version">
            {punctuating
              ? t("AI로 다듬는 중")
              : transcribing
                ? t("받아쓰는 중")
                : t("{date} 수정", {
                    date: formatDateTime(current.updated_at),
                  })}
          </span>
          {draft === null ? (
            <Button
              size="sm"
              variant="outline"
              disabled={transcribing || punctuating}
              onClick={() => {
                base.current = current;
                setDraft(current.edited_text);
              }}
            >
              {t("글 수정")}
            </Button>
          ) : (
            <>
              <Button
                size="sm"
                variant="outline"
                disabled={saving}
                onClick={() => {
                  base.current = null;
                  setDraft(null);
                  setError("");
                }}
              >
                {t("취소")}
              </Button>
              <Button
                size="sm"
                disabled={saving || conflict || !dirty}
                aria-describedby={saveReason ? saveReasonId : undefined}
                onClick={() => void store()}
              >
                {saving ? t("저장 중") : t("글 저장")}
              </Button>
            </>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger>
              <Button
                size="icon-sm"
                variant="ghost"
                disabled={saving || transcribing || punctuating}
                aria-label={t("받아쓴 글 메뉴")}
              >
                <Icon name="more" size={18} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {draft === null && mode === "connected" && (
                <>
                  {!!current.edited_text.trim() && (
                    <DropdownMenuItem
                      onSelect={() => void punctuateWithAI(current)}
                    >
                      <Icon name="sparkles" size={16} />
                      {t("AI 다듬기")}
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem
                    onSelect={() => void transcribeWithAI(current)}
                  >
                    <Icon name="mic" size={16} />
                    {t("다시 받아쓰기")}
                  </DropdownMenuItem>
                </>
              )}
              {onAppend && !dirty && !!current.edited_text.trim() && (
                <DropdownMenuItem onSelect={() => setAppend(true)}>
                  <Icon name="plus" size={16} />
                  {t("미팅 메모에 추가")}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                onSelect={() => downloadTranscript(value, recording.title)}
              >
                <Icon name="download" size={16} />
                {t("TXT 내려받기")}
              </DropdownMenuItem>
              {draft === null && mode === "connected" && (
                <DropdownMenuLabel>
                  {t(
                    "AI 받아쓰기는 음성을, AI 다듬기는 글과 음성을 구글 AI로 보내요.",
                  )}
                </DropdownMenuLabel>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
  );
  return (
    <Disclosure
      className="saved-transcript"
      open={transcriptOpen}
      onOpenChange={setTranscriptOpen}
      summary={
        <>
          {t("받아쓴 글")}
          <span className="saved-transcript-count">
            {t("{count}자", {
              count: current.edited_text.length.toLocaleString(),
            })}
          </span>
          {/* 받아쓴 글은 늘 나만 봐요. 미팅을 함께 볼 때만 다르다는 것을 알립니다(N175). */}
          {memoShared && (
            <StatusBadge tone="neutral">{t("나만 보기")}</StatusBadge>
          )}
        </>
      }
    >
      <div className="transcript-content">
        {current.warnings.length > 0 && (
          <div className="transcript-notice">
            {t("받아쓰기가 끊긴 구간이 있는지 녹음을 듣고 확인해 주세요.")}
          </div>
        )}
        {draft === null ? (
          <div className="selection-host" ref={textHost}>
            <div
              className="transcript-text"
              ref={textBox}
              tabIndex={value ? 0 : undefined}
              role={value ? "document" : undefined}
              aria-label={value ? t("받아쓴 글") : undefined}
              aria-describedby={value ? readingHintId : undefined}
              onKeyDown={value ? onReadingKey : undefined}
              onMouseDown={() => {
                keyPick.current = null;
              }}
            >
              {value
                ? markedPieces(value, marks).map((piece) =>
                    piece.marked ? (
                      <mark
                        key={piece.start}
                        className="transcript-mark"
                        data-kind={piece.kind}
                        data-label={t("형광펜 {kind}", {
                          kind: markKindLabel(piece.kind),
                        })}
                        title={markKindLabel(piece.kind)}
                      >
                        {piece.text}
                      </mark>
                    ) : (
                      piece.text
                    ),
                  )
                : t("받아쓴 글이 없어요. 녹음을 들으며 직접 적어 보세요.")}
            </div>
            <span className="sr-only" aria-live="polite">
              {spoken}
            </span>
            <SelectionToolbar
              anchor={selection.anchor}
              actions={pickActions}
              onDismiss={dismissToolbar}
              label={t("고른 글로 기록 만들기")}
            />
          </div>
        ) : (
          <label className="transcript-field">
            {t("글 수정")}
            <textarea
              value={value}
              maxLength={100000}
              onChange={(e) => setDraft(e.target.value)}
              disabled={saving}
              rows={9}
            />
          </label>
        )}
        {draft === null && !!value && (
          <p className="transcript-mark-hint" id={readingHintId}>
            {onPick
              ? t("문장을 고르면 형광펜, 피드백, 할 일로 남길 수 있어요.")
              : t("글을 고르면 형광펜을 칠할 수 있어요.")}
            {/* 키보드 조작은 화면 읽기와 단축키 창이 알려 줍니다. 눈으로 볼 안내는 한 줄만 둬요(REC-11). */}
            <span className="sr-only">
              {` ${t("키보드로는 위아래 화살표로 문장을 고르고, Shift를 함께 눌러 넓힌 뒤 Enter로 메뉴를 열어요. H를 누르면 형광펜을 칠해요.")}`}
            </span>
            {lostMarks && ` ${t("글을 고쳐 일부 형광펜 표시가 사라졌어요.")}`}
          </p>
        )}
        {error && (
          <p role="alert" className="rms-error">
            {error} {t("작성한 글은 이 화면에 그대로 있어요.")}
          </p>
        )}
        {conflict && (
          <div className="transcript-notice">
            <strong>{t("다른 창에서 이 글을 저장했어요.")}</strong>
            <Disclosure summary={t("최신 저장본과 비교하기")}>
              <p className="transcript-text">{current.edited_text}</p>
            </Disclosure>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                base.current = current;
                setError("");
              }}
            >
              {t("내 작성 내용 유지")}
            </Button>
            <p className="student-footnote">
              {t(
                "최신 저장본과 비교해 주세요. ‘글 저장’을 누르면 내 글로 바뀌어요.",
              )}
            </p>
          </div>
        )}
        {/* 고치는 동안에는 [취소]·[글 저장]이 글 칸 바로 아래에 와야 원문을 펼쳐 둬도 밀려나지 않아요. */}
        {draft === null ? [original, actions] : [actions, original]}
        <DisabledReason id={saveReasonId} reason={saveReason} />
      </div>
      <Dialog open={append} onOpenChange={setAppend}>
        <DialogContent showCloseButton={false} className="rms-dialog">
          <DialogHeader>
            <DialogTitle>{t("받아쓴 글을 메모에 추가할까요?")}</DialogTitle>
            <DialogDescription>
              {memoShared
                ? t("메모에 넣으면 공동연구자도 이 글을 볼 수 있어요.")
                : t("메모 끝에 받아쓴 글을 붙여요.")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAppend(false)}>
              {t("취소")}
            </Button>
            <Button
              onClick={() => {
                try {
                  onAppend?.(
                    `\n\n${t("‘{title}’에서 받아쓴 글", { title: recording.title })}\n${current.edited_text}`,
                  );
                  setAppend(false);
                  toast.success(
                    t(
                      "미팅 메모에 추가했어요. 메모가 저장됐는지 확인해 주세요.",
                    ),
                  );
                } catch (e) {
                  toast.error(friendlyError(e));
                }
              }}
            >
              {memoShared ? t("공동 메모에 추가") : t("메모에 추가")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {confirmDialog}
    </Disclosure>
  );
}

/** 키보드로 고른 문장이 전사문 상자(스크롤 영역) 밖이면 보이는 곳으로 옮겨요. */
function keepInView(box: HTMLElement, range: Range) {
  const rect = range.getBoundingClientRect(),
    frame = box.getBoundingClientRect(),
    gap = 8;
  if (rect.top < frame.top) box.scrollTop -= frame.top - rect.top + gap;
  else if (rect.bottom > frame.bottom)
    box.scrollTop += rect.bottom - frame.bottom + gap;
}
