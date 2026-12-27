// @vitest-environment jsdom
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ThemeProvider } from "@montage-ui/core";
import { emptyWorkspace, type Meeting, type Task } from "@/lib/domain";
import type { HomeAction } from "@/lib/home-action";
import { NextMeetingCard } from "@/pages/home/NextMeetingCard";

const workspace = vi.hoisted(() => ({ current: {} as unknown }));
vi.mock("@/lib/workspace", () => ({ useWorkspace: () => workspace.current }));
afterEach(cleanup);

const stamp = "2026-12-10T00:00:00Z";
const meeting = (id: string, patch: Partial<Meeting> = {}): Meeting => ({
  id,
  researchId: "research",
  title: `미팅 ${id}`,
  date: "2026-12-16",
  time: "14:00:00",
  status: "preparing",
  goal: "",
  memo: "",
  memoRevision: 0,
  taskIds: ["a", "b"],
  versionIds: [],
  questionIds: [],
  preparedIds: [],
  createdAt: stamp,
  updatedAt: stamp,
  ...patch,
});
const task = (id: string): Task => ({
  id,
  researchId: "research",
  title: `할 일 ${id}`,
  description: "",
  status: "todo",
  dueDate: null,
  priority: "normal",
  feedbackIds: [],
  createdAt: stamp,
  updatedAt: stamp,
});
const action: HomeAction = {
  kind: "prepare_meeting",
  label: "미팅 준비하기",
  href: "/r/research/meetings/m1?tab=prepare",
  icon: "arrow-right",
};

it("앞 체크를 저장하는 사이 다음 미팅이 바뀌어도, 줄 선 체크는 누른 그 미팅에만 저장한다", async () => {
  const first = meeting("m1");
  const second = meeting("m2");
  let finishFirst: (value: Meeting) => void = () => {};
  const save = vi
    .fn()
    .mockImplementationOnce(
      () => new Promise<Meeting>((resolve) => { finishFirst = resolve; }),
    )
    .mockImplementation(async (_kind: string, value: Meeting) => value);
  workspace.current = {
    data: {
      ...emptyWorkspace(),
      meetings: [first, second],
      tasks: [task("a"), task("b")],
    },
    save,
  };
  const card = (next: Meeting) => (
    <MemoryRouter>
      <ThemeProvider>
        <NextMeetingCard
          base="/r/research"
          next={next}
          meetings={[first, second]}
          action={action}
          disabled={false}
        />
      </ThemeProvider>
    </MemoryRouter>
  );
  const view = render(card(first));

  fireEvent.click(screen.getByRole("checkbox", { name: "할 일 a 준비함" }));
  await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
  // 첫 저장이 아직 끝나지 않아 두 번째 체크는 줄을 섭니다.
  fireEvent.click(screen.getByRole("checkbox", { name: "할 일 b 준비함" }));
  // 첫 저장이 끝나기 전에 연구 전환·배경 갱신으로 홈의 다음 미팅이 m2가 됩니다.
  view.rerender(card(second));
  expect(screen.getByRole("heading", { name: "미팅 m2" })).toBeTruthy();

  await act(async () => {
    finishFirst({ ...first, preparedIds: ["a"] });
    await Promise.resolve();
  });
  await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(2));

  expect(save.mock.calls[0][1]).toMatchObject({ id: "m1", preparedIds: ["a"] });
  // 두 번째 체크도 m1에, 첫 저장이 돌려준 기록에서 이어 저장해요. m2는 건드리지 않습니다.
  expect(save.mock.calls[1][1]).toMatchObject({ id: "m1", preparedIds: ["a", "b"] });
  expect(save.mock.calls.some(([, value]) => (value as Meeting).id === "m2")).toBe(false);
});
