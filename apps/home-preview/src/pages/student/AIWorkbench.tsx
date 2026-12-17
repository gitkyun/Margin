import { AssistantMascot } from "@/components/brand/Brand";
import { WorkbenchLoading } from "@/pages/assistant/AssistantThinking";
import { workingMascot, workMessages } from "@/lib/assistant-presentation";
import {
  DEFAULT_THINKING,
  useAICapabilities,
  resolveAISelection,
} from "@/lib/ai-capabilities";
import { AIModelSelector } from "@/components/ai/AIModelSelector";
import { AICreditStatus } from "@/components/ai/AICreditStatus";
import { useAIUsage } from "@/lib/ai-usage";
import {
  AINotConfiguredError,
  useAINotConfigured,
} from "@/lib/ai-availability";
import { aiUnavailableReason } from "@/lib/ai-unavailable";
import { AIUnavailableNote } from "@/components/ai/AIUnavailableNote";
import { SelectField } from "@/components/experience";
import { useEffect, useId, useRef, useState } from "react";
import { useDisabledReason } from "@/components/common";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ConfirmDialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Icon } from "@/components/icons";
import { useWorkspace } from "@/lib/workspace";
import {
  recordBase,
  uid,
  type AICandidate,
  type AIInput,
  type BaseRecord,
  isLegacyOrganizeCandidate,
} from "@/lib/domain";
import { t } from "@/lib/i18n";
import { aiWaitKindForMode } from "@/lib/ai-wait";
import { ErrorNotice } from "./shared";

// Closing only hides the panel: generation keeps running and candidates stay
// until the student stops generation or the source changes.
export function AIWorkbench({
  title,
  input,
  hidden = false,
  stale = false,
  embedded = false,
  onClose,
  onRefresh,
  onSave,
}: {
  title: string;
  input: AIInput;
  hidden?: boolean;
  stale?: boolean;
  /** 여백 패널 틀 안에 들어가면 틀의 닫기 버튼을 씁니다. */
  embedded?: boolean;
  onClose(): void;
  onRefresh(): void;
  onSave(candidate: AICandidate, base: BaseRecord): Promise<void>;
}) {
  const { runAI, mode, user } = useWorkspace();
  const caps = useAICapabilities();
  const usage = useAIUsage();
  const [lastRunId, setLastRunId] = useState("");
  // 글쓰기 여백 패널의 AI 문장 점검. 피드백용 문구 대신 원고용 문구를 써요.
  const writing = input.mode === "review_writing";
  const aiNotConfigured = useAINotConfigured();
  // 미리보기·AI 미연결·원문 변경은 위 안내 문장이 이유라서 그 문장과 버튼을 잇습니다.
  const availabilityNoteId = useId(),
    staleNoteId = useId();
  // 'AI 사용 불가' 공용 상태(QA-44): 다른 AI 자리와 같은 판단·문구를 씁니다.
  const aiUnavailable = aiUnavailableReason(mode, aiNotConfigured);
  const aiBlocked = !!aiUnavailable;
  const sourceReason = useDisabledReason(
    !aiBlocked &&
      !input.sourceText.trim() &&
      t("원문이 비어 있어 제안받을 수 없어요."),
  );
  const [selectedModelId, setSelectedModelId] = useState(
    String(input.model ?? user.preferences?.model ?? ""),
  );
  const [preferredDepth, setPreferredDepth] = useState(
    String(input.thinking ?? user.preferences?.thinking ?? DEFAULT_THINKING),
  );
  const selection = resolveAISelection(caps.isError ? [] : caps.data?.models, {
    model: selectedModelId,
    thinking: preferredDepth,
  });
  const [running, setRunning] = useState(false);
  const [startedAt, setStartedAt] = useState(0);
  const [stopped, setStopped] = useState(false);
  const [candidates, setCandidates] = useState<AICandidate[]>([]);
  const [saved, setSaved] = useState<number[]>([]);
  const [saving, setSaving] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [model, setModel] = useState("");
  const candidateBases = useRef<BaseRecord[]>([]);
  const savingRef = useRef(false);
  const controller = useRef<AbortController | null>(null);
  const sequence = useRef(0);
  useEffect(
    () => () => {
      sequence.current++;
      controller.current?.abort();
    },
    [],
  );
  const [confirmDialog, confirm] = useConfirm();
  async function generate() {
    if (
      running ||
      savingRef.current ||
      aiBlocked ||
      stale ||
      !input.sourceText.trim()
    )
      return;
    if (!selection.model) {
      setError(t("사용 가능한 모델을 확인한 뒤 다시 보내 주세요."));
      return;
    }
    if (
      candidates.length &&
      !(await confirm({
        title: t(
          "지금 보이는 AI 제안을 새 제안으로 바꿀까요? 저장하지 않은 편집 내용은 사라져요.",
        ),
        confirmLabel: t("다시 제안받기"),
      }))
    )
      return;
    const current = ++sequence.current;
    const clientRunId = uid();
    setLastRunId(clientRunId);
    const abort = new AbortController();
    controller.current = abort;
    setRunning(true);
    setStartedAt(Date.now());
    setStopped(false);
    setError(null);
    try {
      const result = await runAI(
        {
          ...input,
          ...selection,
          clientRunId,
        },
        abort.signal,
      );
      if (current !== sequence.current) return;
      const usable = result.candidates.filter(isLegacyOrganizeCandidate);
      candidateBases.current = usable.map(() => recordBase(input.researchId));
      setCandidates(usable);
      setSaved([]);
      setModel(result.model);
    } catch (e) {
      if (current === sequence.current && !abort.signal.aborted)
        setError(
          // 연결 전이면 위 안내 줄이 대신 보여요.
          e instanceof AINotConfiguredError
            ? null
            : e instanceof Error
              ? e.message
              : t(
                  "AI 제안을 받지 못했어요. 다시 시도하거나 직접 작성해 주세요.",
                ),
        );
    } finally {
      if (current === sequence.current) setRunning(false);
      void usage.refetch();
    }
  }
  function cancel() {
    sequence.current++;
    controller.current?.abort();
    setRunning(false);
    setStopped(true);
    setError(t("제안받기를 중단했어요. 기록은 바뀌지 않았어요."));
  }
  function edit(index: number, change: Partial<AICandidate>) {
    setCandidates((items) =>
      items.map((item, i) => (i === index ? { ...item, ...change } : item)),
    );
  }
  async function saveCandidate(candidate: AICandidate, index: number) {
    if (savingRef.current || saved.includes(index)) return;
    if (stale) {
      setError(
        t(
          "AI를 실행한 뒤 원문이 바뀌었어요. 바뀐 원문으로 다시 제안받아 주세요.",
        ),
      );
      return;
    }
    if (
      !candidate.title.trim() ||
      !(candidate.method ?? candidate.body ?? "").trim()
    ) {
      setError(t("제목과 내용을 입력해 주세요."));
      return;
    }
    savingRef.current = true;
    setSaving(index);
    setError(null);
    try {
      await onSave(candidate, candidateBases.current[index]);
      setSaved((ids) => [...ids, index]);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : t(
              "저장하지 못했어요. 입력한 내용은 그대로 있으니 다시 시도해 주세요.",
            ),
      );
    } finally {
      savingRef.current = false;
      setSaving(null);
    }
  }
  return (
    <aside className="ai-workbench" aria-label={title} hidden={hidden}>
      {confirmDialog}
      <div className="ai-workbench-heading">
        <div className="ai-workbench-title">
          <AssistantMascot
            state={
              running
                ? workingMascot(input.mode)
                : stopped
                  ? "rest"
                  : error || stale
                    ? "attention"
                    : candidates.length
                      ? saved.length === candidates.length
                        ? "completed"
                        : "idea"
                      : "ready"
            }
            active={running}
            size={40}
          />
          <h3>{title}</h3>
        </div>
        {!embedded && (
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("{title} 닫기", { title })}
            disabled={saving !== null}
            onClick={onClose}
          >
            <Icon name="close" size={17} />
          </Button>
        )}
      </div>
      <div className="ai-scope">
        <span>{t("근거")}</span>
        <strong>
          {input.mode === "organize_meeting"
            ? t("이 미팅에 저장된 메모")
            : writing
              ? t("이 문서에서 고른 원문")
              : t("이 피드백의 내용")}
        </strong>
        <small>
          {t("{count}자", { count: input.sourceText.length.toLocaleString() })}
          {input.sourceRevision
            ? ` · ${t("원문 v{revision}", { revision: input.sourceRevision })}`
            : ""}
        </small>
      </div>
      <AIModelSelector
        models={caps.data?.models ?? []}
        model={selection.model}
        thinking={selection.thinking}
        disabled={running || saving !== null || aiBlocked}
        loading={mode === "connected" && caps.isPending}
        failed={caps.isError}
        onChange={(next) => {
          setSelectedModelId(next.model);
          setPreferredDepth(next.thinking);
        }}
      />
      {caps.isError && (
        <Button
          type="button"
          variant="link"
          onClick={() => void caps.refetch()}
        >
          {t("모델 다시 불러오기")}
        </Button>
      )}
      <AICreditStatus />
      {lastRunId && <AICreditStatus runId={lastRunId} />}
      <p className="ai-disclosure">
        {input.mode === "organize_meeting"
          ? t("원문과 AI 제안을 구분해 확인하고, 필요한 것만 저장하세요.")
          : t("원문과 AI 제안을 구분해 확인하고, 필요한 것만 선택하세요.")}
      </p>
      <AIUnavailableNote
        id={availabilityNoteId}
        className="student-inline-note"
        reason={aiUnavailable}
      />
      {stale && (
        <p id={staleNoteId} className="student-inline-note" role="status">
          {input.mode === "organize_meeting"
            ? t(
                "AI를 실행한 뒤 원문이 바뀌었어요. 아래 AI 제안은 바뀌기 전 원문을 기준으로 해서 저장할 수 없어요.",
              )
            : t(
                "AI를 실행한 뒤 원문이 바뀌었어요. 아래 AI 제안은 바뀌기 전 원문을 기준으로 해서 선택할 수 없어요.",
              )}
        </p>
      )}
      <div className="button-row">
        {running ? (
          <Button variant="outline" onClick={cancel}>
            {t("중단")}
          </Button>
        ) : stale ? (
          <Button onClick={onRefresh} disabled={saving !== null}>
            <Icon name="refresh" size={16} />
            {t("바뀐 원문 불러오기")}
          </Button>
        ) : (
          <Button
            onClick={generate}
            disabled={
              mode === "preview" ||
              aiNotConfigured ||
              !selection.model ||
              saving !== null ||
              !input.sourceText.trim()
            }
            aria-describedby={
              aiBlocked ? availabilityNoteId : sourceReason.describedBy
            }
          >
            <Icon name="sparkles" variant="fill" size={16} />
            {candidates.length ? t("다시 제안받기") : t("제안받기")}
          </Button>
        )}
      </div>
      {!running && !stale && sourceReason.node}
      {running && (
        <WorkbenchLoading
          label={workMessages[input.mode]}
          startedAt={startedAt}
          kind={aiWaitKindForMode(input.mode)}
          detail={t("제안을 저장하기 전에는 기록이 바뀌지 않아요.")}
        />
      )}
      <ErrorNotice error={error} />
      {candidates.length > 0 && (
        <div className="ai-candidate-list" aria-live="polite">
          <div className="margin-result-note">
            <div>
              <strong>
                {saved.length === candidates.length
                  ? input.mode === "organize_meeting"
                    ? t("AI 제안을 모두 저장했어요.")
                    : t("AI 제안을 모두 선택했어요.")
                  : t("AI 제안 {count}개를 확인해 주세요.", {
                      count: candidates.length,
                    })}
              </strong>
              <small>
                {t("원문과 비교하고, 필요한 내용은 고쳐서 저장할 수 있어요.")}
              </small>
            </div>
          </div>
          {candidates.map((candidate, index) => (
            <section
              className={`ai-candidate ${saved.includes(index) ? "is-saved" : ""}`}
              key={index}
            >
              <div className="ai-candidate-number">
                {input.mode === "organize_meeting"
                  ? t("정리 항목 {number}", { number: index + 1 })
                  : writing
                    ? t("문장 제안 {number}", { number: index + 1 })
                    : t("수정 방법 {number}", { number: index + 1 })}
                {saved.includes(index) && (
                  <span>
                    {input.mode === "organize_meeting"
                      ? t("저장됨")
                      : t("선택됨")}
                  </span>
                )}
              </div>
              {input.mode === "organize_meeting" && (
                <label className="field">
                  <span className="field-name">{t("종류")}</span>
                  <SelectField
                    className="native-select"
                    value={candidate.category ?? "feedback"}
                    onChange={(e) =>
                      edit(index, {
                        category: e.target.value as AICandidate["category"],
                      })
                    }
                    disabled={saving !== null || saved.includes(index)}
                  >
                    <option value="feedback">{t("피드백")}</option>
                    <option value="decision">{t("결정 사항")}</option>
                    <option value="question">{t("질문")}</option>
                  </SelectField>
                </label>
              )}
              <label className="field">
                <span className="field-name">{t("제목")}</span>
                <Input
                  aria-label={t("제목 (AI 제안 {number})", {
                    number: index + 1,
                  })}
                  value={candidate.title}
                  maxLength={200}
                  onChange={(e) => edit(index, { title: e.target.value })}
                  disabled={saving !== null || saved.includes(index)}
                />
              </label>
              {candidate.sourceQuote && (
                <blockquote className="source-excerpt">
                  <small>{t("원문 인용")}</small>
                  {candidate.sourceQuote}
                </blockquote>
              )}
              <label className="field">
                <span className="field-name">
                  {input.mode === "organize_meeting"
                    ? t("정리한 내용")
                    : t("어떻게 고칠지")}
                </span>
                <Textarea
                  aria-label={
                    input.mode === "organize_meeting"
                      ? t("정리한 내용 (AI 제안 {number})", {
                          number: index + 1,
                        })
                      : t("어떻게 고칠지 (AI 제안 {number})", {
                          number: index + 1,
                        })
                  }
                  value={candidate.method ?? candidate.body ?? ""}
                  maxLength={10000}
                  onChange={(e) =>
                    edit(
                      index,
                      input.mode === "organize_meeting"
                        ? { body: e.target.value }
                        : { method: e.target.value },
                    )
                  }
                  disabled={saving !== null || saved.includes(index)}
                  rows={4}
                />
              </label>
              {input.mode === "suggest_revisions" && (
                <>
                  <label className="field">
                    <span className="field-name">{t("예상 결과")}</span>
                    <Textarea
                      value={candidate.expectedResult ?? ""}
                      maxLength={10000}
                      onChange={(e) =>
                        edit(index, { expectedResult: e.target.value })
                      }
                      disabled={saving !== null || saved.includes(index)}
                      rows={2}
                    />
                  </label>
                  <label className="field">
                    <span className="field-name">{t("필요한 자료와 할 일")}</span>
                    <Textarea
                      value={candidate.requiredMaterials ?? ""}
                      maxLength={10000}
                      onChange={(e) =>
                        edit(index, { requiredMaterials: e.target.value })
                      }
                      disabled={saving !== null || saved.includes(index)}
                      rows={2}
                    />
                  </label>
                </>
              )}
              {candidate.assumptions && (
                <div className="ai-assumption">
                  <small>{t("확인이 필요한 가정")}</small>
                  <p>{candidate.assumptions}</p>
                </div>
              )}
              <Button
                variant="outline"
                disabled={saving !== null || saved.includes(index) || stale}
                aria-describedby={stale ? staleNoteId : undefined}
                onClick={() => saveCandidate(candidate, index)}
              >
                {saved.includes(index) ? (
                  <>
                    <Icon name="check" size={15} />
                    {input.mode === "organize_meeting"
                      ? t("저장됨")
                      : t("선택됨")}
                  </>
                ) : saving === index ? (
                  t("저장 중")
                ) : input.mode === "organize_meeting" ? (
                  t("이 항목 저장")
                ) : writing ? (
                  t("원문과 비교하기")
                ) : (
                  t("이 방법 선택")
                )}
              </Button>
              {!saved.includes(index) && (
                <small className="ai-candidate-note">
                  {input.mode === "organize_meeting"
                    ? t("저장한 항목만 기록에 남아요.")
                    : writing
                      ? t("비교 창에서 '반영'을 눌러야 글에 들어가요.")
                      : t("선택한 방법만 기록에 남아요.")}
                </small>
              )}
            </section>
          ))}
        </div>
      )}
      {model && (
        <p className="meta ai-model">
          {t("응답한 AI 모델 · {model}", { model })}
        </p>
      )}
    </aside>
  );
}
