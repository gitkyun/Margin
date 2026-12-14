// @vitest-environment jsdom
import React from "react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { NavigationGuardProvider } from "@/lib/navigation-guard";
import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { ThemeProvider } from "@montage-ui/core";
import { emptyWorkspace } from "@/lib/domain";
import { ManuscriptRecheckDialog } from "@/components/reviews/ManuscriptRecheckDialog";

const workspace = vi.hoisted(() => ({ current: {} as unknown }));
vi.mock("@/lib/workspace", () => ({ useWorkspace: () => workspace.current }));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const sent = {
  id: "v1",
  researchId: "research",
  materialId: "draft",
  fileName: "2장 이론적 배경.pdf",
  number: 1,
  size: 50000,
  mimeType: "application/pdf",
  createdAt: "2026-12-10T00:00:00Z",
};
const fixed = {
  ...sent,
  id: "v2",
  materialId: "fixed",
  fileName: "2장 이론적 배경_고침.pdf",
  createdAt: "2026-12-12T00:00:00Z",
};
const request = {
  id: "request",
  researchId: "research",
  title: sent.fileName,
  firstManuscript: true,
  professorEmail: "professor@example.test",
  status: "shared" as const,
  createdAt: "2026-12-10T00:00:00Z",
  updatedAt: "2026-12-10T00:00:00Z",
};
const item = {
  id: "item",
  requestId: "request",
  resultId: null,
  title: sent.fileName,
};
const latest = {
  id: "round-1",
  requestId: "request",
  itemId: "item",
  number: 1,
  title: sent.fileName,
  description: "",
  feedbackExcerpt: "",
  location: "",
  versionId: "v1",
  fileName: sent.fileName,
  storagePath: "",
  createdAt: "2026-12-10T00:00:00Z",
};

function mount(mode: "connected" | "preview" = "connected") {
  const writeText = vi.fn(async () => {});
  vi.stubGlobal(
    "navigator",
    Object.assign(Object.create(navigator), { clipboard: { writeText } }),
  );
  const recheckManuscript = vi.fn(async () => {});
  const onDone = vi.fn();
  workspace.current = {
    data: {
      ...emptyWorkspace(),
      materials: [
        { id: "draft", researchId: "research" },
        { id: "fixed", researchId: "research" },
      ],
      versions: [sent, fixed],
    },
    user: { id: "student", email: "student@example.test" },
    mode,
    recheckManuscript,
    save: vi.fn(),
    upload: vi.fn(),
  };
  render(
    <RouterProvider
      router={createMemoryRouter([
        {
          path: "*",
          element: (
            <NavigationGuardProvider>
              <ThemeProvider>
                <ManuscriptRecheckDialog
                  request={request}
                  item={item}
                  latest={latest}
                  onClose={vi.fn()}
                  onDone={onDone}
                />
              </ThemeProvider>
            </NavigationGuardProvider>
          ),
        },
      ])}
    />,
  );
  return { recheckManuscript, onDone, writeText };
}

it("지난 차수에 보낸 PDF는 고를 수 없고, 바뀐 곳 없이는 요청하지 않는다(07 3-2)", async () => {
  const { recheckManuscript } = mount();
  expect(await screen.findByText("2차 검토 요청")).toBeTruthy();
  const old = screen.getByRole("radio", { name: /2장 이론적 배경\.pdf/ });
  expect(old.getAttribute("aria-disabled")).toBe("true");
  expect(screen.getByText("1차에 보낸 파일")).toBeTruthy();
  const submit = screen.getByRole("button", { name: "요청하고 링크 복사" });
  expect(submit.hasAttribute("disabled")).toBe(true);
  fireEvent.click(screen.getByText(fixed.fileName));
  await waitFor(() => expect(submit.hasAttribute("disabled")).toBe(false));
  fireEvent.click(submit);
  expect(await screen.findByText("바뀐 곳을 적어 주세요.")).toBeTruthy();
  expect(recheckManuscript).not.toHaveBeenCalled();
});

it("고친 PDF·바뀐 곳·먼저 볼 위치로 최신 차수 다음을 요청하고 같은 링크를 복사한다", async () => {
  const { recheckManuscript, onDone, writeText } = mount();
  fireEvent.click(await screen.findByText(fixed.fileName));
  fireEvent.change(screen.getByLabelText(/바뀐 곳/), {
    target: { value: "  표 2에 비교 대상과 선정 기준을 넣었어요. " },
  });
  fireEvent.change(screen.getByLabelText(/먼저 볼 위치/), {
    target: { value: " 4쪽 표 2 " },
  });
  fireEvent.click(screen.getByRole("button", { name: "요청하고 링크 복사" }));
  await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
  expect(recheckManuscript).toHaveBeenCalledWith(
    expect.objectContaining({
      requestId: "request",
      itemId: "item",
      afterRoundId: "round-1",
      versionId: "v2",
      description: "표 2에 비교 대상과 선정 기준을 넣었어요.",
      location: "4쪽 표 2",
    }),
  );
  expect(onDone).toHaveBeenCalledWith({ number: 2, copied: true });
  expect(writeText).toHaveBeenCalledWith(
    new URL("/reviews/request", window.location.origin).href,
  );
});

it("미리보기에서는 링크를 복사하지 않고 차수만 만든다", async () => {
  const { onDone, writeText } = mount("preview");
  fireEvent.click(await screen.findByText(fixed.fileName));
  fireEvent.change(screen.getByLabelText(/바뀐 곳/), {
    target: { value: "표 2를 고쳤어요." },
  });
  fireEvent.click(screen.getByRole("button", { name: "2차 검토 요청" }));
  await waitFor(() =>
    expect(onDone).toHaveBeenCalledWith({ number: 2, copied: false }),
  );
  expect(writeText).not.toHaveBeenCalled();
});
