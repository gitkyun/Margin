// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { DocumentRecord } from "@/lib/domain";
import { readManuscript } from "@/lib/scholar/citation-check";
import { UncitedSection } from "./UncitedSection";

const mocks = vi.hoisted(() => ({ request: vi.fn(), save: vi.fn() }));
vi.mock("@/lib/repository", () => ({ requestUncited: mocks.request }));
vi.mock("@/lib/workspace", () => ({
  useWorkspace: () => ({
    mode: "connected",
    user: { id: "owner-1" },
    data: { citationChecks: [] },
    save: mocks.save,
  }),
}));
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

const sentence = "쓰기 도구는 연구 시간을 절반으로 줄여요.";
const cited = "앞선 결과가 있었어요 (Lee et al., 2024).";
const doc: DocumentRecord = {
  id: "doc-1",
  researchId: "research-1",
  createdAt: "2026-12-03T00:00:00Z",
  updatedAt: "2026-12-03T00:00:00Z",
  type: "manuscript",
  title: "원고",
  revision: 1,
  text: "",
  content: { type: "doc", content: [] },
};
const props = {
  document: doc,
  editor: null,
  onReveal: vi.fn(),
  onTask: vi.fn(),
};

it("shows the estimate, retries after failure, and keeps a stale judgment visible after an edit", async () => {
  mocks.request.mockRejectedValueOnce(new Error("AI 호출에 실패했어요."));
  mocks.request.mockResolvedValueOnce({
    scope: "full",
    totalCount: 1,
    sentenceCount: 1,
    rows: [
      {
        index: 1,
        text: sentence,
        reason: "causal",
        note: "실험 근거를 확인해 보세요.",
      },
    ],
  });
  const body = readManuscript(
    `${cited} ${sentence}\n\n참고문헌\nLee, J. (2024). Reading.`,
  ).body;
  let finishSave!: () => void;
  mocks.save.mockImplementationOnce(
    () =>
      new Promise<void>((resolve) => {
        finishSave = resolve;
      }),
  );
  const view = render(<UncitedSection {...props} body={body} />);
  expect(
    screen.getByText(/^문장 1개를 AI로 확인해요 · 이번 달 한도의 (1% 미만|최대 \d+%)$/),
  ).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "문장 찾기" }));
  expect((await screen.findByRole("alert")).textContent).toBe(
    "AI 호출에 실패했어요.",
  );
  fireEvent.click(screen.getByRole("button", { name: "다시 시도" }));
  await screen.findByText(sentence);
  expect(mocks.request).toHaveBeenLastCalledWith(
    expect.objectContaining({
      sentences: [{ index: 1, text: sentence }],
      totalCount: 1,
    }),
    expect.any(AbortSignal),
  );
  expect(screen.getByText("AI 판단")).toBeTruthy();
  view.rerender(<UncitedSection {...props} body={cited} />);
  expect(screen.getByText("원고가 바뀌어 다시 확인 필요")).toBeTruthy();
  expect(
    (screen.getByRole("button", { name: "할 일로" }) as HTMLButtonElement)
      .disabled,
  ).toBe(true);
  finishSave();
  await waitFor(() => expect(screen.queryByText("저장 중")).toBeNull());
});

it("shows the 80-sentence scope and aborts an in-flight request", async () => {
  const body = Array.from(
    { length: 81 },
    (_, index) => `문장 ${index + 1}이에요.`,
  ).join("\n");
  mocks.request.mockImplementationOnce(
    (_, signal: AbortSignal) =>
      new Promise((_, reject) => {
        signal.addEventListener("abort", () => reject(signal.reason), {
          once: true,
        });
      }),
  );
  render(<UncitedSection {...props} body={body} />);
  expect(screen.getByText("전체 81개 중 앞의 80개만 확인해요.")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "문장 찾기" }));
  const [input, signal] = mocks.request.mock.calls[0];
  expect(input.sentences).toHaveLength(80);
  expect(input.totalCount).toBe(81);
  fireEvent.click(screen.getByRole("button", { name: "중단" }));
  expect(signal.aborted).toBe(true);
  await screen.findByRole("button", { name: "문장 찾기" });
  expect(screen.queryByRole("alert")).toBeNull();
  expect(mocks.save).not.toHaveBeenCalled();
});

it("retries a save with the same record without running AI twice", async () => {
  mocks.request.mockResolvedValueOnce({
    scope: "full",
    totalCount: 1,
    sentenceCount: 1,
    rows: [{ index: 1, text: sentence, reason: "causal", note: "" }],
  });
  mocks.save
    .mockRejectedValueOnce(new Error("network"))
    .mockResolvedValueOnce({});
  render(<UncitedSection {...props} body={sentence} />);
  fireEvent.click(screen.getByRole("button", { name: "문장 찾기" }));
  await screen.findByRole("alert");
  fireEvent.click(screen.getByRole("button", { name: "다시 저장" }));
  await screen.findByRole("button", { name: "문장 찾기" });
  expect(screen.getByText(sentence)).toBeTruthy();
  expect(mocks.request).toHaveBeenCalledTimes(1);
  expect(mocks.save.mock.calls[0]).toEqual(mocks.save.mock.calls[1]);
});
