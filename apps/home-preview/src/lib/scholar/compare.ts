import type {
  Comparison,
  ComparisonCell,
  ComparisonColumn,
  ComparisonRow,
  ID,
  Material,
  MaterialVersion,
  WorkspaceData,
} from "@/lib/domain";
import { t } from "@/lib/i18n";
import { readPDFText } from "@/lib/pdf-text";
import { executeAI } from "@/lib/repository";
import { isUploadedPdf, withoutReferenceList } from "./support-check";

/** 선행연구 비교표(기획서 5.D). 논문 한 편 = AI 실행 한 번. */
export const COMPARE_MIN_PAPERS = 2;
export const COMPARE_MAX_PAPERS = 20;
export const COMPARE_MAX_COLUMNS = 12;
const SOURCE_LIMIT = 110_000;

export function defaultColumns(): ComparisonColumn[] {
  return [
    { id: "k1", name: t("연구 목적"), instruction: "" },
    { id: "k2", name: t("연구 질문"), instruction: "" },
    { id: "k3", name: t("연구 방법"), instruction: t("설계와 자료 수집 방법") },
    { id: "k4", name: t("연구 대상"), instruction: "" },
    { id: "k5", name: t("표본 규모"), instruction: t("숫자와 단위") },
    { id: "k6", name: t("주요 결과"), instruction: "" },
    { id: "k7", name: t("한계"), instruction: t("저자가 밝힌 한계") },
    { id: "k8", name: t("내 연구와의 관계"), instruction: "", research: true },
  ];
}

export function nextColumnId(columns: readonly ComparisonColumn[]) {
  const used = new Set(columns.map(({ id }) => id));
  for (let n = 1; n <= 99; n++) if (!used.has(`k${n}`)) return `k${n}`;
  return `k${columns.length + 1}`;
}

/** 자료의 가장 최근 '직접 올린 PDF'. 없으면 원문 미확보입니다. */
export function uploadedPdf(
  data: Pick<WorkspaceData, "versions">,
  material: Material,
): MaterialVersion | null {
  return (
    data.versions
      .filter(
        (item) =>
          item.materialId === material.id &&
          !item.archivedAt &&
          isUploadedPdf(material, item),
      )
      .sort((a, b) => b.number - a.number)[0] ?? null
  );
}

export const paperTitle = (material: Material) =>
  material.work?.cslJson.title?.trim() || material.title;

/** 비교표에 넣을 수 있는 자료: 참고문헌이거나 PDF가 있는 자료 */
export function comparableMaterials(
  data: Pick<WorkspaceData, "materials" | "versions">,
  researchId: ID,
) {
  return data.materials
    .filter(
      (item) =>
        item.researchId === researchId &&
        !item.archivedAt &&
        (item.type === "reference" || !!item.work || !!uploadedPdf(data, item)),
    )
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

const emptyCells = (
  columns: readonly ComparisonColumn[],
  state: ComparisonCell["state"],
) =>
  Object.fromEntries(
    columns.map(({ id }) => [id, { state, value: "", evidence: [] }]),
  ) as Record<string, ComparisonCell>;

export function newComparison({
  id,
  researchId,
  userId,
  title,
  materials,
  columns = defaultColumns(),
  data,
}: {
  id: ID;
  researchId: ID;
  userId: ID;
  title: string;
  materials: readonly Material[];
  columns?: ComparisonColumn[];
  data: Pick<WorkspaceData, "versions">;
}): Comparison {
  const time = new Date().toISOString();
  return {
    id,
    researchId,
    createdAt: time,
    updatedAt: time,
    createdBy: userId,
    visibility: "private",
    title,
    columns,
    rows: materials.map((material) => {
      const version = uploadedPdf(data, material);
      return {
        materialId: material.id,
        versionId: version?.id ?? null,
        title: paperTitle(material),
        cells: emptyCells(columns, version ? "pending" : "no-source"),
      };
    }),
  };
}

/** 실행할 셀이 남은 행: 원문이 있고, 아직 실행하지 않았거나 실패한 열이 있음 */
export function pendingRows(comparison: Comparison, onlyFailed = false) {
  return comparison.rows.filter(
    (row) =>
      row.versionId &&
      comparison.columns.some((column) => {
        const cell = row.cells[column.id];
        if (onlyFailed) return cell?.state === "failed";
        return !cell || cell.state === "failed" || cell.state === "pending";
      }),
  );
}

export type ComparisonRowExtract = Pick<
  ComparisonRow,
  "cells" | "scope" | "unreadablePages" | "runId" | "checkedAt"
>;

const sameColumn = (a: ComparisonColumn, b: ComparisonColumn) =>
  a.id === b.id &&
  a.name === b.name &&
  a.instruction === b.instruction &&
  Boolean(a.research) === Boolean(b.research);

const fallbackCell = (row: ComparisonRow): ComparisonCell => ({
  state: row.versionId ? "pending" : "no-source",
  value: "",
  evidence: [],
});

/** 사용자가 고친 셀과 요청 이후 바뀐·추가된 열은 덮어쓰지 않고, 삭제된 열은 남기지 않습니다. */
export function mergeRow(
  row: ComparisonRow,
  columns: readonly ComparisonColumn[],
  result: ComparisonRowExtract,
  requestedColumns: readonly ComparisonColumn[] = columns,
): ComparisonRow {
  const requestedById = new Map(requestedColumns.map((column) => [column.id, column]));
  let applied = false;
  const cells = Object.fromEntries(
    columns.map((column) => {
      const current = row.cells[column.id];
      if (current?.state === "edited") return [column.id, current];
      const requested = requestedById.get(column.id);
      if (!requested || !sameColumn(requested, column)) {
        return [column.id, current ?? fallbackCell(row)];
      }
      applied = true;
      return [
        column.id,
        result.cells[column.id] ?? { state: "absent", value: "", evidence: [] },
      ];
    }),
  );
  if (!applied) return { ...row, cells };
  const { unreadablePages: _previous, ...rest } = row;
  return {
    ...rest,
    scope: result.scope,
    ...(result.unreadablePages?.length ? { unreadablePages: result.unreadablePages } : {}),
    runId: result.runId,
    checkedAt: result.checkedAt,
    cells,
  };
}

export function failRow(
  row: ComparisonRow,
  columns: readonly ComparisonColumn[],
  requestedColumns: readonly ComparisonColumn[] = columns,
): ComparisonRow {
  const requestedById = new Map(requestedColumns.map((column) => [column.id, column]));
  return {
    ...row,
    cells: Object.fromEntries(
      columns.map((column) => {
        const current = row.cells[column.id];
        if (current?.state === "edited") return [column.id, current];
        const requested = requestedById.get(column.id);
        if (!requested || !sameColumn(requested, column)) {
          return [column.id, current ?? fallbackCell(row)];
        }
        return [column.id, { state: "failed", value: "", evidence: [] }];
      }),
    ),
  };
}

/** 논문 한 편의 원문을 읽어 열마다 값과 근거 문장을 받습니다. */
export async function extractRow({
  researchId,
  columns,
  material,
  version,
  openFile,
  signal,
}: {
  researchId: ID;
  columns: readonly ComparisonColumn[];
  material: Material;
  version: MaterialVersion;
  openFile(version: MaterialVersion): Promise<Blob>;
  signal?: AbortSignal;
}): Promise<ComparisonRowExtract> {
  if (!isUploadedPdf(material, version))
    throw new Error(t("직접 올린 PDF에서만 비교표를 채울 수 있어요."));
  const blob = await openFile(version);
  const { text, unreadablePages = [] } = await readPDFText(blob, 400_000);
  const body = withoutReferenceList(text);
  const sourceText = body.length > SOURCE_LIMIT ? body.slice(0, SOURCE_LIMIT) : body;
  const result = await executeAI(
    {
      mode: "compare_extract",
      researchId,
      clientRunId: crypto.randomUUID(),
      versionId: version.id,
      sourceText,
      columns: columns.map(({ id, name, instruction, research }) => ({
        id,
        name,
        instruction,
        ...(research ? { research } : {}),
      })),
      model: "gemini-4-hydrogen",
      thinking: "low",
    },
    signal,
  );
  const compare = result.compare;
  if (!compare) throw new Error(t("비교표 결과를 받지 못했어요. 다시 시도해 주세요."));
  return {
    scope:
      unreadablePages.length > 0 || body.length > SOURCE_LIMIT ? "partial" : compare.scope,
    ...(unreadablePages.length > 0 ? { unreadablePages } : {}),
    runId: result.runId,
    checkedAt: new Date().toISOString(),
    cells: Object.fromEntries(
      compare.cells.map((cell) => [
        cell.columnId,
        {
          state: cell.status === "found" ? "extracted" : "absent",
          value: cell.value,
          evidence: cell.evidence,
        } satisfies ComparisonCell,
      ]),
    ),
  };
}

export function cellLabel(state: ComparisonCell["state"]) {
  return {
    pending: t("아직 안 채움"),
    extracted: t("추출됨"),
    absent: t("논문에 없음"),
    "no-source": t("원문 미확보"),
    edited: t("직접 고침"),
    failed: t("실패"),
  }[state];
}

/** 표에 보이는 글자: 값이 없으면 상태 이름 */
export function cellText(cell: ComparisonCell | undefined) {
  if (!cell) return "";
  return cell.value || cellLabel(cell.state);
}

const csvField = (value: string) =>
  /[",\n\r]/u.test(value) ? `"${value.replace(/"/gu, '""')}"` : value;

/** 엑셀에서 한글이 깨지지 않게 BOM을 붙인 CSV */
export function comparisonCsv(comparison: Comparison) {
  const header = [t("논문"), ...comparison.columns.map(({ name }) => name)];
  const lines = [header, ...comparison.rows.map((row) => [
    row.title,
    ...comparison.columns.map(({ id }) => {
      const cell = row.cells[id];
      return cell?.value || (cell ? cellLabel(cell.state) : "");
    }),
  ])];
  return `﻿${lines.map((line) => line.map(csvField).join(",")).join("\r\n")}\r\n`;
}

const textNode = (text: string) => (text ? [{ type: "text", text }] : []);
const paragraph = (text: string) => ({ type: "paragraph", content: textNode(text) });
const cellNode = (type: "tableHeader" | "tableCell", text: string) => ({
  type,
  content: [paragraph(text)],
});

/** 글(문서)로 저장: 표 + 근거 문장(쪽 번호) 목록 */
export function comparisonDocument(comparison: Comparison) {
  const notes: string[] = [];
  const rows = comparison.rows.map((row) => ({
    type: "tableRow",
    content: [
      cellNode("tableCell", row.title),
      ...comparison.columns.map(({ id }) => {
        const cell = row.cells[id];
        const marks = (cell?.evidence ?? []).map((evidence) => {
          notes.push(
            `[${notes.length + 1}] ${row.title}${evidence.page ? ` · ${t("{page}쪽", { page: evidence.page })}` : ""}: ${evidence.text}`,
          );
          return `[${notes.length}]`;
        });
        return cellNode("tableCell", `${cellText(cell)}${marks.length ? ` ${marks.join("")}` : ""}`);
      }),
    ],
  }));
  const table = {
    type: "table",
    content: [
      {
        type: "tableRow",
        content: [
          cellNode("tableHeader", t("논문")),
          ...comparison.columns.map(({ name }) => cellNode("tableHeader", name)),
        ],
      },
      ...rows,
    ],
  };
  const content = [
    table,
    ...(notes.length
      ? [{ type: "heading", attrs: { level: 3 }, content: textNode(t("근거 문장")) }, ...notes.map(paragraph)]
      : []),
  ];
  const plain = [
    [t("논문"), ...comparison.columns.map(({ name }) => name)].join("\t"),
    ...comparison.rows.map((row) =>
      [row.title, ...comparison.columns.map(({ id }) => cellText(row.cells[id]))].join("\t"),
    ),
    ...(notes.length ? ["", t("근거 문장"), ...notes] : []),
  ].join("\n");
  return { content: { type: "doc", content }, text: plain };
}
