import { Checkbox } from "@montage-ui/core";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icons";
import { StatusBadge, InlineEmpty } from "@/components/common";
import { modeLabels } from "@/lib/experience";
import { formatDateTime, type SavedAICandidate } from "@/lib/domain";
import { t } from "@/lib/i18n";
import { useAIUsage } from "@/lib/ai-usage";
import { useAICapabilities } from "@/lib/ai-capabilities";
import { researchModelLabel } from "@/lib/assistant-presentation";
import { runCreditsLabel } from "@/lib/assistant-runs";

export type AssistantPanelTab = "suggestions" | "runs";

/** 한 번에 고를 수 있는 근거 수 */
export const MAX_SOURCES = 8;

export interface BatchCandidateResult {
  succeededIds: string[];
  failed: { id: string; title: string; error: string }[];
}

const RUN_STATE_LABELS: Record<string, string> = {
  running: t("실행 중"),
  complete: t("성공"),
  failed: t("실패"),
  cancelled: t("중단"),
};

interface RunRecord {
  id: string;
  mode: string;
  status: string;
  createdAt: string;
  model?: string | null;
  error?: string | null;
}

/** 사이드 창 연구 도우미의 제안·실행 내역 보기(06 §2.7·§2.8)가 받는 값 */
export interface AssistantPanelProps {
  pending: SavedAICandidate[];
  onAdopt(candidate: SavedAICandidate): void;
  onDismiss(candidate: SavedAICandidate): void;
  onBatchAdopt?(candidates: SavedAICandidate[]): Promise<BatchCandidateResult>;
  onBatchDismiss?(candidates: SavedAICandidate[]): Promise<BatchCandidateResult>;
  runs: RunRecord[];
  onCancelRun(runId: string): void;
  /** 실행 내역 줄을 누르면 갈 곳(06 §2.8). 갈 곳이 없으면 undefined이고 줄을 누를 수 없습니다. */
  runLink?(runId: string): (() => void) | undefined;
}

function candidateTargetLabel(item: SavedAICandidate): string {
  const hasMeeting = item.contexts?.some((c) => c.kind === "meetings");
  const hasFeedback = item.contexts?.some((c) => c.kind === "feedback");
  if (item.mode === "organize_meeting" && hasMeeting) {
    if (item.candidate.category === "decision") return t("결정");
    if (item.candidate.category === "question") return t("질문");
    return t("피드백");
  }
  if (item.mode === "suggest_revisions" && hasFeedback) return t("수정 방법");
  return t("할 일");
}

function candidateSourceSummary(item: SavedAICandidate): string {
  const titles = (item.contexts ?? [])
    .map((c) => c.title?.trim())
    .filter(Boolean);
  return titles.length ? titles.join(", ") : "";
}

/** 제안 보기(06 §2.7): 연구 도우미 화면의 패널과 사이드 창의 '제안' 보기가 함께 씁니다. */
export function AssistantSuggestions({
  pending: suggestions,
  runId,
  onShowAll,
  onAdopt,
  onDismiss,
  onBatchAdopt,
  onBatchDismiss,
}: Pick<
  AssistantPanelProps,
  "pending" | "onAdopt" | "onDismiss" | "onBatchAdopt" | "onBatchDismiss"
> & { runId?: string | null; onShowAll?(): void }) {
  const pending = useMemo(
    () => runId ? suggestions.filter((item) => item.runId === runId) : suggestions,
    [runId, suggestions],
  );
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmBatch, setConfirmBatch] = useState(false);
  const [batchBusy, setBatchBusy] = useState(false);
  const [failures, setFailures] = useState<
    { id: string; title: string; error: string }[]
  >([]);

  useEffect(() => {
    const valid = new Set(pending.map((item) => item.id));
    setSelectedIds((prev) => prev.filter((id) => valid.has(id)));
    setFailures((prev) => prev.filter((f) => valid.has(f.id)));
  }, [pending]);

  const selectedItems = pending.filter((item) => selectedIds.includes(item.id));
  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };
  const allSelected =
    pending.length > 0 && selectedIds.length === pending.length;

  async function runBatchAdopt(targets: SavedAICandidate[]) {
    if (!onBatchAdopt || !targets.length || batchBusy) return;
    setBatchBusy(true);
    try {
      const result = await onBatchAdopt(targets);
      setConfirmBatch(false);
      setFailures(result.failed);
      setSelectedIds(result.failed.map((f) => f.id));
    } finally {
      setBatchBusy(false);
    }
  }

  async function runBatchDismiss(targets: SavedAICandidate[]) {
    if (!onBatchDismiss || !targets.length || batchBusy) return;
    setBatchBusy(true);
    try {
      const result = await onBatchDismiss(targets);
      setFailures(result.failed);
      setSelectedIds(result.failed.map((f) => f.id));
    } finally {
      setBatchBusy(false);
    }
  }

  const batchEnabled = !!(onBatchAdopt || onBatchDismiss);

  return (
    <div className="panel-frame-body">
      <h3>
        {runId ? t("이 실행의 AI 제안") : t("확인할 AI 제안")}
        <span className="count-chip">{pending.length}</span>
      </h3>
      {runId && (
        <Button size="sm" variant="ghost" onClick={onShowAll}>
          {t("전체 제안 보기")}
        </Button>
      )}
      {batchEnabled && pending.length > 0 && (
        <div className="button-row" role="toolbar" aria-label={t("제안 일괄 정리")}>
          <Button
            size="sm"
            variant="ghost"
            disabled={batchBusy}
            onClick={() =>
              setSelectedIds(allSelected ? [] : pending.map((item) => item.id))
            }
          >
            {allSelected ? t("선택 해제") : t("전체 선택")}
          </Button>
          {onBatchAdopt && selectedItems.length > 0 && (
            <Button
              size="sm"
              variant="outline"
              disabled={batchBusy}
              onClick={() => setConfirmBatch(true)}
            >
              {t("선택한 제안 저장 ({count})", { count: selectedItems.length })}
            </Button>
          )}
          {onBatchDismiss && selectedItems.length > 0 && (
            <Button
              size="sm"
              variant="ghost"
              disabled={batchBusy}
              onClick={() => void runBatchDismiss(selectedItems)}
            >
              {t("선택한 제안 제외")}
            </Button>
          )}
        </div>
      )}
      {confirmBatch && selectedItems.length > 0 && (
        <aside className="inline-notice" role="region" aria-label={t("저장 전 확인")}>
          <p>
            <strong>
              {t("선택한 {count}개 항목을 나만 볼 수 있는 기록으로 추가해요.", {
                count: selectedItems.length,
              })}
            </strong>
          </p>
          <ul>
            {selectedItems.map((item) => (
              <li key={item.id}>
                [{candidateTargetLabel(item)}] {item.title}
              </li>
            ))}
          </ul>
          <div className="button-row">
            <Button
              size="sm"
              variant="ghost"
              disabled={batchBusy}
              onClick={() => setConfirmBatch(false)}
            >
              {t("취소")}
            </Button>
            <Button
              size="sm"
              disabled={batchBusy}
              onClick={() => void runBatchAdopt(selectedItems)}
            >
              {batchBusy ? t("저장 중") : t("선택하고 저장")}
            </Button>
          </div>
        </aside>
      )}
      {failures.length > 0 && (
        <div className="rms-error" role="alert">
          <p>
            {t("제안 {count}개를 저장하지 못했어요.", {
              count: failures.length,
            })}
          </p>
          <ul>
            {failures.map((f) => (
              <li key={f.id}>
                {f.title}: {f.error}
              </li>
            ))}
          </ul>
          {onBatchAdopt && (
            <Button
              size="sm"
              variant="outline"
              disabled={batchBusy}
              onClick={() =>
                void runBatchAdopt(
                  pending.filter((item) =>
                    failures.some((f) => f.id === item.id),
                  ),
                )
              }
            >
              {t("실패한 항목 다시 시도")}
            </Button>
          )}
        </div>
      )}
      {pending.map((item) => {
        const source = candidateSourceSummary(item);
        const checked = selectedIds.includes(item.id);
        return (
          <article key={item.id} className="candidate-overview-row">
            <div>
              <div className="button-row">
                {batchEnabled && (
                  <Checkbox
                    size="small"
                    tight
                    aria-label={t("{title} 선택", { title: item.title })}
                    checked={checked}
                    disabled={batchBusy}
                    onCheckedChange={() => toggleSelect(item.id)}
                  />
                )}
                <StatusBadge>
                  {modeLabels[item.mode ?? ""] ?? t("AI 제안")}
                </StatusBadge>
                <StatusBadge tone="cautionary">{t("대기 중")}</StatusBadge>
              </div>
              {source && (
                <small className="panel-frame-note">
                  {t("출처 · {source}", { source })}
                </small>
              )}
              <h4>{item.title}</h4>
              <p>{item.candidate.body ?? item.candidate.method}</p>
              {item.candidate.sourceQuote && (
                <blockquote>
                  <small>{t("원문 인용")}</small>
                  {item.candidate.sourceQuote}
                </blockquote>
              )}
              {item.candidate.assumptions && (
                <p className="candidate-assumption">
                  {t("확인할 가정: {assumptions}", {
                    assumptions: item.candidate.assumptions,
                  })}
                </p>
              )}
            </div>
            <div className="button-row">
              <Button
                size="sm"
                variant="ghost"
                disabled={batchBusy}
                onClick={() => onDismiss(item)}
              >
                {t("사용하지 않기")}
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={batchBusy}
                onClick={() => onAdopt(item)}
              >
                {t("선택하기")}
              </Button>
            </div>
            <small className="panel-frame-note">
              {t(
                "선택한 제안만 기록에 남아요. 선택하지 않은 제안은 나만 볼 수 있어요.",
              )}
            </small>
          </article>
        );
      })}
      {!pending.length && (
        <InlineEmpty variant="panel">
          {runId ? t("이 실행에 남은 제안이 없어요.") : t("AI 제안이 나오면 여기에 표시돼요.")}
        </InlineEmpty>
      )}
    </div>
  );
}

/** 실행 내역(06 §2.8): 연구 도우미 화면의 패널과 사이드 창의 '실행 내역' 보기가 함께 씁니다. */
export function AssistantRuns({
  runs,
  onCancelRun,
  runLink,
}: Pick<AssistantPanelProps, "runs" | "onCancelRun" | "runLink">) {
  // 쓴 사용량(월 한도 대비 %)은 서버의 정산 이력에 같은 실행이 있을 때만 보입니다(06 §2.8).
  const usage = useAIUsage();
  const caps = useAICapabilities();
  const credits = usage.isError ? undefined : usage.data?.credits;
  const models = caps.isError ? [] : (caps.data?.models ?? []);
  const modelNameOf = (id?: string | null) => {
    if (!id) return undefined;
    const found = models.find((m) => m.id === id);
    return found ? researchModelLabel(found) : researchModelLabel({ id, label: id });
  };
  return (
    <div className="panel-frame-body">
      <h3>{t("실행 내역")}</h3>
      {runs.map((run) => {
        const open = runLink?.(run.id);
        const content = (
          <>
            <Icon
              name={
                run.status === "complete"
                  ? "check"
                  : run.status === "failed"
                    ? "warning"
                    : "sparkles"
              }
              size={18}
            />
            <div>
              <strong>{modeLabels[run.mode] ?? t("연구 대화")}</strong>
              <small>
                {[
                  formatDateTime(run.createdAt),
                  modelNameOf(run.model),
                  runCreditsLabel(credits, run.id),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </small>
              {run.error && <p>{run.error}</p>}
            </div>
            <StatusBadge
              tone={
                run.status === "complete"
                  ? "positive"
                  : run.status === "failed"
                    ? "negative"
                    : "neutral"
              }
            >
              {RUN_STATE_LABELS[run.status]}
            </StatusBadge>
          </>
        );
        return (
          <div className="run-row" key={run.id}>
            {open ? (
              <button type="button" className="run-row-link" onClick={open}>
                {content}
                <Icon name="chevron-right" size={16} />
              </button>
            ) : (
              content
            )}
            {run.status === "running" && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onCancelRun(run.id)}
              >
                {t("중단")}
              </Button>
            )}
          </div>
        );
      })}
      {!runs.length && (
        <InlineEmpty variant="panel">
          {t("아직 실행 내역이 없어요.")}
        </InlineEmpty>
      )}
      <p className="panel-frame-note">
        {t("이번 달 사용량은")} <Link to="?settings=usage">{t("설정")}</Link>
        {t("에서 볼 수 있어요.")}
      </p>
    </div>
  );
}
