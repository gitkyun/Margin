import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router-dom";
import { Icon } from "@/components/icons";
import { PanelResizer } from "@/components/margin-panel/PanelResizer";
import {
  PdfViewer,
  type PdfPassage,
  type PdfReadingPosition,
  type PdfViewerHandle,
} from "@/components/PdfViewer";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { t } from "@/lib/i18n";
import { usePanelSide } from "@/lib/panel-side";
import type { MaterialVersion, SupportEvidence } from "@/lib/domain";
import "./evidence-pdf.css";

export interface EvidenceSource {
  materialId: string;
  versionId: string;
  evidence: SupportEvidence;
}

interface EvidenceRequest {
  source: EvidenceSource;
  passage?: PdfPassage;
  initial: PdfReadingPosition;
}

const SPLIT_MIN_WIDTH = 640;
const PANE_MIN_WIDTH = 320;
const RATIO_KEY = "margin-split-ratio";

function readRatio() {
  try {
    const value = Number(localStorage.getItem(RATIO_KEY));
    if (value > 0 && value < 1) return value;
  } catch {
    // 저장소를 사용할 수 없으면 기본 비율을 사용합니다.
  }
  return 0.5;
}

function canSplit(host: HTMLElement) {
  const shell = host.closest(".ia-shell");
  return (
    window.innerWidth >= 1200 &&
    host.clientWidth >= SPLIT_MIN_WIDTH &&
    !shell?.matches('[data-panel-overlay], [data-panel-mode="focus"]')
  );
}

export function useEvidencePdf(
  manuscriptOpen: boolean,
  versions: MaterialVersion[],
  researchId: string,
) {
  const [main, setMain] = useState<HTMLElement | null>(null);
  // 셸의 본문과 같은 층에 PDF를 붙여 기존 편집기·스크롤 컨테이너를 유지합니다.
  useLayoutEffect(() => {
    setMain(manuscriptOpen ? document.getElementById("main-content") : null);
  }, [manuscriptOpen]);
  const host = main?.parentElement;
  const side = usePanelSide();
  const location = useLocation();
  const navigate = useNavigate();
  const historyState = location.state as { citationPdf?: string } | null;
  const sheetEntry = useRef<string>(null);
  const [request, setRequest] = useState<EvidenceRequest>();
  const [availableWidth, setAvailableWidth] = useState(0);
  const [phone, setPhone] = useState(() => window.innerWidth < 768);
  const [ratio, setRatio] = useState(readRatio);
  const opener = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const viewer = useRef<PdfViewerHandle>(null);
  const saved = useRef(
    new Map<string, PdfReadingPosition & { source: EvidenceSource }>(),
  );
  const previousScroll = useRef<number | null>(null);
  const split = !!host && availableWidth >= SPLIT_MIN_WIDTH;
  const visible = !!request && manuscriptOpen;

  const readLayout = useCallback(() => {
    setPhone(window.innerWidth < 768);
    setAvailableWidth(host && canSplit(host) ? host.clientWidth : 0);
  }, [host]);

  useLayoutEffect(() => {
    readLayout();
    if (!host) return;
    const resize = new ResizeObserver(readLayout);
    const mutations = new MutationObserver(readLayout);
    resize.observe(host);
    const shell = host.closest(".ia-shell");
    if (shell)
      mutations.observe(shell, {
        attributeFilter: ["data-panel-overlay", "data-panel-mode"],
      });
    window.addEventListener("resize", readLayout);
    return () => {
      resize.disconnect();
      mutations.disconnect();
      window.removeEventListener("resize", readLayout);
    };
  }, [host, readLayout]);

  const close = useCallback(() => {
    previousScroll.current = main?.scrollTop ?? null;
    setRequest(undefined);
    opener.current?.focus({ preventScroll: true });
    if (
      sheetEntry.current &&
      historyState?.citationPdf === sheetEntry.current
    ) {
      sheetEntry.current = null;
      navigate(-1);
    }
  }, [historyState?.citationPdf, main, navigate]);

  useLayoutEffect(() => {
    if (
      sheetEntry.current &&
      historyState?.citationPdf !== sheetEntry.current
    ) {
      sheetEntry.current = null;
      close();
    }
  }, [close, historyState?.citationPdf]);

  useLayoutEffect(() => {
    if (!manuscriptOpen) setRequest(undefined);
  }, [manuscriptOpen]);

  useLayoutEffect(() => {
    if (main && previousScroll.current !== null) {
      main.scrollTop = previousScroll.current;
      previousScroll.current = null;
    }
  }, [main, visible, split]);

  useLayoutEffect(() => {
    if (!visible || !split) return;
    closeButton.current?.focus({ preventScroll: true });
    const escape = (event: KeyboardEvent) => {
      if (
        event.key !== "Escape" ||
        event.defaultPrevented ||
        event.isComposing ||
        event.repeat
      )
        return;
      const upperLayers = document.querySelectorAll(
        '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [aria-haspopup][aria-expanded="true"]',
      );
      if (
        Array.from(upperLayers).some(
          (element) =>
            !element.matches(".citation-pdf-split") &&
            element.getClientRects().length &&
            getComputedStyle(element).visibility !== "hidden",
        )
      )
        return;
      event.preventDefault();
      close();
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [visible, split, close]);

  function open(source: EvidenceSource, button: HTMLButtonElement) {
    opener.current = button;
    if (!request) previousScroll.current = main?.scrollTop ?? null;
    const remembered = saved.current.get(source.versionId);
    const samePassage =
      remembered?.source.materialId === source.materialId &&
      remembered.source.evidence.page === source.evidence.page &&
      remembered.source.evidence.text === source.evidence.text;
    const page = source.evidence.page ?? remembered?.page ?? 1;
    const targetPage = request || !samePassage ? page : remembered?.page;
    const initial = { page: targetPage ?? page, zoom: remembered?.zoom ?? 1 };
    saved.current.set(source.versionId, { ...initial, source });
    if (
      request?.source.versionId === source.versionId &&
      targetPage !== undefined
    )
      viewer.current?.goToPage(targetPage);
    setRequest({
      source,
      initial,
      passage:
        source.evidence.page === null
          ? undefined
          : { page, text: source.evidence.text },
    });
    if (phone && !request) {
      sheetEntry.current = location.key;
      navigate(
        {
          pathname: location.pathname,
          search: location.search,
          hash: location.hash,
        },
        {
          state: { ...historyState, citationPdf: location.key },
        },
      );
    }
  }

  const versionId = request?.source.versionId;
  const rememberPage = useCallback(
    (page: number) => {
      const position = versionId && saved.current.get(versionId);
      if (position) position.page = page;
    },
    [versionId],
  );
  const rememberZoom = useCallback(
    (zoom: number) => {
      const position = versionId && saved.current.get(versionId);
      if (position) position.zoom = zoom;
    },
    [versionId],
  );

  let content: ReactNode = null;
  if (request && visible) {
    const { source, passage, initial } = request;
    const version = versions.find(
      (item) =>
        item.id === source.versionId &&
        item.materialId === source.materialId &&
        item.researchId === researchId &&
        !item.archivedAt,
    );
    const position = saved.current.get(source.versionId) ?? initial;
    const pdf = version ? (
      <PdfViewer
        key={version.id}
        ref={viewer}
        version={version}
        initialReadingPosition={position}
        passage={passage}
        onPageChange={rememberPage}
        onZoomChange={rememberZoom}
      />
    ) : (
      <p role="status" className="pdf-passage-notice">
        {t("원문 PDF를 열 수 없어요. 잠시 뒤 다시 열어 주세요.")}
      </p>
    );

    if (split) {
      const width = Math.min(
        availableWidth - PANE_MIN_WIDTH,
        Math.max(PANE_MIN_WIDTH, Math.round(availableWidth * ratio)),
      );
      content = createPortal(
        <section
          className="citation-pdf-split citation-pdf-view"
          role="dialog"
          aria-label={t("원문 PDF")}
          style={{ width }}
        >
          <PanelResizer
            side={side}
            width={width}
            currentWidth={() => width}
            minWidth={PANE_MIN_WIDTH}
            maxWidth={availableWidth - PANE_MIN_WIDTH}
            onChange={(next) => {
              const value =
                next === null
                  ? 0.5
                  : Math.min(
                      availableWidth - PANE_MIN_WIDTH,
                      Math.max(PANE_MIN_WIDTH, next),
                    ) / availableWidth;
              setRatio(value);
              try {
                localStorage.setItem(RATIO_KEY, String(value));
              } catch {
                /* 이번 화면에서 유지합니다. */
              }
            }}
          />
          <header className="citation-pdf-head">
            <h2>{t("원문 PDF")}</h2>
            <Button
              ref={closeButton}
              variant="ghost"
              size="icon-sm"
              aria-label={t("닫기")}
              onClick={close}
            >
              <Icon name="close" size={18} />
            </Button>
          </header>
          {pdf}
        </section>,
        host,
      );
    } else {
      content = (
        <Dialog
          open
          onOpenChange={(value) => {
            if (!value) close();
          }}
        >
          <DialogContent className="rms-evidence-sheet" bare>
            <div className="citation-pdf-view">
              <header className="citation-pdf-head">
                <DialogTitle>{t("원문 PDF")}</DialogTitle>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("닫기")}
                  onClick={close}
                >
                  <Icon name="close" size={18} />
                </Button>
              </header>
              {pdf}
            </div>
          </DialogContent>
        </Dialog>
      );
    }
  }
  return { open, content, phone };
}
