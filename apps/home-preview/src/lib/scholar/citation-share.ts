import type { CitationCheck, ID, WorkspaceData } from "../domain";
import { t } from "../i18n";
import { summarizeChecks, type BibVerdict } from "./citation-check";

export function verdictLabel(verdict: BibVerdict) {
  return {
    match: t("서지 일치"),
    mismatch: t("참고문헌 정보 불일치"),
    "not-found": t("찾지 못함"),
    excluded: t("점검 대상 아님"),
    unverified: t("검증하지 못함"),
  }[verdict];
}

/**
 * 교수님께 보내기에 붙이는 인용 점검 요약(기획서 5.C·7.5).
 * 학생이 켠 경우에만, 요약 숫자와 학생이 고른 항목만 보냅니다. 문서·점검 id는 보내지 않습니다.
 */
export interface CitationShare {
  documentTitle: string;
  checkedAt: string;
  counts: Record<BibVerdict, number>;
  rows: { entry: string; verdict: BibVerdict }[];
}

/** 같은 참고문헌 항목(entryHash)은 가장 최근 점검 하나만 남기고 목록 순서로 정렬합니다. */
export function latestChecks(checks: readonly CitationCheck[]) {
  const latest = new Map<string, CitationCheck>();
  for (const check of checks) {
    const key = `${check.entryHash}:${check.entryText}`;
    const previous = latest.get(key);
    if (!previous || previous.checkedAt < check.checkedAt) latest.set(key, check);
  }
  return [...latest.values()].sort(
    (a, b) => a.entryIndex - b.entryIndex || a.entryText.localeCompare(b.entryText),
  );
}

/** 내가 점검한 글만, 최근 점검 순으로 고릅니다(점검 기록은 작성자에게만 보입니다). */
export function citationShareChoices(
  data: Pick<WorkspaceData, "citationChecks" | "documents">,
  researchId: ID,
  userId: ID,
) {
  const byDocument = new Map<ID, CitationCheck[]>();
  for (const check of data.citationChecks) {
    if (check.researchId !== researchId || check.createdBy !== userId) continue;
    byDocument.set(check.documentId, [...(byDocument.get(check.documentId) ?? []), check]);
  }
  return [...byDocument]
    .flatMap(([documentId, checks]) => {
      const document = data.documents.find(
        (item) => item.id === documentId && !item.archivedAt,
      );
      if (!document) return [];
      const rows = latestChecks(checks);
      const checkedAt = rows.reduce(
        (max, row) => (row.checkedAt > max ? row.checkedAt : max),
        "",
      );
      return [{ documentId, documentTitle: document.title, checkedAt, rows }];
    })
    .sort((a, b) => b.checkedAt.localeCompare(a.checkedAt));
}

/** 교수님이 볼 만한 항목: 일치·대상 아님을 뺀 것 */
export const SHAREABLE_VERDICTS: readonly BibVerdict[] = [
  "mismatch",
  "not-found",
  "unverified",
];

export function buildCitationShare(
  choice: ReturnType<typeof citationShareChoices>[number],
  pickedIds: readonly ID[],
): CitationShare {
  return {
    documentTitle: choice.documentTitle,
    checkedAt: choice.checkedAt,
    counts: summarizeChecks(choice.rows.map(({ bib }) => bib)),
    rows: choice.rows
      .filter((row) => pickedIds.includes(row.id))
      .map((row) => ({ entry: row.entryText, verdict: row.bib.verdict })),
  };
}
