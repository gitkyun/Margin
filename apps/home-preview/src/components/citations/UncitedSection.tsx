import { useEffect, useId, useMemo, useRef, useState } from "react";
import { getTextSerializersFromSchema } from "@tiptap/core";
import type { Editor } from "@tiptap/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  recordBase,
  type CitationCheck,
  type DocumentRecord,
} from "@/lib/domain";
import { textMap, toEditorRange } from "@/lib/edit-suggestions";
import { t } from "@/lib/i18n";
import { friendlyError } from "@/lib/supabase";
import { requestUncited } from "@/lib/repository";
import {
  estimateUncitedCredits,
  UNCITED_LIMIT,
  uncitedHash,
  uncitedSentences,
} from "@/lib/scholar/uncited-check";
import { useWorkspace } from "@/lib/workspace";
import { MONTHLY_AI_CREDITS, shareOfMonth, shareText } from "@/lib/ai-usage";

const reasonLabels = {
  statistic: () => t("수치와 통계"),
  causal: () => t("인과 주장"),
  generalization: () => t("일반화"),
  prior_work: () => t("선행연구 언급"),
  definition: () => t("정의와 개념의 출처"),
};

export function UncitedSection({
  document,
  body,
  editor,
  onReveal,
  onTask,
}: {
  document: DocumentRecord;
  body: string;
  editor: Editor | null;
  onReveal(text: string, range: { from: number; to: number }): void;
  onTask(task: { text: string; heading?: string }): void;
}) {
  const id = useId();
  const { data, mode, save, user } = useWorkspace();
  const controller = useRef<AbortController | null>(null);
  const [running, setRunning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [local, setLocal] = useState<{
    row: CitationCheck;
    saved: boolean;
  } | null>(null);
  const pending = local && !local.saved ? local.row : null;
  useEffect(() => () => controller.current?.abort(), []);

  const sentences = useMemo(() => uncitedSentences(body), [body]);
  const picked = useMemo(
    () =>
      sentences
        .slice(0, UNCITED_LIMIT)
        .map(({ index, text }) => ({ index, text })),
    [sentences],
  );
  const latest = data.citationChecks.reduce<CitationCheck | null>(
    (found, row) =>
      row.documentId === document.id &&
      row.uncited &&
      !row.archivedAt &&
      (!found || found.checkedAt < row.checkedAt)
        ? row
        : found,
    null,
  );
  const shown =
    local && (!latest || local.row.checkedAt >= latest.checkedAt)
      ? local.row
      : latest;
  const result = shown?.uncited;

  async function persist(row: CitationCheck) {
    setSaving(true);
    setError("");
    try {
      await save("citationChecks", row);
      setLocal({ row, saved: true });
    } catch {
      setError(t("점검 결과를 저장하지 못했어요. 다시 저장해 주세요."));
    } finally {
      setSaving(false);
    }
  }

  async function run() {
    if (!picked.length || controller.current || saving || pending) return;
    const run = new AbortController();
    controller.current = run;
    setRunning(true);
    setError("");
    try {
      const found = await requestUncited(
        {
          researchId: document.researchId,
          clientRunId: crypto.randomUUID(),
          sentences: picked,
          totalCount: sentences.length,
        },
        run.signal,
      );
      if (run.signal.aborted) return;
      if (!found) throw new Error(t("인용 점검 결과를 받지 못했어요. 다시 시도해 주세요."));
      // 기존 비공개 인용 점검 레코드의 계약을 유지하며, 별도 결과라는 표식을 둡니다.
      const record: CitationCheck = {
        ...recordBase(document.researchId),
        visibility: "private",
        createdBy: user.id,
        updatedBy: user.id,
        documentId: document.id,
        versionId: null,
        checkedAt: new Date().toISOString(),
        entryIndex: 0,
        entryText: "citation_uncited",
        entryHash: uncitedHash("citation_uncited"),
        bib: { verdict: "excluded", fields: [] },
        uncited: {
          ...found,
          revision: document.revision,
          rows: found.rows.map((row) => ({
            ...row,
            hash: uncitedHash(row.text),
          })),
        },
      };
      setLocal({ row: record, saved: false });
      setRunning(false);
      await persist(record);
    } catch (caught) {
      if (!run.signal.aborted)
        setError(
          friendlyError(caught),
        );
    } finally {
      controller.current = null;
      setRunning(false);
    }
  }

  function act(
    sentence: (typeof sentences)[number],
    action: "reveal" | "task",
  ) {
    if (!editor || editor.isDestroyed) return;
    const doc = editor.state.doc;
    const map = textMap(doc, getTextSerializersFromSchema(editor.schema));
    const range = toEditorRange(map, sentence.start, sentence.end);
    if (
      !range ||
      map.text.slice(sentence.start, sentence.end) !== sentence.text
    )
      return;
    if (action === "reveal") {
      onReveal(sentence.text, range);
    } else {
      let heading: string | undefined;
      doc.nodesBetween(0, range.from, (node) => {
        if (node.type.name === "heading") heading = node.textContent;
      });
      onTask({ text: sentence.text, heading });
    }
  }

  return (
    <section className="citation-uncited" aria-labelledby={id}>
      <h3 id={id}>{t("인용이 더 필요할 수 있는 문장")}</h3>
      {picked.length > 0 ? (
        <p className="citation-secondary">
          {t("문장 {count}개를 AI로 확인해요 · 이번 달 한도의 {share}", {
            count: picked.length,
            // 서버가 미리 잡아 두는 최대치와 같은 계산이라 '최대'로 적어요(D-PRD-29).
            share: shareText(
              shareOfMonth(estimateUncitedCredits(picked), MONTHLY_AI_CREDITS) ?? 0,
              { max: true },
            ),
          })}
        </p>
      ) : (
        <p className="citation-secondary">{t("확인할 문장이 없어요.")}</p>
      )}
      {sentences.length > UNCITED_LIMIT && (
        <p className="citation-meta">
          {t("전체 {total}개 중 앞의 {count}개만 확인해요.", {
            total: sentences.length,
            count: UNCITED_LIMIT,
          })}
        </p>
      )}
      {mode !== "connected" && picked.length > 0 && (
        <p className="citation-secondary">
          {t("문장 찾기는 로그인한 연구에서 실행할 수 있어요.")}
        </p>
      )}
      <div className="citation-actions">
        {running ? (
          <>
            <span role="status" className="citation-secondary citation-running">
              <Spinner size={14} />
              {t("인용이 더 필요할 수 있는 문장을 찾고 있어요.")}
            </span>
            <Button
              size="xs"
              variant="ghost"
              onClick={() => controller.current?.abort()}
            >
              {t("중단")}
            </Button>
          </>
        ) : pending ? (
          <Button
            size="xs"
            variant="outline"
            disabled={saving}
            onClick={() => void persist(pending)}
          >
            {saving ? t("저장 중") : t("다시 저장")}
          </Button>
        ) : (
          <Button
            size="xs"
            variant={result ? "outline" : "default"}
            disabled={mode !== "connected" || !picked.length}
            onClick={() => void run()}
          >
            {error ? t("다시 시도") : t("문장 찾기")}
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="citation-secondary">
          {error}
        </p>
      )}
      {result && (
        <>
          <p className="citation-meta">
            {result.scope === "partial"
              ? t("전체 {total}개 중 앞의 {count}개를 확인했어요.", {
                  total: result.totalCount,
                  count: result.sentenceCount,
                })
              : t("문장 {count}개를 확인했어요.", {
                  count: result.sentenceCount,
                })}
          </p>
          {result.rows.length === 0 ? (
            <p className="citation-secondary">
              {t("인용이 더 필요할 수 있는 문장을 찾지 못했어요.")}
            </p>
          ) : (
            <ul className="citation-claims">
              {result.rows.map((row) => {
                const matches = (sentence: (typeof sentences)[number]) =>
                  sentence.text === row.text;
                const original = sentences[row.index - 1];
                const current =
                  original && matches(original)
                    ? original
                    : sentences.find(matches);
                return (
                  <li
                    key={row.index}
                    className="citation-claim citation-uncited-row"
                    data-stale={!current || undefined}
                  >
                    <div className="citation-claim-head">
                      <Badge tone="cautionary">
                        {reasonLabels[row.reason]()}
                      </Badge>
                      <p className="citation-meta">{t("AI 판단")}</p>
                    </div>
                    <p className="citation-uncited-text">{row.text}</p>
                    {row.note && (
                      <p className="citation-secondary">{row.note}</p>
                    )}
                    {!current && (
                      <p className="citation-meta">
                        {t("원고가 바뀌어 다시 확인 필요")}
                      </p>
                    )}
                    <div className="citation-actions">
                      <Button
                        size="xs"
                        variant="outline"
                        disabled={!current || !editor}
                        onClick={() => current && act(current, "reveal")}
                      >
                        {t("원고에서 보기")}
                      </Button>
                      <Button
                        size="xs"
                        variant="outline"
                        disabled={!current || !editor}
                        onClick={() => current && act(current, "task")}
                      >
                        {t("할 일로")}
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
