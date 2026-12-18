import {
  useCallback,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { Editor } from "@tiptap/react";
import { getText, getTextSerializersFromSchema } from "@tiptap/core";
import { Link } from "react-router-dom";
import { Icon } from "@/components/icons";
import { PanelModeActions } from "@/components/margin-panel/PanelModeActions";
import { TaskCreateDialog } from "@/components/tasks/TaskCreateDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Disclosure } from "@/components/ui/disclosure";
import { SegmentedControl } from "@/components/ui/segmented";
import {
  type CitationCheck,
  type CitationSupport,
  type DocumentRecord,
  recordBase,
} from "@/lib/domain";
import { textMap } from "@/lib/edit-suggestions";
import { t } from "@/lib/i18n";
import { normalizeDoi } from "@/lib/scholar";
import { scholarErrorMessage } from "@/lib/scholar/client";
import {
  isCurrentCheck,
  readManuscript,
  runCitationChecks,
  summarizeChecks,
  type BibCheck,
} from "@/lib/scholar/citation-check";
import { useWorkspace } from "@/lib/workspace";
import { findQuoteRange } from "@/pages/writing/ai-review";
import { useEvidencePdf } from "./EvidencePdf";
import { SupportSection } from "./SupportSection";
import {
  citationNeedsReview,
  contradictsSource,
} from "@/lib/scholar/support-check";
import { UncitedSection } from "./UncitedSection";
import { verdictLabel } from "@/lib/scholar/citation-share";
import "./citation-panel.css";

function sourceLabel(source: NonNullable<BibCheck["source"]>) {
  return {
    doi: t("DOI 기준"),
    crossref: t("Crossref 기준"),
    openalex: t("OpenAlex 기준"),
  }[source];
}

function reasonLabel(reason: string) {
  switch (reason) {
    case "title":
      return t("참고문헌에서 조회할 제목을 찾지 못했어요.");
    case "ambiguous":
      return t(
        "제목이 같은 서지가 여러 건이라 어느 자료인지 확인하지 못했어요.",
      );
    default:
      return scholarErrorMessage(reason);
  }
}

function fieldLabel(field: BibCheck["fields"][number]["field"]) {
  return {
    title: t("제목"),
    authors: t("저자"),
    year: t("연도"),
    journal: t("학술지"),
    pages: t("쪽"),
    doi: "DOI",
  }[field];
}

/** 읽기 전용 편집기에서 한 구간을 브라우저 선택으로 표시해요. 고를 수 없으면 스크롤만 남아요. */
function selectInView(editor: Editor, range: { from: number; to: number }) {
  try {
    const start = editor.view.domAtPos(range.from);
    const end = editor.view.domAtPos(range.to);
    editor.view.dom.ownerDocument
      .getSelection()
      ?.setBaseAndExtent(start.node, start.offset, end.node, end.offset);
  } catch {
    // 문서가 바뀌어 위치가 맞지 않으면 선택 없이 둡니다.
  }
}

function referenceLocation(
  editor: Editor,
  quote: string,
  sectionOffset: number,
) {
  const doc = editor.state.doc;
  const map = textMap(doc, getTextSerializersFromSchema(editor.schema));
  let after =
    map.pos.slice(sectionOffset).find((position) => position >= 0) ??
    doc.content.size;
  const fromAfter = after;
  let from: number | undefined;
  for (const line of quote.split("\n")) {
    const range = findQuoteRange(doc, line, {
      from: after,
      to: doc.content.size,
    });
    if (!range) return null;
    from ??= range.from;
    after = range.to;
  }
  if (from === undefined) return null;
  let heading: string | undefined;
  doc.nodesBetween(0, fromAfter, (node) => {
    if (node.type.name === "heading") heading = node.textContent;
  });
  return { from, to: after, heading };
}

export function CitationPanel({
  document,
  citationStyle,
  editor,
  active,
  onClose,
  onRevealEditor,
  onResults,
}: {
  document: DocumentRecord;
  citationStyle?: string;
  editor: Editor | null;
  active: boolean;
  onClose(): void;
  onRevealEditor(): void;
  onResults(): void;
}) {
  const { data, mode, save, refresh } = useWorkspace();
  const id = useId();
  const evidencePdf = useEvidencePdf(
    !!editor,
    data.versions,
    document.researchId,
  );
  const subscribe = useCallback(
    (notify: () => void) => {
      editor?.on("transaction", notify);
      return () => {
        editor?.off("transaction", notify);
      };
    },
    [editor],
  );
  const savedText = document.text;
  const liveDoc = useSyncExternalStore(
    subscribe,
    () => editor?.state.doc ?? null,
  );
  const text = useMemo(
    () =>
      liveDoc
        ? getText(liveDoc, {
            textSerializers: getTextSerializersFromSchema(liveDoc.type.schema),
          })
        : savedText,
    [liveDoc, savedText],
  );
  const manuscript = useMemo(
    () => readManuscript(text, citationStyle),
    [text, citationStyle],
  );
  const [filter, setFilter] = useState("all");
  const [progress, setProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [localResults, setLocalResults] = useState<CitationCheck[]>([]);
  const [notice, setNotice] = useState("");
  const [saveFailed, setSaveFailed] = useState(false);
  const [task, setTask] = useState<{ text: string; heading?: string } | null>(
    null,
  );
  const controller = useRef<AbortController | null>(null);
  const current = useRef({ active, onResults });
  current.current = { active, onResults };

  const saved = data.citationChecks.filter(
    (check) => check.documentId === document.id && !check.archivedAt && !check.uncited,
  );
  const newestByEntry = new Map<string, CitationCheck>();
  for (const check of [...localResults, ...saved]) {
    const key = `${check.entryIndex}:${check.entryHash}`;
    if (
      !newestByEntry.has(key) ||
      newestByEntry.get(key)!.checkedAt < check.checkedAt
    )
      newestByEntry.set(key, check);
  }
  const latest = [...newestByEntry.values()];
  const latestRun = latest.reduce(
    (at, check) => (at < check.checkedAt ? check.checkedAt : at),
    "",
  );
  const results = latest
    .filter(
      (check) =>
        check.checkedAt === latestRun ||
        isCurrentCheck(check, manuscript.references),
    )
    .sort(
      (a, b) =>
        a.entryIndex - b.entryIndex || b.checkedAt.localeCompare(a.checkedAt),
    );
  // 순서만 바뀐 항목은 최신 점검을 한 번만 표시합니다.
  const visibleResults = results.filter((check) => {
    const matches = manuscript.references.filter(
      (entry) => entry.hash === check.entryHash,
    );
    return (
      matches.length > 1 ||
      !results.some(
        (other) =>
          other.entryHash === check.entryHash &&
          other.entryText === check.entryText &&
          other.checkedAt > check.checkedAt,
      )
    );
  });
  const checked = visibleResults.some((result) =>
    isCurrentCheck(result, manuscript.references),
  );
  const counts = summarizeChecks(
    visibleResults
      .filter((result) => isCurrentCheck(result, manuscript.references))
      .map(({ bib }) => bib),
  );
  // 줄마다 한 번 판정해 목록 거르기·요약 칩·빈 화면이 같은 결과를 씁니다(DC-17).
  const rows = visibleResults.map((row) => {
    const stale = !isCurrentCheck(row, manuscript.references);
    const entry = manuscript.references.find(
      ({ hash }) => hash === row.entryHash,
    );
    const claims = entry
      ? manuscript.claims[manuscript.references.indexOf(entry)].map(
          ({ text }) => text,
        )
      : [];
    return {
      row,
      stale,
      entry,
      claims,
      review: citationNeedsReview(row, { stale, claims }),
    };
  });
  const contradicted = rows.filter(
    ({ row, stale, claims }) => !stale && contradictsSource(row, claims),
  ).length;
  const shownRows =
    filter === "review" ? rows.filter(({ review }) => review) : rows;

  const retryIndices = manuscript.references.flatMap((entry, index) => {
    const matching = visibleResults.filter((row) =>
      isCurrentCheck(row, [entry]),
    );
    const result =
      matching.find((row) => row.entryIndex === index) ??
      (matching.length === 1 ? matching[0] : undefined);
    return result?.bib.verdict === "unverified" ? [index] : [];
  });

  async function start(
    indices = manuscript.references.map((_, index) => index),
  ) {
    if (controller.current || !indices.length) return;
    const abort = new AbortController();
    controller.current = abort;
    const total = indices.length;
    setProgress({ done: 0, total });
    setNotice("");
    setSaveFailed(false);
    const checkedAt = new Date().toISOString();
    const versionId =
      data.documentVersions
        .filter(
          (version) =>
            version.documentId === document.id &&
            version.text === text &&
            !version.archivedAt,
        )
        .sort((a, b) => b.number - a.number)[0]?.id ?? null;
    let done = 0;
    try {
      await runCitationChecks(
        indices.map((index) => manuscript.references[index]),
        mode,
        abort.signal,
        async (entry, bib, batchIndex) => {
          const entryIndex = indices[batchIndex];
          const row: CitationCheck = {
            ...recordBase(document.researchId),
            documentId: document.id,
            versionId,
            visibility: "private",
            entryText: entry.text,
            entryHash: entry.hash,
            entryIndex,
            bib,
            checkedAt,
          };
          if (done++ === 0 && current.current.active)
            current.current.onResults();
          setLocalResults((previous) => [
            ...previous.filter(
              (check) =>
                check.entryIndex !== entryIndex ||
                check.entryHash !== entry.hash,
            ),
            row,
          ]);
          setProgress({ done, total });
          try {
            await save("citationChecks", row, { skipRefresh: true });
          } catch {
            setSaveFailed(true);
          }
        },
      );
      if (abort.signal.aborted) setNotice(t("서지 점검을 중단했어요."));
      if (mode === "connected" && done) await refresh();
    } catch {
      setSaveFailed(true);
    } finally {
      controller.current = null;
      setProgress(null);
    }
  }

  async function saveSupport(row: CitationCheck, support: CitationSupport) {
    // 서버에 저장된 행(갱신 시각 포함)을 바탕으로 근거 결과만 덧붙입니다.
    const base = data.citationChecks.find(({ id }) => id === row.id) ?? row;
    const next = { ...base, support };
    setLocalResults((previous) => [
      ...previous.filter(({ id }) => id !== row.id),
      next,
    ]);
    try {
      await save("citationChecks", next);
    } catch {
      setSaveFailed(true);
    }
  }

  function locate(quote: string) {
    if (!editor || editor.isDestroyed) return null;
    return referenceLocation(editor, quote, manuscript.sectionOffset);
  }

  function reveal(quote: string, range: { from: number; to: number } | null = locate(quote)) {
    if (!editor || !range) {
      setNotice(t("원고에서 해당 항목을 찾지 못했어요."));
      return;
    }
    onRevealEditor();
    requestAnimationFrame(() => {
      if (editor.isDestroyed) return;
      editor.chain().setTextSelection(range).focus().scrollIntoView().run();
      // D22 휴대폰 읽기 화면은 편집기가 읽기 전용이라 ProseMirror가 화면 선택을 옮기지 않아요.
      // 브라우저 선택을 직접 맞춰서 찾은 문장이 눈에 보이게 합니다.
      if (!editor.isEditable) selectInView(editor, range);
    });
  }

  return (
    <section className="citation-panel" aria-labelledby={id}>
      <header className="citation-panel-head panel-head">
        <h2 id={id}>{t("인용")}</h2>
        <PanelModeActions />
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("인용 창 닫기")}
          className="ia-panel-close"
          onClick={onClose}
        >
          <Icon name="close" size={18} />
        </Button>
      </header>
      <div className="citation-panel-body">
        <div className="citation-intro">
          <p className="citation-meta">
            {t("본문 인용 {citations}개 · 참고문헌 {references}개", {
              citations: manuscript.citations.length,
              references: manuscript.references.length,
            })}
          </p>
          {manuscript.references.length > 0 && (
            <p className="citation-secondary">
              {t("서지 정보가 맞는 논문은 자료에 올린 PDF와 원고 문장을 대조해요.")}
            </p>
          )}
        </div>
        {!manuscript.hasHeading ? (
          <p>
            {t(
              "참고문헌 제목을 찾지 못했어요. 목록 앞에 ‘참고문헌’ 또는 ‘References’를 적어 주세요.",
            )}
          </p>
        ) : !manuscript.references.length ? (
          <p>{t("참고문헌 제목 아래에 목록을 적어 주세요.")}</p>
        ) : null}
        <div className="citation-actions">
          <Button
            size="sm"
            disabled={!editor || !manuscript.references.length || !!progress}
            onClick={() => void start()}
          >
            {checked ? t("서지 다시 점검") : t("서지 점검 시작")}
          </Button>
          {retryIndices.length > 0 && (
            <Button
              size="sm"
              variant="outline"
              disabled={!editor || !!progress}
              onClick={() => void start(retryIndices)}
            >
              {t("실패한 항목만 다시 점검")}
            </Button>
          )}
          {progress && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => controller.current?.abort()}
            >
              {t("중단")}
            </Button>
          )}
        </div>
        {progress && (
          <p role="status">{t("서지 점검 중 {done}/{total}", progress)}</p>
        )}
        {notice && <p role="status">{notice}</p>}
        {saveFailed && (
          <p role="status">
            {t(
              "일부 결과를 저장하지 못했어요. 이 화면에서는 결과를 확인할 수 있어요.",
            )}
          </p>
        )}
        {(visibleResults.length > 0 ||
          manuscript.citations.length > 0 ||
          manuscript.references.length > 0) && (
          <>
            <ul className="citation-summary" aria-label={t("인용 점검 요약")}>
              {visibleResults.length > 0 &&
                (Object.keys(counts) as BibCheck["verdict"][])
                  .filter((verdict) => counts[verdict] > 0)
                  .map((verdict) => (
                    <li
                      key={verdict}
                      data-tone={
                        verdict === "mismatch" || verdict === "not-found"
                          ? "caution"
                          : verdict === "match"
                            ? "positive"
                            : undefined
                      }
                    >
                      {t("{label} {count}개", {
                        label: verdictLabel(verdict),
                        count: counts[verdict],
                      })}
                    </li>
                  ))}
              {contradicted > 0 && (
                <li data-tone="caution">
                  {t("원문과 불일치 {count}개", { count: contradicted })}
                </li>
              )}
              {manuscript.unmatchedCitations.length > 0 && (
                <li className="citation-issue">
                  <Disclosure
                    summary={
                      <>
                        {t("짝 없는 본문 인용 {count}개", {
                          count: manuscript.unmatchedCitations.length,
                        })}
                        <Icon name="chevron-down" size={16} />
                      </>
                    }
                  >
                    <ul>
                      {manuscript.unmatchedCitations.map((citation, index) => (
                        <li key={index}>
                          {citation.text}
                          {citation.kind === "number" &&
                          citation.text !== `[${citation.number}]`
                            ? ` · ${citation.number}`
                            : ""}
                        </li>
                      ))}
                    </ul>
                  </Disclosure>
                </li>
              )}
              {manuscript.uncitedReferences.length > 0 && (
                <li className="citation-issue">
                  <Disclosure
                    summary={
                      <>
                        {t("인용되지 않은 참고문헌 {count}개", {
                          count: manuscript.uncitedReferences.length,
                        })}
                        <Icon name="chevron-down" size={16} />
                      </>
                    }
                  >
                    <ul>
                      {manuscript.uncitedReferences.map((entry, index) => (
                        <li key={index}>{entry.text}</li>
                      ))}
                    </ul>
                  </Disclosure>
                </li>
              )}
              {!manuscript.unmatchedCitations.length &&
                !manuscript.uncitedReferences.length &&
                manuscript.references.length > 0 && (
                  <li data-tone="positive">
                    {t("본문 인용과 목록의 짝이 모두 맞아요")}
                  </li>
                )}
            </ul>
            {visibleResults.length > 0 && (
              <SegmentedControl
                label={t("인용 점검 결과 보기")}
                size="small"
                value={filter}
                onValueChange={setFilter}
                options={[
                  { value: "all", label: t("전체") },
                  { value: "review", label: t("확인 필요만") },
                ]}
              />
            )}
            {filter === "review" && !shownRows.length && (
              <p className="citation-secondary" role="status">
                {t("확인이 필요한 항목이 없어요.")}
              </p>
            )}
            <ul className="citation-results">
              {shownRows.map(({ row, stale, entry, claims }) => {
                const doi = row.bib.doi ?? entry?.item.DOI;
                const material =
                  doi &&
                  data.materials.find(
                    (item) =>
                      item.researchId === document.researchId &&
                      !item.archivedAt &&
                      normalizeDoi(
                        item.work?.doi ?? item.work?.cslJson.DOI ?? "",
                      ) === doi,
                  );
                return (
                  <li key={row.id} className="citation-result">
                    <div
                      className="citation-result-bib"
                      data-stale={stale ? "" : undefined}
                    >
                      <div className="citation-badges">
                        <Badge
                          tone={
                            !stale &&
                            (row.bib.verdict === "mismatch" ||
                              row.bib.verdict === "not-found")
                              ? "cautionary"
                              : !stale && row.bib.verdict === "match"
                                ? "positive"
                                : "neutral"
                          }
                        >
                          {verdictLabel(row.bib.verdict)}
                        </Badge>
                        {row.bib.source && (
                          <Badge variant="outline">
                            {sourceLabel(row.bib.source)}
                          </Badge>
                        )}
                        {material && (
                          <Link
                            to={`/r/${document.researchId}/docs/m/${material.id}`}
                          >
                            <Badge variant="outline">{t("자료에 있음")}</Badge>
                          </Link>
                        )}
                      </div>
                      <p className="citation-entry">{row.entryText}</p>
                      {row.bib.reason && (
                        <p className="citation-secondary">
                          {reasonLabel(row.bib.reason)}
                        </p>
                      )}
                      {!!row.bib.fields.length && (
                        <dl className="citation-fields">
                          {row.bib.fields.map(({ field, entered, found, status }) => (
                            <div key={field}>
                              <dt>
                                {status === "variant"
                                  ? t("학술지나 학회 이름의 표기가 달라요")
                                  : fieldLabel(field)}
                              </dt>
                              <dd>
                                {entered} → {found}
                              </dd>
                            </div>
                          ))}
                        </dl>
                      )}
                      {stale && (
                        <p className="citation-secondary">
                          {t("원고가 바뀌어 다시 확인 필요")}
                        </p>
                      )}
                      <div className="citation-actions">
                        <Button
                          size="xs"
                          variant="outline"
                          disabled={stale || !editor}
                          onClick={() => reveal(entry?.text ?? row.entryText)}
                        >
                          {t("원고에서 보기")}
                        </Button>
                        <Button
                          size="xs"
                          variant="outline"
                          disabled={stale || !editor}
                          onClick={() => {
                            const quote = entry?.text ?? row.entryText;
                            setTask({
                              text: quote,
                              heading: locate(quote)?.heading,
                            });
                          }}
                        >
                          {t("할 일로")}
                        </Button>
                      </div>
                    </div>
                    <SupportSection
                      row={row}
                      title={entry?.item.title}
                      doi={doi}
                      stale={stale}
                      claims={claims}
                      onOpenEvidence={evidencePdf.open}
                      phone={evidencePdf.phone}
                      onChecked={(support) => saveSupport(row, support)}
                    />
                  </li>
                );
              })}
            </ul>
          </>
        )}
        <UncitedSection
          key={document.id}
          document={document}
          body={manuscript.body}
          editor={editor}
          onReveal={reveal}
          onTask={setTask}
        />
      </div>
      {evidencePdf.content}
      {task && (
        <TaskCreateDialog
          context={{
            researchId: document.researchId,
            documentId: document.id,
            documentQuote: task.text,
            sectionAnchor: task.heading,
          }}
          initialTitle={t("인용 확인: {entry}", {
            entry: [...task.text.replace(/\s+/gu, " ")].slice(0, 40).join(""),
          })}
          onClose={() => setTask(null)}
          onSaved={() => setTask(null)}
        />
      )}
    </section>
  );
}
