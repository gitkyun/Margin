import { loadPdfJs } from "@/lib/pdf-js";
import { Spinner } from "./ui/spinner";
import { t } from "@/lib/i18n";
import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import { toast } from "sonner";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import type { MaterialVersion } from "@/lib/domain";
import { isImeComposing } from "@/lib/ime";
import { findPdfPassage } from "@/lib/pdf-passage";
import {
  formatPdfTextLines,
  shouldShowScannedPdfNotice,
} from "@/lib/pdf-text-lines";
import { useWorkspace } from "@/lib/workspace";
import { friendlyError } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Disclosure } from "@/components/ui/disclosure";
import { Hint } from "@/components/ui/hint";
import { FileGlyph } from "@/components/FileGlyph";
import { Icon } from "./icons";
import { ErrorNotice } from "./common";
import { part } from "@/parts/store";

/** 바깥에서 페이지를 옮기거나 텍스트를 꺼낼 때 쓰는 손잡이. */
export interface PdfViewerHandle {
  /** 1부터 세는 페이지로 이동해요. 범위를 넘으면 처음·끝 페이지로 맞춰요. */
  goToPage(page: number): void;
  /** 불러온 파일을 내려받아요. 아직 불러오지 못했으면 아무것도 하지 않아요. */
  download(): void;
  /** 지정한 쪽(생략하면 현재 쪽)의 텍스트를 꺼내요. 스캔 PDF면 빈 문자열을 돌려줘요. */
  getPageText(page?: number): Promise<string>;
  /** 전체 쪽의 텍스트를 쪽 표식과 함께 꺼내요. 스캔 PDF면 빈 문자열을 돌려줘요. */
  getAllText(maxChars?: number): Promise<string>;
}

export interface PdfPin {
  id: string;
  /** PDF 전체에서 매긴 핀 번호(쪽이 달라도 겹치지 않게 부모가 정해요). */
  number: number;
  page: number;
  x: number;
  y: number;
  label: string;
}

type PdfModule = typeof import("pdfjs-dist");

export interface PdfPassage {
  page: number;
  text: string;
}

export interface PdfReadingPosition {
  page: number;
  zoom: number;
}

interface PageTextResult {
  status: "ready" | "empty_scan" | "failed";
  text: string;
}

interface PdfPageCanvasProps {
  doc: PDFDocumentProxy;
  pdfMod: PdfModule;
  pageNumber: number;
  width: number;
  zoom: number;
  fileName: string;
  pins: PdfPin[];
  pinMode: boolean;
  lazy: boolean;
  onDropPin?: (pin: { page: number; x: number; y: number }) => void;
  onSelectPin?: (id: string) => void;
  onTextExtracted?: (page: number, result: PageTextResult) => void;
  onVisible?: (page: number, ratio: number) => void;
  passage?: PdfPassage;
  onPassageMatch?: (passage: PdfPassage, found: boolean) => void;
  registerPageEl?: (page: number, el: HTMLDivElement | null) => void;
}

function PdfPageCanvas({
  doc,
  pdfMod,
  pageNumber,
  width,
  zoom,
  fileName,
  pins,
  pinMode,
  lazy,
  onDropPin,
  onSelectPin,
  onTextExtracted,
  onVisible,
  registerPageEl,
  passage,
  onPassageMatch,
}: PdfPageCanvasProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textLayerRef = useRef<HTMLDivElement>(null);
  const [shouldRender, setShouldRender] = useState(!lazy || pageNumber <= 2);
  const [rendering, setRendering] = useState(true);
  const [pageRatio, setPageRatio] = useState(1.42);
  const [textLayer, setTextLayer] = useState<InstanceType<PdfModule["TextLayer"]> | null>();
  const revealed = useRef<PdfPassage>(null);

  const visibleRef = useRef(onVisible);
  visibleRef.current = onVisible;
  const textRef = useRef(onTextExtracted);
  textRef.current = onTextExtracted;

  useEffect(() => {
    registerPageEl?.(pageNumber, wrapRef.current);
    return () => registerPageEl?.(pageNumber, null);
  }, [pageNumber, registerPageEl]);

  useEffect(() => {
    if (!lazy) {
      setShouldRender(true);
      return;
    }
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setShouldRender(true);
      return;
    }
    const renderObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setShouldRender(true);
      },
      { rootMargin: "700px 0px" },
    );
    renderObserver.observe(el);

    const activeObserver = new IntersectionObserver(
      ([entry]) => {
        visibleRef.current?.(
          pageNumber,
          entry.isIntersecting ? entry.intersectionRatio : 0,
        );
      },
      { threshold: [0, 0.2, 0.4, 0.6, 0.8] },
    );
    activeObserver.observe(el);

    return () => {
      renderObserver.disconnect();
      activeObserver.disconnect();
    };
  }, [lazy, pageNumber]);

  useEffect(() => {
    if (!shouldRender || !canvasRef.current) return;
    let active = true;
    let renderTask: RenderTask | undefined;
    let textLayerTask: { cancel(): void } | undefined;
    setRendering(true);
    if (onPassageMatch) setTextLayer(undefined);

    (async () => {
      const pdfPage = await doc.getPage(pageNumber);
      if (!active || !canvasRef.current) return;
      const initial = pdfPage.getViewport({ scale: 1 });
      const scale = Math.max(0.25, (width / initial.width) * zoom);
      const viewport = pdfPage.getViewport({ scale });
      setPageRatio(viewport.height / viewport.width);

      const target = canvasRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      target.width = Math.round(viewport.width * dpr);
      target.height = Math.round(viewport.height * dpr);
      target.style.width = `${viewport.width}px`;
      target.style.height = `${viewport.height}px`;
      const ctx = target.getContext("2d");
      if (!ctx) return;

      renderTask = pdfPage.render({
        canvas: target,
        canvasContext: ctx,
        viewport,
        transform: [dpr, 0, 0, dpr, 0, 0],
      });
      await renderTask.promise;
      if (!active) return;
      setRendering(false);

      try {
        const content = await pdfPage.getTextContent();
        if (!active) return;
        const plain = formatPdfTextLines(content.items);
        textRef.current?.(pageNumber, {
          status: plain ? "ready" : "empty_scan",
          text: plain,
        });

        const layerEl = textLayerRef.current;
        if (layerEl && typeof pdfMod.TextLayer === "function") {
          layerEl.replaceChildren();
          layerEl.style.width = `${viewport.width}px`;
          layerEl.style.height = `${viewport.height}px`;
          layerEl.style.setProperty("--scale-factor", String(viewport.scale));
          layerEl.style.setProperty(
            "--user-unit",
            String(viewport.userUnit || 1),
          );
          const layer = new pdfMod.TextLayer({
            textContentSource: content,
            container: layerEl,
            viewport,
          });
          textLayerTask = layer;
          const rendered = await layer.render().then(() => true, () => false);
          if (active && onPassageMatch) setTextLayer(rendered ? layer : null);
        } else if (onPassageMatch) {
          setTextLayer(null);
        }
      } catch {
        if (active) {
          if (onPassageMatch) setTextLayer(null);
          textRef.current?.(pageNumber, { status: "failed", text: "" });
        }
      }
    })().catch((e) => {
      if (active && e?.name !== "RenderingCancelledException") {
        setRendering(false);
        if (onPassageMatch) setTextLayer(null);
      }
    });

    return () => {
      active = false;
      renderTask?.cancel();
      textLayerTask?.cancel();
    };
  }, [doc, pdfMod, pageNumber, width, zoom, shouldRender, onPassageMatch]);

  useEffect(() => {
    const layer = textLayerRef.current;
    if (!layer || !passage || textLayer === undefined) return;
    const match = textLayer && findPdfPassage(textLayer.textContentItemsStr, passage.text);
    if (!textLayer || !match) {
      onPassageMatch?.(passage, false);
      return;
    }

    const { start, end } = match;
    const bounds = layer.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const rects: DOMRect[] = [];
    for (let item = start.item; item <= end.item; item++) {
      const node = textLayer.textDivs[item]?.firstChild;
      if (!(node instanceof Text)) continue;
      const range = document.createRange();
      range.setStart(node, item === start.item ? start.offset : 0);
      range.setEnd(node, item === end.item ? end.offset : node.length);
      rects.push(...Array.from(range.getClientRects()).filter((rect) => rect.width && rect.height));
    }
    const marks = rects.map((rect) => {
      const mark = document.createElement("div");
      mark.className = "pdf-passage-highlight";
      mark.setAttribute("aria-hidden", "true");
      mark.style.left = `${(rect.left - bounds.left) / bounds.width * 100}%`;
      mark.style.top = `${(rect.top - bounds.top) / bounds.height * 100}%`;
      mark.style.width = `${rect.width / bounds.width * 100}%`;
      mark.style.height = `${rect.height / bounds.height * 100}%`;
      return mark;
    });
    layer.append(...marks);
    onPassageMatch?.(passage, marks.length > 0);
    const host = layer.closest(".pdf-canvas-host");
    if (rects[0] && host && revealed.current !== passage) {
      revealed.current = passage;
      const top = rects[0].top - host.getBoundingClientRect().top;
      if (top < 0 || top + rects[0].height > host.clientHeight) {
        host.scrollTop += top - host.clientHeight / 3;
      }
    }
    return () => marks.forEach((mark) => mark.remove());
  }, [passage, textLayer, onPassageMatch]);

  const pagePins = pins.filter((pin) => pin.page === pageNumber);

  return (
    <div
      ref={wrapRef}
      className={`pdf-canvas-stage${pinMode ? " is-pinning" : ""}`}
      data-page={pageNumber}
      style={{
        minHeight: `${Math.round(width * zoom * pageRatio)}px`,
        width: shouldRender ? undefined : `${Math.round(width * zoom)}px`,
      }}
      onClick={(e) => {
        if (!pinMode || !onDropPin || !canvasRef.current) return;
        const rect = canvasRef.current.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const x = Math.round(
          Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)),
        );
        const y = Math.round(
          Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100)),
        );
        onDropPin({ page: pageNumber, x, y });
      }}
    >
      <canvas
        ref={canvasRef}
        aria-label={t("{fileName}, {page}쪽", {
          fileName,
          page: pageNumber,
        })}
        className={rendering ? "pdf-loading" : ""}
      />
      <div
        ref={textLayerRef}
        className={`pdf-text-layer${pinMode ? " is-disabled" : ""}`}
      />
      {pagePins.map((pin) => (
        <button
          key={pin.id}
          type="button"
          className="pdf-pin-marker"
          style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
          title={pin.label}
          aria-label={t("위치 핀 {number}: {label}", {
            number: pin.number,
            label: pin.label,
          })}
          onClick={(e) => {
            e.stopPropagation();
            onSelectPin?.(pin.id);
          }}
        >
          {pin.number}
        </button>
      ))}
      {rendering && (
        <div className="pdf-loading-label" role="status">
          <Spinner size={15} />
          {t("PDF 불러오는 중")}
        </div>
      )}
    </div>
  );
}

export function PdfViewer({
  version,
  source,
  ref,
  pins = [],
  pinMode = false,
  hideDownload = false,
  onDropPin,
  onSelectPin,
  onPageChange,
  onLoadState,
  onTranslateSelection,
  onAskSelection,
  onSuggestSelection,
  toolbarEnd,
  initialReadingPosition,
  onZoomChange,
  passage,
}: {
  version: MaterialVersion;
  /** 아직 올리지 않은 파일(방금 만든 검토용 PDF). 있으면 저장소에서 받지 않고 이것을 엽니다. */
  source?: Blob;
  ref?: Ref<PdfViewerHandle>;
  pins?: PdfPin[];
  pinMode?: boolean;
  /** 상위 머리(MaterialHeader)에 이미 내려받기가 있을 때 중복 버튼을 숨깁니다. */
  hideDownload?: boolean;
  onDropPin?: (pin: { page: number; x: number; y: number }) => void;
  onSelectPin?: (id: string) => void;
  /** 보는 페이지가 바뀔 때(자료 보기 주소의 `?page=`) */
  onPageChange?: (page: number) => void;
  /** 파일을 열었는지(true) 열지 못했는지(false). 위치를 찍는 단추처럼 PDF가 있어야 하는 것을 함께 숨길 때 써요. */
  onLoadState?: (ok: boolean) => void;
  /** PDF 본문에서 드래그한 문단을 번역 사이드바로 보낼 때 */
  onTranslateSelection?: (pick: { page: number; text: string }) => void;
  /** PDF 본문에서 드래그한 문단을 연구 도우미 근거로 보낼 때 */
  onAskSelection?: (pick: { page: number; text: string }) => void;
  /** 검토하는 교수가 고른 문장을 고쳐 쓰기 제안으로 남길 때(쪽 안 위치는 %) */
  onSuggestSelection?: (pick: {
    page: number;
    text: string;
    x: number;
    y: number;
  }) => void;
  /** 도구 막대 오른쪽 끝에 붙일 버튼(예: 번역·요약 토글) */
  toolbarEnd?: ReactNode;
  initialReadingPosition?: PdfReadingPosition;
  onZoomChange?: (zoom: number) => void;
  passage?: PdfPassage;
}) {
  const { openFile } = useWorkspace();
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [pdfMod, setPdfMod] = useState<PdfModule | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [page, setPage] = useState(1);
  const [pageInput, setPageInput] = useState("1");
  const embedded = !!initialReadingPosition;
  const [viewMode, setViewMode] = useState<"scroll" | "single">(embedded ? "single" : "scroll");
  const [zoom, setZoom] = useState(initialReadingPosition?.zoom ?? 1);
  const [passageMatch, setPassageMatch] = useState<{ passage: PdfPassage; found: boolean }>();
  const handlePassageMatch = useCallback((target: PdfPassage, found: boolean) => {
    setPassageMatch({ passage: target, found });
  }, []);
  useEffect(() => onZoomChange?.(zoom), [onZoomChange, zoom]);
  const [error, setError] = useState("");
  const loadListener = useRef(onLoadState);
  loadListener.current = onLoadState;
  useEffect(() => loadListener.current?.(!error), [error]);
  const [loading, setLoading] = useState(true);
  const [width, setWidth] = useState(640);
  const [retry, setRetry] = useState(0);
  const [pageTexts, setPageTexts] = useState<Record<number, PageTextResult>>(
    {},
  );
  const [selectionPick, setSelectionPick] = useState<{
    page: number;
    text: string;
    top: number;
    left: number;
    x: number;
    y: number;
  } | null>(null);

  const host = useRef<HTMLDivElement>(null);
  const pageEls = useRef(new Map<number, HTMLDivElement>());
  const visibleRatios = useRef(new Map<number, number>());
  const prevButton = useRef<HTMLButtonElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const refocus = useRef<"prev" | "next" | null>(null);
  const pendingPage = useRef<number | null>(initialReadingPosition?.page ?? null);
  const pageRef = useRef(page);
  pageRef.current = page;

  const jumpToPage = useCallback(
    (target: number, behavior: ScrollBehavior = "smooth") => {
      if (!Number.isFinite(target)) return;
      if (!doc) {
        pendingPage.current = target;
        return;
      }
      const clamped = Math.min(doc.numPages, Math.max(1, Math.round(target)));
      setPage(clamped);
      setPageInput(String(clamped));
      if (viewMode === "scroll") {
        const el = pageEls.current.get(clamped);
        if (el) {
          if (embedded && host.current) {
            const container = host.current;
            container.scrollTop += el.getBoundingClientRect().top - container.getBoundingClientRect().top;
          } else {
            el.scrollIntoView({ behavior, block: "start" });
          }
          return;
        }
      }
      if (embedded) {
        if (host.current) host.current.scrollTop = 0;
      } else {
        host.current?.scrollIntoView({ block: "nearest" });
      }
    },
    [doc, viewMode, embedded],
  );

  const extractPageText = useCallback(
    async (targetPage?: number): Promise<string> => {
      if (!doc) return "";
      const p = Math.min(
        doc.numPages,
        Math.max(1, targetPage ?? pageRef.current),
      );
      const pdfPage = await doc.getPage(p);
      const content = await pdfPage.getTextContent();
      return formatPdfTextLines(content.items);
    },
    [doc],
  );

  const extractAllText = useCallback(
    async (maxChars = 110000): Promise<string> => {
      if (!doc) return "";
      const chunks: string[] = [];
      let total = 0;
      for (let i = 1; i <= doc.numPages; i++) {
        const pdfPage = await doc.getPage(i);
        const content = await pdfPage.getTextContent();
        const plain = formatPdfTextLines(content.items);
        if (!plain) continue;
        const block = `[${i}쪽]\n${plain}`; // i18n-ignore: page marker for AI
        if (total + block.length > maxChars) {
          chunks.push(block.slice(0, Math.max(0, maxChars - total)));
          break;
        }
        chunks.push(block);
        total += block.length + 2;
      }
      return chunks.join("\n\n").trim();
    },
    [doc],
  );

  useImperativeHandle(
    ref,
    () => ({
      goToPage: jumpToPage,
      download() {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = version.fileName;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      },
      getPageText: extractPageText,
      getAllText: extractAllText,
    }),
    [jumpToPage, blob, version.fileName, extractPageText, extractAllText],
  );

  const pageListener = useRef(onPageChange);
  pageListener.current = onPageChange;
  useEffect(() => {
    setPageInput(String(page));
    if (doc && pendingPage.current === null) pageListener.current?.(page);
  }, [doc, page]);

  useEffect(() => {
    if (!doc || pendingPage.current === null) return;
    const target = pendingPage.current;
    pendingPage.current = null;
    jumpToPage(target, "instant");
    if (Math.min(doc.numPages, Math.max(1, Math.round(target))) === pageRef.current)
      pageListener.current?.(pageRef.current);
  }, [doc, jumpToPage]);

  useEffect(() => {
    const target = refocus.current;
    refocus.current = null;
    if (target) (target === "prev" ? prevButton : nextButton).current?.focus();
  });

  useEffect(() => {
    let active = true;
    let loaded: PDFDocumentProxy | null = null;
    setLoading(true);
    setError("");
    if (embedded) pendingPage.current ??= pageRef.current;
    setPage(1);
    setPageInput("1");
    setDoc(null);
    setBlob(null);
    setPageTexts({});
    setSelectionPick(null);
    visibleRatios.current.clear();

    (async () => {
      const pdf = await loadPdfJs();
      const file = source ?? (await openFile(version));
      if (!active) return;
      setBlob(file);
      loaded = await pdf.getDocument({
        data: new Uint8Array(await file.arrayBuffer()),
        cMapUrl: "/pdfjs/cmaps/",
        cMapPacked: true,
        standardFontDataUrl: "/pdfjs/standard_fonts/",
        wasmUrl: "/pdfjs/wasm/",
      }).promise;
      if (active) {
        setPdfMod(pdf);
        setDoc(loaded);
        setLoading(false);
      } else {
        loaded.loadingTask.destroy();
      }
    })().catch((e) => {
      if (active) {
        setError(friendlyError(e));
        setLoading(false);
      }
    });

    return () => {
      active = false;
      loaded?.loadingTask.destroy();
    };
  }, [version.id, version.storagePath, retry]);

  useEffect(() => {
    if (!host.current) return;
    const observer = new ResizeObserver((entries) => {
      // 옆 창처럼 좁은 칸에서는 둘레 여백만으로 충분해 쪽을 칸 폭에 꽉 채웁니다.
      const room = entries[0].contentRect.width;
      const horizontalInset = embedded || room < 480 ? 0 : 40;
      const next = Math.min(
        980,
        Math.max(240, Math.floor(room - horizontalInset)),
      );
      setWidth(next);
    });
    observer.observe(host.current);
    return () => observer.disconnect();
  }, [embedded]);

  // PDF 텍스트 레이어 드래그 선택 감지(번역·해설 / 도우미 질문 플로팅 바)
  useEffect(() => {
    if (!onTranslateSelection && !onAskSelection && !onSuggestSelection) return;
    // 고쳐 쓰기 제안은 낱말 하나도 고칠 수 있게 두 글자부터 받아요.
    const minLength = onSuggestSelection ? 2 : 6;
    const updateSelection = () => {
      const sel = window.getSelection();
      const hostEl = host.current;
      if (!sel || sel.isCollapsed || !hostEl) {
        setSelectionPick(null);
        return;
      }
      const anchor = sel.anchorNode;
      if (!anchor || !hostEl.contains(anchor)) {
        setSelectionPick(null);
        return;
      }
      const text = sel.toString().replace(/\s+/g, " ").trim();
      if (text.length < minLength) {
        setSelectionPick(null);
        return;
      }
      const range = sel.rangeCount > 0 ? sel.getRangeAt(0) : null;
      if (!range) return;
      const rect = range.getBoundingClientRect();
      const hostRect = hostEl.getBoundingClientRect();
      const stageEl = (
        anchor instanceof Element ? anchor : anchor.parentElement
      )?.closest<HTMLElement>(".pdf-canvas-stage");
      const pickedPage = Number(stageEl?.dataset.page) || pageRef.current;
      const top = Math.max(
        8,
        rect.bottom - hostRect.top + hostEl.scrollTop + 8,
      );
      const left = Math.min(
        Math.max(16, rect.left - hostRect.left + hostEl.scrollLeft),
        Math.max(16, hostEl.scrollWidth - 240),
      );
      const stageRect = stageEl?.getBoundingClientRect();
      const pct = (value: number, size: number) =>
        Math.round(Math.min(100, Math.max(0, (value / Math.max(1, size)) * 100)));
      setSelectionPick({
        page: pickedPage,
        text,
        top,
        left,
        x: stageRect ? pct(rect.left - stageRect.left, stageRect.width) : 0,
        y: stageRect ? pct(rect.top - stageRect.top, stageRect.height) : 0,
      });
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectionPick(null);
    };
    document.addEventListener("selectionchange", updateSelection);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("selectionchange", updateSelection);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [onTranslateSelection, onAskSelection, onSuggestSelection]);

  const registerPageEl = useCallback(
    (p: number, el: HTMLDivElement | null) => {
      if (el) pageEls.current.set(p, el);
      else pageEls.current.delete(p);
    },
    [],
  );

  const handleVisible = useCallback((p: number, ratio: number) => {
    visibleRatios.current.set(p, ratio);
    let bestPage = pageRef.current;
    let bestRatio = 0;
    visibleRatios.current.forEach((r, num) => {
      if (r > bestRatio) {
        bestRatio = r;
        bestPage = num;
      }
    });
    // 여러 쪽이 한꺼번에 보이면 마지막 관측값이 앞선 쪽수 갱신도 바로잡아야 해요.
    if (bestRatio > 0) setPage(bestPage);
  }, []);

  const handleTextExtracted = useCallback(
    (p: number, value: PageTextResult) => {
      setPageTexts((prev) =>
        prev[p]?.status === value.status && prev[p]?.text === value.text
          ? prev
          : { ...prev, [p]: value },
      );
    },
    [],
  );

  const download = () => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = version.fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const commitPageInput = () => {
    const parsed = Number(pageInput);
    if (doc && Number.isFinite(parsed) && parsed >= 1) {
      jumpToPage(parsed);
    } else {
      setPageInput(String(page));
    }
  };

  const pagesToRender = doc
    ? viewMode === "scroll"
      ? Array.from({ length: doc.numPages }, (_, i) => i + 1)
      : [page]
    : [];

  // 부분 시안 pdf-toolbar: 2는 쪽 이동을 막대 가운데로 빼고, 3은 글자 단추를 아이콘으로 바꿉니다.
  const toolbarLook = part("pdf-toolbar");
  const modeLabel = viewMode === "scroll" ? t("연속 보기") : t("한 쪽씩");
  function toggleViewMode() {
    if (embedded) pendingPage.current = page;
    setViewMode((m) => (m === "scroll" ? "single" : "scroll"));
  }
  const pageGroup = (
    <span className="pdf-control-group">
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t("이전 쪽")}
        ref={prevButton}
        disabled={!doc || page <= 1}
        onClick={() => {
          if (page - 1 <= 1) refocus.current = "next";
          jumpToPage(page - 1);
        }}
      >
        <Icon name="chevron-left" size={16} />
      </Button>
      <form
        className="pdf-page-jump"
        onSubmit={(e) => {
          e.preventDefault();
          commitPageInput();
        }}
      >
        <input
          type="text"
          inputMode="numeric"
          className="pdf-page-input"
          aria-label={t("이동할 쪽")}
          value={pageInput}
          disabled={!doc}
          onChange={(e) =>
            setPageInput(e.target.value.replace(/[^0-9]/g, ""))
          }
          onKeyDown={(e) => {
            if (e.key === "Enter" && isImeComposing(e))
              e.preventDefault();
          }}
          onBlur={commitPageInput}
        />
        <span className="pdf-page-number" role="status" aria-atomic="true">
          / {doc?.numPages ?? "—"}
        </span>
      </form>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t("다음 쪽")}
        ref={nextButton}
        disabled={!doc || page >= doc.numPages}
        onClick={() => {
          if (doc && page + 1 >= doc.numPages) refocus.current = "prev";
          jumpToPage(page + 1);
        }}
      >
        <Icon name="chevron-right" size={16} />
      </Button>
    </span>
  );

  return (
    <div className="pdf-viewer">
      {/* 열지 못한 파일에는 넘길 쪽도 키울 화면도 없어요. */}
      {!(error && !blob) && (
      <div className="pdf-toolbar">
        <span className="pdf-file-name" title={version.fileName}>
          <FileGlyph fileName={version.fileName} size="sm" />
          {version.fileName}
        </span>
        {toolbarLook === 2 && pageGroup}
        <div className="pdf-controls">
          {toolbarLook !== 2 && (
            <>
              {pageGroup}
            </>
          )}

          {/* 좁은 옆 창에서는 쪽 넘기기만 남기고 이 묶음을 감춥니다(materials-panel.css). */}
          <span className="pdf-more-tools">
          <span className="pdf-toolbar-divider" aria-hidden="true" />
          {toolbarLook === 3 ? (
            <Hint label={modeLabel}>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={modeLabel}
                disabled={!doc}
                onClick={toggleViewMode}
              >
                <Icon name={viewMode === "scroll" ? "layers" : "file"} size={16} />
              </Button>
            </Hint>
          ) : (
            <Button
              variant="ghost"
              size="xs"
              disabled={!doc}
              onClick={toggleViewMode}
            >
              {modeLabel}
            </Button>
          )}

          <span className="pdf-toolbar-divider" aria-hidden="true" />

          <span className="pdf-control-group">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t("축소")}
              disabled={zoom <= 0.6}
              onClick={() =>
                setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))
              }
            >
              <Icon name="minus" size={16} />
            </Button>
            <Hint label={t("폭에 맞추기")}>
              <button
                type="button"
                className="pdf-zoom-reset"
                aria-label={t("배율 {percent}%, 누르면 폭에 맞춰요", {
                  percent: Math.round(zoom * 100),
                })}
                onClick={() => setZoom(1)}
              >
                {Math.round(zoom * 100)}%
              </button>
            </Hint>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t("확대")}
              disabled={zoom >= 2}
              onClick={() =>
                setZoom((z) => Math.min(2, Number((z + 0.15).toFixed(2))))
              }
            >
              <Icon name="plus" size={16} />
            </Button>
          </span>

          {toolbarEnd}

          {!hideDownload && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t("PDF 내려받기")}
              disabled={!blob}
              onClick={download}
            >
              <Icon name="download" size={17} />
            </Button>
          )}
          </span>
        </div>
      </div>
      )}

      {passage && passageMatch?.passage === passage && !passageMatch.found && page === passage.page && (
        <p className="pdf-passage-notice" role="status">
          {t("이 쪽에서 문장 위치를 찾지 못했어요.")}
        </p>
      )}
      {shouldShowScannedPdfNotice(
        !!onSuggestSelection,
        pageTexts[page]?.status,
      ) && (
        <Callout className="pdf-scan-notice">
          {t("이 PDF는 글자를 고를 수 없어요. 의견으로 남겨 주세요.")}
        </Callout>
      )}
      <div className="pdf-canvas-host" ref={host}>
        {error ? (
          <ErrorNotice message={error} retry={() => setRetry((n) => n + 1)} />
        ) : loading || !doc || !pdfMod ? (
          <div className="pdf-loading-state" role="status">
            <Spinner size={15} />
            {t("PDF 불러오는 중")}
          </div>
        ) : (
          <div className="pdf-scroll-stack">
            {pagesToRender.map((pageNum) => (
              <PdfPageCanvas
                key={pageNum}
                doc={doc}
                pdfMod={pdfMod}
                pageNumber={pageNum}
                width={width}
                zoom={zoom}
                fileName={version.fileName}
                pins={pins}
                pinMode={pinMode}
                lazy={viewMode === "scroll"}
                onDropPin={onDropPin}
                onSelectPin={onSelectPin}
                onTextExtracted={handleTextExtracted}
                onVisible={viewMode === "scroll" ? handleVisible : undefined}
                registerPageEl={registerPageEl}
                passage={pageNum === passage?.page ? passage : undefined}
                onPassageMatch={embedded ? handlePassageMatch : undefined}
              />
            ))}
          </div>
        )}

        {selectionPick && (
          <div
            className="pdf-selection-bar"
            role="toolbar"
            aria-label={t("선택한 문단 도구")}
            style={{ top: `${selectionPick.top}px`, left: `${selectionPick.left}px` }}
            onMouseDown={(e) => e.preventDefault()}
          >
            {onTranslateSelection && (
              <Button
                size="xs"
                variant="ghost"
                onClick={() => {
                  onTranslateSelection({
                    page: selectionPick.page,
                    text: selectionPick.text,
                  });
                  window.getSelection()?.removeAllRanges();
                  setSelectionPick(null);
                }}
              >
                <Icon name="book" variant="fill" size={14} />
                {t("번역과 해설")}
              </Button>
            )}
            {onSuggestSelection && (
              <Button
                size="xs"
                variant="ghost"
                onClick={() => {
                  onSuggestSelection({
                    page: selectionPick.page,
                    text: selectionPick.text,
                    x: selectionPick.x,
                    y: selectionPick.y,
                  });
                  window.getSelection()?.removeAllRanges();
                  setSelectionPick(null);
                }}
              >
                <Icon name="edit" size={14} />
                {t("고쳐 쓰기 제안")}
              </Button>
            )}
            {onAskSelection && (
              <Button
                size="xs"
                variant="ghost"
                onClick={() => {
                  onAskSelection({
                    page: selectionPick.page,
                    text: selectionPick.text,
                  });
                  window.getSelection()?.removeAllRanges();
                  setSelectionPick(null);
                }}
              >
                <Icon name="sparkles" variant="fill" size={14} />
                {t("도우미 질문")}
              </Button>
            )}
            <Button
              size="xs"
              variant="ghost"
              onClick={() => {
                void navigator.clipboard
                  .writeText(selectionPick.text)
                  .then(() => toast.success(t("선택한 문장을 복사했어요.")))
                  .catch(() =>
                    toast.error(
                      t("복사하지 못했어요. 본문을 직접 선택해 복사해 주세요."),
                    ),
                  );
                window.getSelection()?.removeAllRanges();
                setSelectionPick(null);
              }}
            >
              <Icon name="copy" size={14} />
              {t("복사")}
            </Button>
          </div>
        )}
      </div>

      {doc && (
        <Disclosure className="pdf-text" summary={t("지금 쪽의 글 보기")}>
          <div className="pdf-text-head">
            <small>
              {t(
                "{page}쪽에서 읽은 글이에요. 표와 단 배치가 원문과 다를 수 있어요.",
                { page },
              )}
            </small>
            <Button
              size="xs"
              variant="outline"
              onClick={() => jumpToPage(page)}
            >
              {t("원문 쪽으로")}
            </Button>
          </div>
          {!pageTexts[page] ? (
            <p>{t("글을 읽고 있어요.")}</p>
          ) : pageTexts[page].status === "failed" ? (
            <p role="alert">
              {t(
                "이 쪽에서 글을 읽지 못했어요. PDF 원문을 확인해 주세요.",
              )}
            </p>
          ) : pageTexts[page].status === "empty_scan" ? (
            <p>
              {t(
                "선택할 수 있는 글이 없어요. PDF 원문을 확인해 주세요.",
              )}
            </p>
          ) : (
            <p style={{ whiteSpace: "pre-wrap" }}>{pageTexts[page].text}</p>
          )}
        </Disclosure>
      )}
    </div>
  );
}
