import { createContext } from "react";
import type { Editor } from "@tiptap/react";

export interface CitationEditor {
  documentId: string;
  editor: Editor;
}

export const CitationEditorContext = createContext<
  (document: CitationEditor | null) => void
>(() => {});
