// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";

// QA-44: 번역 결과를 본 뒤 AI를 쓸 수 없게 되면 [다시 번역]이 눌려도 아무 일 없이 끝났다.
// 결과 화면에서도 버튼을 끄고 같은 'AI 사용 불가' 문구를 보여 준다.

const mocks = vi.hoisted(() => ({
  unavailable: null as string | null,
  executeAI: vi.fn(async () => ({ answer: "### 핵심 요약\n번역 결과" })),
}));

vi.mock("@/lib/workspace", () => ({
  useWorkspace: () => ({ mode: "connected", refresh: async () => undefined }),
}));
vi.mock("@/lib/ai-unavailable", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../src/lib/ai-unavailable")>()),
  useAIUnavailable: () => mocks.unavailable,
}));
vi.mock("@/lib/repository", () => ({ executeAI: mocks.executeAI }));
vi.mock("@/lib/active-pdf", () => ({
  useActivePdf: () => ({
    activePdf: {
      researchId: "r1",
      material: { id: "m1", title: "논문" },
      version: { id: "v1", number: 1 },
      currentPage: 1,
      getPageText: async () => "본문",
      getAllText: async () => "본문",
    },
    selectionRequest: null,
    askWithContext: vi.fn(),
  }),
}));
vi.mock("@/components/margin-panel/PanelModeActions", () => ({
  PanelModeActions: () => null,
}));
vi.mock("@/pages/assistant/SaveDraftDialog", () => ({
  SaveDraftDialog: () => null,
}));

import { PaperTranslateSidePanel } from "../src/components/translate/PaperTranslateSidePanel";
import { AI_OFF_REASON } from "../src/lib/ai-unavailable";

afterEach(() => {
  cleanup();
  mocks.unavailable = null;
  mocks.executeAI.mockClear();
});

it("결과 화면에서도 AI를 쓸 수 없으면 [다시 번역]을 끄고 같은 문구를 보여 준다", async () => {
  const view = render(<PaperTranslateSidePanel onClose={() => undefined} />);
  fireEvent.click(screen.getByRole("button", { name: /1쪽 번역과 요약/ }));
  await waitFor(() => expect(screen.getByText("번역 결과")).toBeTruthy());
  const again = screen.getByRole("button", { name: "다시 번역" });
  expect((again as HTMLButtonElement).disabled).toBe(false);

  mocks.unavailable = AI_OFF_REASON;
  view.rerender(<PaperTranslateSidePanel onClose={() => undefined} />);
  const disabled = screen.getByRole("button", { name: "다시 번역" });
  expect((disabled as HTMLButtonElement).disabled).toBe(true);
  const note = document.querySelector("[data-ai-unavailable]");
  expect(note?.textContent).toContain(AI_OFF_REASON);
  expect(disabled.getAttribute("aria-describedby")).toBe(note?.id);
  fireEvent.click(disabled);
  expect(mocks.executeAI).toHaveBeenCalledTimes(1);
});
