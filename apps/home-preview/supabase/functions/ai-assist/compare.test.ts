import { describe, expect, it } from "vitest";
import { formatColumns, normalizeCompare } from "./compare";
import { splitSourceSentences } from "./support";

const { sentences } = splitSourceSentences(
  "[1쪽]\nWe surveyed 214 graduate students. Interviews followed.\n[2쪽]\nWriting support improved revision quality.",
);
const columns = [
  { id: "k1", name: "표본 규모", instruction: "" },
  { id: "k2", name: "주요 결과", instruction: "핵심 결과 한 줄" },
  { id: "k3", name: "한계", instruction: "" },
  { id: "k4", name: "내 연구와의 관계", instruction: "", research: true },
];

describe("비교표 셀 추출(compare_extract)", () => {
  it("열 목록에 번호와 연구 배경 표시를 붙인다", () => {
    expect(formatColumns(columns)).toContain("[k2] 주요 결과: 핵심 결과 한 줄");
    expect(formatColumns(columns)).toContain("[k4] 내 연구와의 관계 (연구 배경과 비교)");
  });

  it("근거 문장은 번호로 원문에서 꺼내고, 근거 없는 추출은 '논문에 없음'으로 내린다", () => {
    const result = normalizeCompare(
      {
        cells: [
          { columnId: "k1", status: "found", value: "대학원생 214명", sentences: [1, 1, 99] },
          { columnId: "k2", status: "found", value: "지어낸 결과", sentences: [] },
          { columnId: "k9", status: "found", value: "보내지 않은 열", sentences: [1] },
          { columnId: "k4", status: "found", value: "같은 대상, 다른 방법", sentences: [] },
        ],
      },
      columns,
      sentences,
      false,
    );
    expect(result.cells.map((c) => [c.columnId, c.status])).toEqual([
      ["k1", "found"],
      ["k2", "absent"],
      ["k3", "absent"],
      ["k4", "found"],
    ]);
    expect(result.cells[0].evidence).toEqual([
      { index: 1, page: 1, text: "We surveyed 214 graduate students." },
    ]);
    expect(result.cells[1].value).toBe("");
    expect(result.scope).toBe("full");
  });
});

describe("validateInput(compare_extract)", () => {
  const base = {
    mode: "compare_extract",
    researchId: "11111111-1111-4111-8111-111111111111",
    clientRunId: "22222222-2222-4222-8222-222222222222",
    versionId: "33333333-3333-4333-8333-333333333333",
    sourceText: "[1쪽]\nA sentence here.",
    columns: [{ id: "k1", name: " 연구 방법 ", instruction: " 설계 " }, { id: "k2", name: "관계", research: true }],
  };
  it("열과 원문을 받아 정리한다", async () => {
    const { validateInput } = await import("./validation");
    expect(validateInput(base)).toMatchObject({
      mode: "compare_extract",
      columns: [
        { id: "k1", name: "연구 방법", instruction: "설계" },
        { id: "k2", name: "관계", instruction: "", research: true },
      ],
    });
  });
  it("열 번호 중복·빈 열·13개 이상·원문 없음은 거절한다", async () => {
    const { validateInput } = await import("./validation");
    for (const bad of [
      { ...base, columns: [{ id: "k1", name: "a" }, { id: "k1", name: "b" }] },
      { ...base, columns: [{ id: "k1", name: " " }] },
      { ...base, columns: [] },
      { ...base, columns: Array.from({ length: 13 }, (_, i) => ({ id: `k${i + 1}`, name: "a" })) },
      { ...base, sourceText: "" },
      { ...base, webSearch: true },
    ])
      expect(() => validateInput(bad)).toThrow();
  });
});
