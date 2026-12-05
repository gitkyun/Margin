export interface PdfTextItemLike {
  str?: string;
  hasEOL?: boolean;
  transform?: readonly number[];
}

/**
 * pdf.js 텍스트 아이템에서 줄바꿈(hasEOL 및 y좌표 변화)을 보존해 원문 텍스트를 조합합니다(MAT-03).
 * 표·다단 레이아웃의 열 구조를 임의로 재정렬하지 않고 추출된 줄 순서만 유지합니다.
 */
export function formatPdfTextLines(items: readonly unknown[]): string {
  const lines: string[] = [];
  let current = "";
  let lastY: number | null = null;

  for (const raw of items) {
    if (!raw || typeof raw !== "object" || !("str" in raw)) continue;
    const item = raw as PdfTextItemLike;
    if (typeof item.str !== "string") continue;
    const text = item.str;
    const y =
      Array.isArray(item.transform) && typeof item.transform[5] === "number"
        ? item.transform[5]
        : null;

    if (
      lastY !== null &&
      y !== null &&
      Math.abs(y - lastY) > 4 &&
      current.trim().length > 0
    ) {
      lines.push(current.trim());
      current = "";
    }

    if (text.length > 0) {
      if (current.length > 0 && !current.endsWith(" ") && !text.startsWith(" "))
        current += " ";
      current += text;
    }

    if (y !== null) lastY = y;

    if (item.hasEOL) {
      if (current.trim().length > 0) lines.push(current.trim());
      current = "";
      lastY = null;
    }
  }

  if (current.trim().length > 0) lines.push(current.trim());
  return lines.join("\n").trim();
}

/**
 * 고쳐 쓰기 제안을 남길 수 있는 화면에서, 지금 쪽에 글자 층이 없으면(스캔 PDF) 보여 줄 안내.
 * 교수 수정 제안 기획 규칙 2(docs/product/spec-professor-suggestions-2026-12-02.md 6절).
 */
export function shouldShowScannedPdfNotice(
  canSuggest: boolean,
  pageStatus: "ready" | "empty_scan" | "failed" | undefined,
): boolean {
  return canSuggest && pageStatus === "empty_scan";
}
