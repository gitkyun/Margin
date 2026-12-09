// @vitest-environment jsdom

import { useState } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  emptyWorkspace,
  type AIResult,
  type Comparison,
  type Material,
  type MaterialVersion,
  type WorkspaceData,
} from "@/lib/domain";
import { ThemeProvider } from "@/lib/theme";
import { newComparison } from "@/lib/scholar/compare";
import { ComparisonView } from "./ComparisonView";

const mocks = vi.hoisted(() => ({
  executeAI: vi.fn(),
  readPDFText: vi.fn(),
  workspace: null as unknown,
}));

vi.mock("@/lib/pdf-text", () => ({
  readPDFText: mocks.readPDFText,
}));

vi.mock("@/lib/repository", () => ({
  executeAI: mocks.executeAI,
}));

vi.mock("@/lib/workspace", () => ({
  useWorkspace: () => mocks.workspace,
}));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const STAMP = "2026-12-09T00:00:00.000Z";

function createHarness(
  columns = [
    { id: "k1", name: "연구 목적", instruction: "기존 지시" },
    { id: "k2", name: "연구 질문", instruction: "" },
  ],
  options?: {
    onSave?: (next: Comparison, runSave: () => Comparison) => Promise<Comparison>;
  },
) {
  const material: Material = {
    id: "m1",
    researchId: "r1",
    createdAt: STAMP,
    updatedAt: STAMP,
    title: "Feedback uptake in supervision",
    type: "reference",
  };
  const version: MaterialVersion = {
    id: "v1",
    researchId: "r1",
    materialId: "m1",
    number: 1,
    fileName: "paper.pdf",
    storagePath: "u1/r1/v1.pdf",
    size: 1024,
    mimeType: "application/pdf",
    createdAt: STAMP,
    updatedAt: STAMP,
  };
  const initial: Comparison = {
    ...newComparison({
      id: "c1",
      researchId: "r1",
      userId: "u1",
      title: "선행연구 비교표",
      materials: [material],
      columns,
      data: { versions: [version] },
    }),
    createdAt: STAMP,
    updatedAt: STAMP,
  };

  let tick = 0;
  let store: WorkspaceData = {
    ...emptyWorkspace(),
    materials: [material],
    versions: [version],
    comparisons: [initial],
  };
  let notify: (() => void) | null = null;
  let toggleOpen: ((open: boolean) => void) | null = null;
  const saveErrors: Error[] = [];

  const applySave = (value: Comparison) => {
    const existing = store.comparisons.find((item) => item.id === value.id);
    if (existing && existing.updatedAt !== value.updatedAt) {
      const conflict = new Error("다른 창에서 이 기록이 바뀌었어요.");
      saveErrors.push(conflict);
      throw conflict;
    }
    const updated: Comparison = {
      ...structuredClone(value),
      updatedAt: `2026-12-09T00:00:${String(++tick).padStart(2, "0")}.000Z`,
    };
    store = {
      ...store,
      comparisons: store.comparisons.map((item) =>
        item.id === updated.id ? updated : item,
      ),
    };
    notify?.();
    return updated;
  };

  const save = vi.fn(async (kind: string, value: Comparison) => {
    if (kind !== "comparisons") return value;
    if (options?.onSave) {
      return options.onSave(value, () => applySave(value));
    }
    return applySave(value);
  });

  const refresh = vi.fn(async () => {
    notify?.();
  });

  const openFile = vi.fn(
    async () => new Blob(["%PDF-1.4"], { type: "application/pdf" }),
  );

  mocks.readPDFText.mockResolvedValue({
    text: "[1쪽]\nWe surveyed 214 graduate students about feedback uptake.",
  });

  function Host() {
    const [, setVersion] = useState(0);
    const [open, setOpen] = useState(true);
    notify = () => setVersion((n) => n + 1);
    toggleOpen = setOpen;
    mocks.workspace = {
      data: store,
      mode: "preview",
      user: { id: "u1", email: "student@margin.com", name: "학생" },
      save,
      refresh,
      openFile,
    };
    return (
      <ThemeProvider>
        <MemoryRouter>
          {open ? <ComparisonView comparisonId="c1" /> : <div data-testid="closed" />}
        </MemoryRouter>
      </ThemeProvider>
    );
  }

  mocks.workspace = {
    data: store,
    mode: "preview",
    user: { id: "u1", email: "student@margin.com", name: "학생" },
    save,
    refresh,
    openFile,
  };

  render(<Host />);

  const reopen = () => {
    act(() => toggleOpen?.(false));
    expect(screen.getByTestId("closed")).toBeTruthy();
    act(() => toggleOpen?.(true));
  };

  return {
    getSaved: () => store.comparisons[0],
    reopen,
    save,
    saveErrors,
  };
}

function aiResponse(
  cells: NonNullable<AIResult["compare"]>["cells"],
): AIResult {
  return {
    candidates: [],
    model: "gemini-4-hydrogen",
    createdAt: STAMP,
    runId: "run-1",
    compare: {
      scope: "full",
      sentenceCount: 1,
      cells,
    },
  };
}

describe("ComparisonView 자동 채우기 동시 편집 회귀", () => {
  it("응답 대기 중 저장한 직접 편집이 응답 완료와 표 재열기 뒤에도 남는다", async () => {
    const ai = deferred<AIResult>();
    mocks.executeAI.mockReturnValueOnce(ai.promise);
    const { getSaved, reopen, saveErrors } = createHarness();

    fireEvent.click(screen.getByRole("button", { name: "칸 채우기 · 1편" }));
    await waitFor(() => expect(mocks.executeAI).toHaveBeenCalledTimes(1));

    const firstRowCells = within(
      screen.getByRole("region", { name: "비교표" }),
    ).getAllByRole("cell");
    fireEvent.click(within(firstRowCells[0]).getByRole("button"));
    const detail = screen.getByRole("region", { name: "칸 상세" });
    fireEvent.click(within(detail).getByRole("button", { name: "직접 고치기" }));
    fireEvent.change(within(detail).getByRole("textbox", { name: "칸 내용" }), {
      target: { value: "직접 수정한 연구 목적" },
    });
    fireEvent.click(within(detail).getByRole("button", { name: "저장" }));

    await waitFor(() =>
      expect(getSaved().rows[0].cells.k1).toMatchObject({
        state: "edited",
        value: "직접 수정한 연구 목적",
      }),
    );

    ai.resolve(
      aiResponse([
        {
          columnId: "k1",
          status: "found",
          value: "AI가 추출한 목적",
          evidence: [{ index: 1, page: 1, text: "We surveyed 214 graduate students." }],
        },
        {
          columnId: "k2",
          status: "found",
          value: "AI가 추출한 질문",
          evidence: [{ index: 1, page: 1, text: "We surveyed 214 graduate students." }],
        },
      ]),
    );

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "모두 채웠어요" })).toBeTruthy(),
    );

    reopen();

    expect(saveErrors).toHaveLength(0);
    expect(getSaved().rows[0].cells.k1).toMatchObject({
      state: "edited",
      value: "직접 수정한 연구 목적",
    });
    expect(getSaved().rows[0].cells.k2).toMatchObject({
      state: "extracted",
      value: "AI가 추출한 질문",
    });
    expect(screen.getByText("직접 수정한 연구 목적")).toBeTruthy();
    expect(screen.getByText("AI가 추출한 질문")).toBeTruthy();
    expect(screen.queryByText("AI가 추출한 목적")).toBeNull();
  });

  it("응답 대기 중 열 지시가 바뀌면 이전 지시로 만든 결과를 적용하지 않는다", async () => {
    const ai = deferred<AIResult>();
    mocks.executeAI.mockReturnValueOnce(ai.promise);
    const { getSaved, reopen, saveErrors } = createHarness();

    fireEvent.click(screen.getByRole("button", { name: "칸 채우기 · 1편" }));
    await waitFor(() => expect(mocks.executeAI).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByRole("button", { name: "연구 목적 열 고치기" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("무엇을 적을지"), {
      target: { value: "핵심 가설만 한 줄로 요약" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "저장" }));

    await waitFor(() =>
      expect(getSaved().columns[0].instruction).toBe("핵심 가설만 한 줄로 요약"),
    );

    ai.resolve(
      aiResponse([
        {
          columnId: "k1",
          status: "found",
          value: "이전 지시로 만든 목적",
          evidence: [{ index: 1, page: 1, text: "We surveyed 214 graduate students." }],
        },
        {
          columnId: "k2",
          status: "found",
          value: "AI가 추출한 질문",
          evidence: [{ index: 1, page: 1, text: "We surveyed 214 graduate students." }],
        },
      ]),
    );

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "칸 채우기 · 1편" })).toBeTruthy(),
    );

    reopen();

    expect(saveErrors).toHaveLength(0);
    expect(getSaved().columns[0].instruction).toBe("핵심 가설만 한 줄로 요약");
    expect(getSaved().rows[0].cells.k1).toEqual({
      state: "pending",
      value: "",
      evidence: [],
    });
    expect(getSaved().rows[0].cells.k2).toMatchObject({
      state: "extracted",
      value: "AI가 추출한 질문",
    });
    expect(screen.queryByText("이전 지시로 만든 목적")).toBeNull();
    expect(screen.getByText("AI가 추출한 질문")).toBeTruthy();
  });

  it("응답 대기 중 열을 삭제하면 재열기 후 저장된 행에도 그 셀이 되살아나지 않는다", async () => {
    const ai = deferred<AIResult>();
    mocks.executeAI.mockReturnValueOnce(ai.promise);
    const { getSaved, reopen, saveErrors } = createHarness();

    fireEvent.click(screen.getByRole("button", { name: "칸 채우기 · 1편" }));
    await waitFor(() => expect(mocks.executeAI).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByRole("button", { name: "연구 질문 열 고치기" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "열 삭제" }));

    await waitFor(() =>
      expect(getSaved().columns.map((column) => column.id)).toEqual(["k1"]),
    );

    ai.resolve(
      aiResponse([
        {
          columnId: "k1",
          status: "found",
          value: "AI가 추출한 목적",
          evidence: [{ index: 1, page: 1, text: "We surveyed 214 graduate students." }],
        },
        {
          columnId: "k2",
          status: "found",
          value: "삭제된 열의 AI 결과",
          evidence: [{ index: 1, page: 1, text: "We surveyed 214 graduate students." }],
        },
      ]),
    );

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "모두 채웠어요" })).toBeTruthy(),
    );

    reopen();

    expect(saveErrors).toHaveLength(0);
    expect(getSaved().columns.map((column) => column.id)).toEqual(["k1"]);
    expect("k2" in getSaved().rows[0].cells).toBe(false);
    expect(getSaved().rows[0].cells.k1).toMatchObject({
      state: "extracted",
      value: "AI가 추출한 목적",
    });
    expect(screen.getByText("AI가 추출한 목적")).toBeTruthy();
    expect(screen.queryByText("삭제된 열의 AI 결과")).toBeNull();
  });

  it("응답이 실패하거나 저장이 겹쳐도 직접 편집·열 변경·열 삭제가 보존된다", async () => {
    const ai = deferred<AIResult>();
    const holdEditSave = deferred<void>();
    let firstSaveHeld = false;
    mocks.executeAI.mockReturnValueOnce(ai.promise);

    const { getSaved, reopen, saveErrors } = createHarness(
      [
        { id: "k1", name: "연구 목적", instruction: "" },
        { id: "k2", name: "연구 질문", instruction: "원래 질문 지시" },
        { id: "k3", name: "연구 방법", instruction: "" },
        { id: "k4", name: "표본 규모", instruction: "" },
      ],
      {
        onSave: async (next, runSave) => {
          if (!firstSaveHeld && next.rows[0].cells.k1?.state === "edited") {
            firstSaveHeld = true;
            await holdEditSave.promise;
          }
          return runSave();
        },
      },
    );

    fireEvent.click(screen.getByRole("button", { name: "칸 채우기 · 1편" }));
    await waitFor(() => expect(mocks.executeAI).toHaveBeenCalledTimes(1));

    // k2 지시 변경
    fireEvent.click(screen.getByRole("button", { name: "연구 질문 열 고치기" }));
    const editDialog = await screen.findByRole("dialog");
    fireEvent.change(within(editDialog).getByLabelText("무엇을 적을지"), {
      target: { value: "바뀐 질문 지시" },
    });
    fireEvent.click(within(editDialog).getByRole("button", { name: "저장" }));
    await waitFor(() =>
      expect(getSaved().columns.find((c) => c.id === "k2")?.instruction).toBe(
        "바뀐 질문 지시",
      ),
    );

    // k3 열 삭제
    fireEvent.click(screen.getByRole("button", { name: "연구 방법 열 고치기" }));
    const deleteDialog = await screen.findByRole("dialog");
    fireEvent.click(within(deleteDialog).getByRole("button", { name: "열 삭제" }));
    await waitFor(() =>
      expect(getSaved().columns.map((c) => c.id)).toEqual(["k1", "k2", "k4"]),
    );

    // k1 직접 편집 저장 시작(비동기 저장을 잠시 붙잡아 둔 채 AI 실패가 겹치게 함)
    const cells = within(
      screen.getByRole("region", { name: "비교표" }),
    ).getAllByRole("cell");
    fireEvent.click(within(cells[0]).getByRole("button"));
    const detail = screen.getByRole("region", { name: "칸 상세" });
    fireEvent.click(within(detail).getByRole("button", { name: "직접 고치기" }));
    fireEvent.change(within(detail).getByRole("textbox", { name: "칸 내용" }), {
      target: { value: "실패와 겹친 직접 편집" },
    });
    fireEvent.click(within(detail).getByRole("button", { name: "저장" }));

    ai.reject(new Error("AI 실패"));
    holdEditSave.resolve();

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "실패만 다시" })).toBeTruthy(),
    );

    reopen();

    expect(saveErrors).toHaveLength(0);
    expect(getSaved().rows[0].cells.k1).toMatchObject({
      state: "edited",
      value: "실패와 겹친 직접 편집",
    });
    expect(getSaved().rows[0].cells.k2).toEqual({
      state: "pending",
      value: "",
      evidence: [],
    });
    expect("k3" in getSaved().rows[0].cells).toBe(false);
    expect(getSaved().rows[0].cells.k4).toEqual({
      state: "failed",
      value: "",
      evidence: [],
    });
  });
});

describe("ComparisonView 읽지 못한 PDF 쪽", () => {
  it("읽지 못한 쪽이 있으면 행을 '일부'로 저장·표시하고 칸 상세에 쪽 번호를 알린다", async () => {
    const { getSaved } = createHarness();
    mocks.readPDFText.mockResolvedValueOnce({
      text: "[1쪽]\nWe surveyed 214 graduate students about feedback uptake.",
      unreadablePages: [2],
    });
    mocks.executeAI.mockResolvedValueOnce(
      aiResponse([
        {
          columnId: "k1",
          status: "found",
          value: "AI가 추출한 목적",
          evidence: [{ index: 1, page: 1, text: "We surveyed 214 graduate students." }],
        },
      ]),
    );

    fireEvent.click(screen.getByRole("button", { name: "칸 채우기 · 1편" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "모두 채웠어요" })).toBeTruthy(),
    );

    expect(getSaved().rows[0]).toMatchObject({ scope: "partial", unreadablePages: [2] });
    const table = screen.getByRole("region", { name: "비교표" });
    expect(within(table).getByText("일부")).toBeTruthy();

    fireEvent.click(within(within(table).getAllByRole("cell")[0]).getByRole("button"));
    const detail = screen.getByRole("region", { name: "칸 상세" });
    expect(
      within(detail).getByText(
        "텍스트를 읽지 못한 쪽: 2. 이 쪽의 그림·내용은 확인되지 않았어요.",
      ),
    ).toBeTruthy();
  });

  it("본문이 길어 일부만 읽은 행은 칸 상세에 그 이유를 알린다", async () => {
    createHarness();
    mocks.readPDFText.mockResolvedValueOnce({ text: "[1쪽]\n" + "가".repeat(130_000) });
    mocks.executeAI.mockResolvedValueOnce(
      aiResponse([{ columnId: "k1", status: "found", value: "목적", evidence: [] }]),
    );

    fireEvent.click(screen.getByRole("button", { name: "칸 채우기 · 1편" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "모두 채웠어요" })).toBeTruthy(),
    );

    const table = screen.getByRole("region", { name: "비교표" });
    expect(within(table).getByText("일부")).toBeTruthy();
    fireEvent.click(within(within(table).getAllByRole("cell")[0]).getByRole("button"));
    expect(
      within(screen.getByRole("region", { name: "칸 상세" })).getByText(
        "원문 일부만 읽어 채웠어요. 본문이 길면 앞부분만 읽어요.",
      ),
    ).toBeTruthy();
  });

  it("모든 쪽을 읽으면 '일부' 표시가 없다", async () => {
    const { getSaved } = createHarness();
    mocks.executeAI.mockResolvedValueOnce(
      aiResponse([{ columnId: "k1", status: "found", value: "목적", evidence: [] }]),
    );

    fireEvent.click(screen.getByRole("button", { name: "칸 채우기 · 1편" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "모두 채웠어요" })).toBeTruthy(),
    );

    expect(getSaved().rows[0].scope).toBe("full");
    expect(getSaved().rows[0].unreadablePages).toBeUndefined();
    expect(
      within(screen.getByRole("region", { name: "비교표" })).queryByText("일부"),
    ).toBeNull();
  });
});
