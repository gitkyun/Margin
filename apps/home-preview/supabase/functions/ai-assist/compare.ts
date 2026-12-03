// 선행연구 비교표 셀 추출(compare_extract). 기획서 5.D, 7단계.
// 근거 대조(support.ts)와 같은 방식: 원문은 서버가 문장 번호로 나누고, 모델은 열마다 값과 근거 문장 번호만 돌려줍니다.
// 화면에 보일 근거 문장은 서버가 번호로 원문에서 꺼내므로 모델이 지어낸 인용문이 들어갈 수 없습니다.

import type { SourceSentence, SupportEvidence } from "./support.ts";

export interface CompareColumn {
  id: string;
  name: string;
  instruction: string;
  /** '내 연구와의 관계'처럼 연구 목적·질문을 함께 읽는 열 */
  research?: boolean;
}
export type CompareStatus = "found" | "absent";
export interface CompareCell {
  columnId: string;
  status: CompareStatus;
  value: string;
  evidence: SupportEvidence[];
}
export interface CompareResult {
  scope: "full" | "partial";
  sentenceCount: number;
  cells: CompareCell[];
}

export const COMPARE_MAX_COLUMNS = 12;
const MAX_EVIDENCE = 3;
const VALUE_LIMIT = 400;

/** 모델에 보낼 열 목록 */
export function formatColumns(columns: readonly CompareColumn[]) {
  return columns
    .map(({ id, name, instruction, research }) =>
      `[${id}] ${name}${instruction ? `: ${instruction}` : ""}${research ? " (연구 배경과 비교)" : ""}`,
    )
    .join("\n");
}

export const compareSchema = {
  type: "object",
  properties: {
    cells: {
      type: "array",
      items: {
        type: "object",
        properties: {
          columnId: { type: "string" },
          status: { type: "string", enum: ["found", "absent"] },
          value: { type: "string" },
          sentences: { type: "array", items: { type: "integer" } },
        },
        required: ["columnId", "status", "value", "sentences"],
      },
    },
  },
  required: ["cells"],
};

const clip = (value: unknown, limit: number) =>
  typeof value === "string" ? value.trim().slice(0, limit) : "";

/**
 * 모델 응답을 검사해 화면에 보낼 셀로 바꿉니다.
 * - 보내지 않은 열·문장 번호는 버리고, 열마다 셀 하나만 남깁니다(빠진 열은 '논문에 없음').
 * - '추출됨'은 근거 문장이 있어야 합니다. 없으면 '논문에 없음'으로 내립니다.
 *   단 연구 배경과 비교하는 열은 학생 연구와의 관계를 쓰는 열이라 근거 문장이 없어도 둡니다.
 */
export function normalizeCompare(
  data: unknown,
  columns: readonly CompareColumn[],
  sentences: readonly SourceSentence[],
  truncated: boolean,
): CompareResult {
  const byIndex = new Map(sentences.map((s) => [s.index, s]));
  const rows =
    data && typeof data === "object" && Array.isArray((data as { cells?: unknown }).cells)
      ? (data as { cells: unknown[] }).cells
      : [];
  const found = new Map<string, Record<string, unknown>>();
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const id = (row as { columnId?: unknown }).columnId;
    if (typeof id === "string" && !found.has(id)) found.set(id, row as Record<string, unknown>);
  }
  const cells = columns.map((column): CompareCell => {
    const row = found.get(column.id);
    const indices = Array.isArray(row?.sentences) ? row.sentences : [];
    const evidence: SupportEvidence[] = [];
    for (const index of indices) {
      const sentence = typeof index === "number" ? byIndex.get(index) : undefined;
      if (!sentence || evidence.some((e) => e.index === sentence.index)) continue;
      evidence.push({ index: sentence.index, page: sentence.page, text: sentence.text });
      if (evidence.length >= MAX_EVIDENCE) break;
    }
    const value = clip(row?.value, VALUE_LIMIT);
    const status: CompareStatus =
      row?.status === "found" && value && (evidence.length || column.research)
        ? "found"
        : "absent";
    return {
      columnId: column.id,
      status,
      value: status === "found" ? value : "",
      evidence: status === "found" ? evidence : [],
    };
  });
  return {
    scope: truncated ? "partial" : "full",
    sentenceCount: sentences.length,
    cells,
  };
}
