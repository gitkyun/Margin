import { loadPdfJs } from "@/lib/pdf-js";
import { t } from "@/lib/i18n";
import { ATTACHMENT_TEXT_MAX } from "@/lib/attachment-limits";
type TextItem = { str: string; hasEOL?: boolean } | { type: string };
interface PDFTextDocument {
  numPages: number;
  getPage(
    page: number,
  ): Promise<{ getTextContent(): Promise<{ items: TextItem[] }> }>;
}
function pageText(items: TextItem[]) {
  return items
    .map((item) => ("str" in item ? item.str + (item.hasEOL ? "\n" : " ") : ""))
    .join("")
    .trim();
}
async function loadPDF(blob: Blob) {
  const pdf = await loadPdfJs();
  return pdf.getDocument({
    data: new Uint8Array(await blob.arrayBuffer()),
    cMapUrl: "/pdfjs/cmaps/",
    cMapPacked: true,
    standardFontDataUrl: "/pdfjs/standard_fonts/",
    wasmUrl: "/pdfjs/wasm/",
  });
}
/**
 * 길이·쪽수 한도를 넘은 PDF. 글자 층이 없어 못 읽은 경우와 달리 AI로 다시 읽어도 저장 한도를 넘으므로
 * 문서 읽기(extract_document)로 넘기지 않고 나눠 첨부하라고 알려요(2026-12-05 검수).
 */
export class PDFLimitError extends Error {
  override name = "PDFLimitError";
}

/** 이 오류 뒤에 AI 문서 읽기로 넘겨도 되는지. 한도 초과는 넘기지 않아요. */
export function canReadWithAI(error: unknown): boolean {
  return !(error instanceof PDFLimitError);
}

/** Read every page. Never silently send only the cover or silently truncate a paper. */
/** 기본 한도는 연구 도우미 첨부 본문 한도(DB attachments.text)와 같습니다(QA-27). */
export async function extractPDFText(
  doc: PDFTextDocument,
  maxChars = ATTACHMENT_TEXT_MAX,
) {
  if (doc.numPages > 500)
    throw new PDFLimitError(
      t("PDF가 너무 길어요. 500쪽 이하로 나눠 첨부해 주세요."),
    );
  const sections: string[] = [],
    unreadablePages: number[] = [];
  let length = 0;
  for (let page = 1; page <= doc.numPages; page++) {
    const text = pageText(
      (await (await doc.getPage(page)).getTextContent()).items,
    );
    if (!text) {
      unreadablePages.push(page);
      continue;
    }
    const section = `[${page}쪽]\n${text}`; // i18n-ignore: source page protocol
    length += section.length + 2;
    if (length > maxChars)
      throw new PDFLimitError(
        t(
          "PDF 본문이 너무 길어요. {count}자 이하가 되도록 나누어 첨부해 주세요.",
          { count: maxChars.toLocaleString() },
        ),
      );
    sections.push(section);
  }
  if (!sections.length)
    throw new Error(
      t(
        "이 PDF는 텍스트를 읽을 수 없어요. 스캔 문서는 텍스트 인식 후 첨부하거나 본문을 붙여 넣어 주세요.",
      ),
    );
  const notice = unreadablePages.length
    ? t(
        "텍스트를 읽지 못한 쪽: {pages}. 이 쪽의 그림·내용은 확인되지 않았어요.",
        { pages: unreadablePages.join(", ") },
      ) + "\n\n"
    : "";
  return {
    text: notice + sections.join("\n\n"),
    pages: doc.numPages,
    unreadablePages,
  };
}
export async function readPDFText(blob: Blob, maxChars?: number) {
  const loading = await loadPDF(blob);
  try {
    return await extractPDFText(await loading.promise, maxChars);
  } finally {
    await loading.destroy();
  }
}
export async function readPDFPage(blob: Blob, page = 1) {
  const loading = await loadPDF(blob);
  try {
    const doc = await loading.promise;
    if (page < 1 || page > doc.numPages)
      throw new Error(
        t("읽을 페이지를 1~{pages} 사이로 적어 주세요.", {
          pages: doc.numPages,
        }),
      );
    const text = pageText(
      (await (await doc.getPage(page)).getTextContent()).items,
    );
    if (!text)
      throw new Error(
        t(
          "이 페이지에는 읽을 수 있는 텍스트가 없어요. 다른 페이지를 고르거나 내용을 직접 적어 주세요.",
        ),
      );
    return { text, pages: doc.numPages };
  } finally {
    await loading.destroy();
  }
}
