import { PanelModeActions } from "@/components/margin-panel/PanelModeActions";
import { Spinner } from "@/components/ui/spinner";
import { useEffect, useId, useRef, useState } from "react";
import Markdown from "react-markdown";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import { useActivePdf } from "@/lib/active-pdf";
import { executeAI } from "@/lib/repository";
import { useWorkspace } from "@/lib/workspace";
import { useAIUnavailable } from "@/lib/ai-unavailable";
import { AIUnavailableNote } from "@/components/ai/AIUnavailableNote";
import { Segments } from "@/components/experience";
import { Button } from "@/components/ui/button";
import { Hint } from "@/components/ui/hint";
import { Icon } from "@/components/icons";
import {
  SaveDraftDialog,
  type DraftSource,
} from "@/pages/assistant/SaveDraftDialog";
import "./paper-translate-panel.css";

type Scope = "page" | "all" | "selection";

const ALLOWED_ELEMENTS = [
  "h1",
  "h2",
  "h3",
  "h4",
  "p",
  "br",
  "strong",
  "em",
  "del",
  "code",
  "pre",
  "ul",
  "ol",
  "li",
  "blockquote",
  "hr",
];

/**
 * 전역 사이드 창(#margin-panel)의 문맥형 논문 번역·요약 탭.
 * PDF를 열었을 때만 레일에 나타나며, 현재 쪽 동기화·선택 문단 번역·전체 논문 요약을 한곳에서 처리해요.
 */
export function PaperTranslateSidePanel({
  onClose,
}: {
  onClose(): void;
}) {
  const { mode, refresh } = useWorkspace();
  // 'AI 사용 불가' 공용 상태(QA-44): 실행 버튼을 처음부터 끄고 같은 이유를 보여 줍니다.
  const aiUnavailable = useAIUnavailable();
  const aiUnavailableId = useId();
  const { activePdf, selectionRequest, askWithContext } = useActivePdf();
  const [scope, setScope] = useState<Scope>("page");
  const [results, setResults] = useState<Record<string, string>>({});
  const [selectedSnippet, setSelectedSnippet] = useState<{
    versionId: string;
    page: number;
    text: string;
  } | null>(null);
  const [runningKey, setRunningKey] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [draftSource, setDraftSource] = useState<DraftSource | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const handledSelectionAt = useRef<number>(0);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const versionId = activePdf?.version.id ?? "";
  const currentPage = activePdf?.currentPage ?? 1;

  // 다른 PDF나 버전으로 바꾸면 이전 요청을 중단하고 오류 상태를 비웁니다(MAT-01).
  useEffect(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setRunningKey(null);
    setError("");
  }, [versionId]);

  const hasSelection =
    !!selectedSnippet && selectedSnippet.versionId === versionId;

  useEffect(() => {
    if (!hasSelection && scope === "selection") {
      setScope("page");
    }
  }, [hasSelection, scope]);

  async function runTranslate(
    targetScope: Scope,
    snippetOverride?: { page: number; text: string },
  ) {
    if (!activePdf) return;
    if (mode !== "connected" || aiUnavailable) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const { researchId, material, version } = activePdf;
    const snippet =
      targetScope === "selection"
        ? (snippetOverride ??
          (selectedSnippet?.versionId === version.id ? selectedSnippet : null))
        : null;

    const targetPage =
      targetScope === "selection" && snippet ? snippet.page : currentPage;
    const key =
      targetScope === "page"
        ? `${version.id}:p:${targetPage}`
        : targetScope === "selection" && snippet
          ? `${version.id}:sel:${snippet.page}:${snippet.text.slice(0, 80)}`
          : `${version.id}:all`;

    setScope(targetScope);
    setRunningKey(key);
    setError("");

    try {
      let sourceText = "";
      let question = "";
      if (targetScope === "selection" && snippet) {
        sourceText = `[${snippet.page}쪽 선택 문단]\n${snippet.text}`; // i18n-ignore: AI context header
        question = t(
          "{title} {page}쪽에서 선택한 문단을 학술 한국어로 정확히 번역하고 핵심 의미와 용어를 정리해 주세요.",
          { title: material.title, page: snippet.page },
        );
      } else if (targetScope === "page") {
        const extracted = await activePdf.getPageText(targetPage);
        sourceText = extracted.trim();
        question = sourceText
          ? t("{title}의 {page}쪽을 학술 한국어로 요약하고 번역해 주세요.", {
              title: material.title,
              page: targetPage,
            })
          : t(
              "{title} PDF의 {page}쪽을 읽어 학술 한국어로 요약하고 번역해 주세요.",
              { title: material.title, page: targetPage },
            );
      } else {
        const extracted = await activePdf.getAllText(110000);
        sourceText = extracted.trim();
        question = t("{title} 논문 전체를 학술 한국어로 요약하고 번역해 주세요.", {
          title: material.title,
        });
      }

      const result = await executeAI(
        {
          mode: "translate_paper",
          researchId,
          versionId: version.id,
          clientRunId: crypto.randomUUID(),
          sourceText,
          question,
        },
        controller.signal,
      );
      const answer = result.answer?.trim();
      if (!answer) {
        throw new Error(t("번역문과 요약을 만들지 못했어요. 다시 시도해 주세요."));
      }
      setResults((prev) => ({ ...prev, [key]: answer }));
      void refresh().catch(() => undefined);
    } catch (e) {
      if (controller.signal.aborted) return;
      setError((e as Error).message);
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setRunningKey(null);
      }
    }
  }

  // PDF 본문에서 문단을 드래그해 '번역·해설'을 눌렀을 때 바로 실행합니다.
  useEffect(() => {
    if (
      !activePdf ||
      !selectionRequest ||
      selectionRequest.at === handledSelectionAt.current
    )
      return;
    handledSelectionAt.current = selectionRequest.at;
    const nextSnippet = {
      versionId: activePdf.version.id,
      page: selectionRequest.page,
      text: selectionRequest.text,
    };
    setSelectedSnippet(nextSnippet);
    void runTranslate("selection", nextSnippet);
  }, [activePdf, selectionRequest]);

  if (!activePdf) {
    return (
      <section
        className="paper-translate-panel"
        aria-label={t("논문 번역")}
      >
        <div className="paper-translate-head panel-head">
          <h2>{t("논문 번역")}</h2>
          <div className="paper-translate-head-meta">
            <PanelModeActions />
            <Button
              variant="ghost"
              size="icon-sm"
              className="ia-panel-close"
              aria-label={t("논문 번역 창 닫기")}
              onClick={onClose}
            >
              <Icon name="close" size={18} />
            </Button>
          </div>
        </div>
        <div className="paper-translate-empty">
          <p>{t("원고에서 PDF 논문을 열면 쪽별 번역과 요약을 볼 수 있어요.")}</p>
        </div>
      </section>
    );
  }

  const { researchId, material, version } = activePdf;
  const activeKey =
    scope === "page"
      ? `${version.id}:p:${currentPage}`
      : scope === "selection" && hasSelection
        ? `${version.id}:sel:${selectedSnippet.page}:${selectedSnippet.text.slice(0, 80)}`
        : `${version.id}:all`;
  const activeText = results[activeKey] ?? "";
  const isRunning = runningKey !== null;

  const translatedPages = Object.keys(results)
    .filter((k) => k.startsWith(`${version.id}:p:`))
    .map((k) => Number(k.split(":p:")[1]))
    .filter((n) => Number.isFinite(n))
    .sort((a, b) => a - b);

  async function copyResult() {
    if (!activeText) return;
    try {
      await navigator.clipboard.writeText(activeText);
      toast.success(t("번역문과 요약을 복사했어요."));
    } catch {
      toast.error(t("복사하지 못했어요. 본문을 직접 선택해 복사해 주세요."));
    }
  }

  async function askFollowUp() {
    if (!activePdf) return;
    const pageNum =
      scope === "selection" && hasSelection ? selectedSnippet.page : currentPage;
    const text =
      scope === "selection" && hasSelection
        ? selectedSnippet.text
        : (await activePdf.getPageText(pageNum)) || activeText.slice(0, 4000);
    askWithContext({
      kind: "versions",
      id: version.id,
      title: `${material.title} v${version.number}`,
      page: pageNum,
      text: text || material.title,
    });
  }

  const ctaLabel =
    scope === "page"
      ? t("{page}쪽 번역과 요약", { page: currentPage })
      : scope === "selection"
        ? t("선택 문단 번역")
        : t("전체 번역과 요약");

  return (
    <section
      className="paper-translate-panel"
      aria-label={t("논문 번역")}
    >
      <div className="paper-translate-head panel-head">
        <h2>{t("논문 번역")}</h2>
        <div className="paper-translate-head-meta">
          <span className="paper-translate-page-badge">
            v{version.number} · {t("{page}쪽", { page: currentPage })}
          </span>
          <PanelModeActions />
          <Button
            variant="ghost"
            size="icon-sm"
            className="ia-panel-close"
            aria-label={t("논문 번역 창 닫기")}
            onClick={onClose}
          >
            <Icon name="close" size={18} />
          </Button>
        </div>
      </div>

      <div className="paper-translate-controls">
        <Segments
          size="small"
          fill
          label={t("번역 범위")}
          value={scope}
          onChange={(next) => {
            setError("");
            setScope(next as Scope);
          }}
          options={[
            {
              value: "page",
              label: t("현재 쪽 ({page}p)", { page: currentPage }),
            },
            { value: "all", label: t("전체 논문") },
            ...(hasSelection
              ? [{ value: "selection", label: t("선택 문단") }]
              : []),
          ]}
        />

        {scope === "page" && translatedPages.length > 0 && (
          <div
            className="paper-translate-pages"
            role="group"
            aria-label={t("번역한 쪽 바로가기")}
          >
            {translatedPages.map((p) => (
              <button
                key={p}
                type="button"
                className="paper-translate-page-chip"
                data-active={p === currentPage || undefined}
                onClick={() => activePdf.goToPage(p)}
              >
                {p}p
              </button>
            ))}
          </div>
        )}

        {scope === "selection" && hasSelection && (
          <blockquote className="paper-translate-quote">
            <span>{t("{page}쪽 선택 문단", { page: selectedSnippet.page })}</span>
            <p>{selectedSnippet.text}</p>
          </blockquote>
        )}
      </div>

      {error && (
        <p className="rms-error paper-translate-error" role="alert">
          {error}
        </p>
      )}

      {isRunning ? (
        <div className="paper-translate-status" role="status">
          <div className="paper-translate-status-row">
            <Spinner size={15} />
            <p>
              {scope === "page"
                ? t("{page}쪽을 한국어 논문 문체로 번역하고 요약하는 중이에요.", {
                    page: currentPage,
                  })
                : scope === "selection"
                  ? t("선택한 문단을 번역하고 핵심을 정리하고 있어요.")
                  : t("논문 전체를 읽고 번역문과 요약을 만들고 있어요.")}
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              abortRef.current?.abort();
              abortRef.current = null;
              setRunningKey(null);
            }}
          >
            {t("중단")}
          </Button>
        </div>
      ) : activeText ? (
        <>
          <div className="paper-translate-body">
            <Markdown allowedElements={ALLOWED_ELEMENTS} unwrapDisallowed>
              {activeText}
            </Markdown>
          </div>
          <div className="paper-translate-footer">
            <Button
              size="sm"
              variant="outline"
              onClick={() => void copyResult()}
            >
              <Icon name="copy" size={14} />
              {t("복사")}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                setDraftSource({
                  text: activeText,
                  question: `${material.title} (${
                    scope === "page"
                      ? t("{page}쪽 번역과 요약", { page: currentPage })
                      : scope === "selection" && hasSelection
                        ? t("{page}쪽 문단 번역", { page: selectedSnippet.page })
                        : t("번역과 요약")
                  })`,
                  contexts: [
                    {
                      kind: "versions",
                      id: version.id,
                      title: `${material.title} v${version.number}`,
                      page:
                        scope === "all"
                          ? undefined
                          : scope === "selection" && hasSelection
                            ? selectedSnippet.page
                            : currentPage,
                    },
                  ],
                })
              }
            >
              <Icon name="file" variant="fill" size={14} />
              {t("글로 저장")}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => void askFollowUp()}
            >
              <Icon name="sparkles" variant="fill" size={14} />
              {t("도우미 질문")}
            </Button>
            <span className="paper-translate-spacer" />
            <Hint label={t("다시 번역")} position="top-center">
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={t("다시 번역")}
                disabled={!!aiUnavailable}
                aria-describedby={aiUnavailable ? aiUnavailableId : undefined}
                onClick={() => void runTranslate(scope)}
              >
                <Icon name="refresh" size={15} />
              </Button>
            </Hint>
          </div>
          {/* 'AI 사용 불가' 공용 상태(QA-44): 결과를 본 뒤에도 다시 번역이 왜 꺼졌는지 같은 문구로 알려요. */}
          <AIUnavailableNote id={aiUnavailableId} reason={aiUnavailable} />
        </>
      ) : (
        <div className="paper-translate-empty">
          <p>
            {scope === "page"
              ? t(
                  "지금 보고 있는 {page}쪽을 학술 한국어로 번역하고 핵심을 요약해요.",
                  { page: currentPage },
                )
              : scope === "selection"
                ? t("드래그해 고른 문단을 학술 한국어로 번역하고 용어를 정리해요.")
                : t(
                    "연구 목적과 방법, 결과를 요약하고 주요 내용을 번역해요. 스캔한 PDF도 읽을 수 있어요.",
                  )}
          </p>
          <Button
            disabled={!!aiUnavailable}
            aria-describedby={aiUnavailable ? aiUnavailableId : undefined}
            onClick={() => void runTranslate(scope)}
          >
            <Icon name="sparkles" variant="fill" size={16} />
            {ctaLabel}
          </Button>
          <AIUnavailableNote id={aiUnavailableId} reason={aiUnavailable} />
        </div>
      )}

      <SaveDraftDialog
        researchId={researchId}
        source={draftSource}
        onClose={() => setDraftSource(null)}
      />
    </section>
  );
}
