import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { AIContext, Material, MaterialVersion } from "@/lib/domain";

export interface ActivePdfDocument {
  researchId: string;
  material: Material;
  version: MaterialVersion;
  currentPage: number;
  getPageText: (page?: number) => Promise<string>;
  getAllText: (maxChars?: number) => Promise<string>;
  goToPage: (page: number) => void;
}

export interface PdfSelectionTranslateRequest {
  text: string;
  page: number;
  at: number;
}

export interface ActivePdfContextValue {
  activePdf: ActivePdfDocument | null;
  setActivePdf: (doc: ActivePdfDocument | null) => void;
  selectionRequest: PdfSelectionTranslateRequest | null;
  isTranslateOpen: boolean;
  openTranslate: (selection?: { text: string; page: number }) => void;
  toggleTranslate: () => void;
  askWithContext: (context: AIContext) => void;
}

const ActivePdfContext = createContext<ActivePdfContextValue>({
  activePdf: null,
  setActivePdf: () => {},
  selectionRequest: null,
  isTranslateOpen: false,
  openTranslate: () => {},
  toggleTranslate: () => {},
  askWithContext: () => {},
});

export function useActivePdfController({
  isTranslateOpen,
  onOpenTranslate,
  onToggleTranslate,
  onAskWithContext,
}: {
  isTranslateOpen: boolean;
  onOpenTranslate: () => void;
  onToggleTranslate: () => void;
  onAskWithContext: (context: AIContext) => void;
}): ActivePdfContextValue {
  const [activePdf, setActivePdf] = useState<ActivePdfDocument | null>(null);
  const [selectionRequest, setSelectionRequest] =
    useState<PdfSelectionTranslateRequest | null>(null);

  const openTranslate = useCallback(
    (selection?: { text: string; page: number }) => {
      if (selection?.text.trim()) {
        setSelectionRequest({
          text: selection.text.trim(),
          page: selection.page,
          at: Date.now(),
        });
      }
      onOpenTranslate();
    },
    [onOpenTranslate],
  );

  return useMemo<ActivePdfContextValue>(
    () => ({
      activePdf,
      setActivePdf,
      selectionRequest,
      isTranslateOpen,
      openTranslate,
      toggleTranslate: onToggleTranslate,
      askWithContext: onAskWithContext,
    }),
    [
      activePdf,
      selectionRequest,
      isTranslateOpen,
      openTranslate,
      onToggleTranslate,
      onAskWithContext,
    ],
  );
}

export function ActivePdfProvider({
  value,
  children,
}: {
  value: ActivePdfContextValue;
  children: ReactNode;
}) {
  return (
    <ActivePdfContext.Provider value={value}>
      {children}
    </ActivePdfContext.Provider>
  );
}

export function useActivePdf() {
  return useContext(ActivePdfContext);
}
