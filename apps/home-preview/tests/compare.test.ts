import { describe, expect, it } from "vitest";
import {
  comparisonCsv,
  comparisonDocument,
  defaultColumns,
  failRow,
  mergeRow,
  newComparison,
  nextColumnId,
  pendingRows,
} from "../src/lib/scholar/compare";
import type { Material, MaterialVersion } from "../src/lib/domain";

const material = (id: string, title: string) =>
  ({ id, researchId: "r", title, type: "reference", createdAt: "", updatedAt: "" }) as Material;
const pdf = {
  id: "v1", researchId: "r", materialId: "a", number: 1, fileName: "a.pdf",
  mimeType: "application/pdf", createdAt: "", updatedAt: "",
} as MaterialVersion;
const base = () =>
  newComparison({
    id: "c", researchId: "r", userId: "me", title: "비교",
    materials: [material("a", "A, \"quoted\""), material("b", "B")],
    data: { versions: [pdf] },
  });

describe("선행연구 비교표", () => {
  it("기본 열 8개, 원문이 없는 논문은 '원문 미확보'로 두고 실행 대상에서 뺀다", () => {
    const value = base();
    expect(value.columns).toHaveLength(8);
    expect(value.columns.at(-1)?.research).toBe(true);
    expect(value.rows[1].cells.k1.state).toBe("no-source");
    expect(pendingRows(value).map((row) => row.materialId)).toEqual(["a"]);
    expect(nextColumnId(value.columns)).toBe("k9");
  });

  it("다시 채워도 직접 고친 칸은 그대로 둔다", () => {
    const value = base();
    const row = {
      ...value.rows[0],
      cells: { ...value.rows[0].cells, k1: { state: "edited" as const, value: "내가 쓴 값", evidence: [] } },
    };
    const merged = mergeRow(row, value.columns, {
      checkedAt: "t",
      cells: {
        k1: { state: "extracted", value: "AI 값", evidence: [] },
        k2: { state: "extracted", value: "질문", evidence: [] },
      },
    });
    expect(merged.cells.k1.value).toBe("내가 쓴 값");
    expect(merged.cells.k2.value).toBe("질문");
    expect(merged.cells.k3.state).toBe("absent");
  });

  it("요청 중 지시가 바뀐 열·추가된 열은 기존 칸을 유지하고 삭제된 열은 남기지 않는다", () => {
    const value = base();
    const requested = [
      { id: "k1", name: "연구 목적", instruction: "이전 지시" },
      { id: "k2", name: "연구 질문", instruction: "" },
      { id: "k3", name: "연구 방법", instruction: "" },
    ];
    const currentColumns = [
      { id: "k1", name: "연구 목적", instruction: "새 지시" },
      { id: "k2", name: "연구 질문", instruction: "" },
      { id: "k4", name: "이론적 틀", instruction: "" },
    ];
    const row = {
      ...value.rows[0],
      cells: {
        k1: { state: "pending" as const, value: "", evidence: [] },
        k2: { state: "pending" as const, value: "", evidence: [] },
        k4: { state: "pending" as const, value: "", evidence: [] },
      },
    };
    const merged = mergeRow(
      row,
      currentColumns,
      {
        checkedAt: "t",
        cells: {
          k1: { state: "extracted", value: "이전 지시 결과", evidence: [] },
          k2: { state: "extracted", value: "질문 결과", evidence: [] },
          k3: { state: "extracted", value: "삭제된 열 결과", evidence: [] },
        },
      },
      requested,
    );
    expect(merged.cells.k1).toEqual({ state: "pending", value: "", evidence: [] });
    expect(merged.cells.k2.value).toBe("질문 결과");
    expect("k3" in merged.cells).toBe(false);
    expect(merged.cells.k4).toEqual({ state: "pending", value: "", evidence: [] });

    const failed = failRow(row, currentColumns, requested);
    expect(failed.cells.k1.state).toBe("pending");
    expect(failed.cells.k2.state).toBe("failed");
    expect("k3" in failed.cells).toBe(false);
    expect(failed.cells.k4.state).toBe("pending");
  });

  it("CSV는 BOM을 붙이고 쉼표·따옴표를 감싼다, 글로 저장은 표를 만든다", () => {
    const value = base();
    const csv = comparisonCsv(value);
    expect(csv.startsWith("﻿")).toBe(true);
    expect(csv).toContain('"A, ""quoted"""');
    expect(csv.split("\r\n")[0].split(",")).toHaveLength(1 + defaultColumns().length);
    const doc = comparisonDocument(value);
    expect(doc.content.content[0].type).toBe("table");
    expect(doc.text).toContain("원문 미확보");
  });

  it("다시 채워 모든 쪽을 읽으면 이전의 읽지 못한 쪽 기록을 지운다", () => {
    const value = base();
    const row = { ...value.rows[0], scope: "partial" as const, unreadablePages: [2] };
    const merged = mergeRow(row, value.columns, { scope: "full", checkedAt: "t", cells: {} });
    expect(merged.scope).toBe("full");
    expect(merged.unreadablePages).toBeUndefined();
    const again = mergeRow(row, value.columns, {
      scope: "partial", unreadablePages: [3], checkedAt: "t", cells: {},
    });
    expect(again.unreadablePages).toEqual([3]);
  });
});
