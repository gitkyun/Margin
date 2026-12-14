// @vitest-environment jsdom
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { ThemeProvider } from "@montage-ui/core";
import { emptyWorkspace, type Task } from "@/lib/domain";
import { ResponseTasks } from "@/pages/reviews/ResponseTasks";

const workspace = vi.hoisted(() => ({ current: {} as unknown }));
vi.mock("@/lib/workspace", () => ({ useWorkspace: () => workspace.current }));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const reference = {
  requestId: "request",
  roundId: "round",
  responseId: "response",
  page: 4,
};
const task = (id: string, patch: Partial<Task> = {}): Task => ({
  id,
  researchId: "research",
  title: `할 일 ${id}`,
  description: "",
  status: "todo",
  dueDate: null,
  priority: "normal",
  feedbackIds: [],
  createdAt: "2026-12-10T00:00:00Z",
  updatedAt: "2026-12-10T00:00:00Z",
  ...patch,
});

function mount(tasks: Task[]) {
  const data = { ...emptyWorkspace(), tasks };
  let release!: () => void;
  const save = vi.fn(
    (_kind: string, value: Task) =>
      new Promise<Task>((done) => {
        release = () => done(value);
      }),
  );
  workspace.current = { data, save, remove: vi.fn() };
  render(
    <RouterProvider
      router={createMemoryRouter([
        {
          path: "*",
          element: (
            <ThemeProvider>
              <ResponseTasks
                researchId="research"
                reference={reference}
                title="‘2장’ 의견 반영"
                description="표 2를 보완해 주세요."
                feedbackIds={[]}
              />
            </ThemeProvider>
          ),
        },
      ])}
    />,
  );
  return { save, finish: () => release() };
}

it("새 할 일은 응답 자리를 담아 한 번만 만든다(두 번 눌러도 하나)", async () => {
  const { save, finish } = mount([]);
  const button = screen.getByRole("button", { name: "새 할 일" });
  fireEvent.click(button);
  fireEvent.click(button);
  finish();
  await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
  expect(save.mock.calls[0][1]).toMatchObject({
    title: "‘2장’ 의견 반영",
    description: "표 2를 보완해 주세요.",
    reviewRef: reference,
  });
  // 고를 할 일이 없으면 '기존 할 일에 연결'은 보이지 않아요.
  expect(
    screen.queryByRole("button", { name: "기존 할 일에 연결" }),
  ).toBeNull();
});

it("열린 할 일 하나를 골라 잇고, 끝낸 할 일과 다른 의견에 이은 할 일은 고르지 않는다", async () => {
  const { save, finish } = mount([
    task("open"),
    task("done", { status: "done" }),
    task("other", { reviewRef: { ...reference, responseId: "other" } }),
  ]);
  fireEvent.click(screen.getByRole("button", { name: "기존 할 일에 연결" }));
  const dialog = await screen.findByRole("dialog");
  expect(within(dialog).queryByText("할 일 done")).toBeNull();
  expect(within(dialog).queryByText("할 일 other")).toBeNull();
  fireEvent.click(within(dialog).getByText("할 일 open"));
  fireEvent.click(within(dialog).getByRole("button", { name: "잇기" }));
  finish();
  await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
  expect(save.mock.calls[0][1]).toMatchObject({
    id: "open",
    reviewRef: reference,
  });
});

it("이미 이은 의견은 버튼 대신 그 할 일로 가는 링크를 보인다", () => {
  mount([task("linked", { reviewRef: reference })]);
  expect(screen.getByText("할 일로 옮겼어요")).toBeTruthy();
  expect(
    screen.getByRole("link", { name: "할 일 linked" }).getAttribute("href"),
  ).toBe("/r/research/tasks/linked");
  expect(screen.queryByRole("button", { name: "새 할 일" })).toBeNull();
});
