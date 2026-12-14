// @vitest-environment jsdom
import React from "react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { NavigationGuardProvider } from "@/lib/navigation-guard";
import { afterEach, expect, it, vi } from "vitest";
import {
  act,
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

/** 부모가 넘기는 최신 차수를 테스트에서 바꿀 수 있게 감싼 창 */
function Harness({
  control,
  onDone,
}: {
  control?: { setLatest?: (round: typeof latest) => void };
  onDone(result: { number: number; copied: boolean }): void;
}) {
  const [current, setCurrent] = React.useState(latest);
  if (control) control.setLatest = setCurrent;
  return (
    <ManuscriptRecheckDialog
      request={request}
      item={item}
      latest={current}
      onClose={vi.fn()}
      onDone={onDone}
    />
  );
}

function mount(
  mode: "connected" | "preview" = "connected",
  /** 창을 연 뒤 바뀌는 최신 차수를 흉내 내려면 넘긴 함수로 바꿀 수 있어요. */
  control?: { setLatest?: (round: typeof latest) => void },
) {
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
                <Harness control={control} onDone={onDone} />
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

it("창을 연 뒤 다른 탭에서 새 차수가 생겨도 연 순간의 차수를 기준으로 보낸다(PT409로 막히게)", async () => {
  const control: { setLatest?: (round: typeof latest) => void } = {};
  const { recheckManuscript } = mount("connected", control);
  expect(await screen.findByText("2차 검토 요청")).toBeTruthy();
  act(() =>
    control.setLatest?.({ ...latest, id: "round-2", number: 2, versionId: "v2" }),
  );
  // 제목과 잠긴 파일도 연 순간의 1차 기준 그대로예요.
  expect(screen.getByText("2차 검토 요청")).toBeTruthy();
  expect(screen.getByText("1차에 보낸 파일")).toBeTruthy();
  fireEvent.click(screen.getByText(fixed.fileName));
  fireEvent.change(screen.getByLabelText(/바뀐 곳/), {
    target: { value: "표 2를 고쳤어요." },
  });
  fireEvent.click(screen.getByRole("button", { name: "요청하고 링크 복사" }));
  await waitFor(() => expect(recheckManuscript).toHaveBeenCalledTimes(1));
  expect(recheckManuscript).toHaveBeenCalledWith(
    expect.objectContaining({ afterRoundId: "round-1" }),
  );
});

it("화면이 다시 그려지기 전에 두 번 눌러도 다음 차수 요청은 한 번만 보낸다", async () => {
  const { recheckManuscript, onDone } = mount("preview");
  fireEvent.click(await screen.findByText(fixed.fileName));
  fireEvent.change(screen.getByLabelText(/바뀐 곳/), {
    target: { value: "표 2를 고쳤어요." },
  });
  const submit = screen.getByRole("button", { name: "2차 검토 요청" });
  await act(async () => {
    submit.click();
    submit.click();
  });
  await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
  expect(recheckManuscript).toHaveBeenCalledTimes(1);
});
