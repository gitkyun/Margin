// @vitest-environment jsdom
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { HomeTasksCard, sentStatusLabel } from "@/pages/home/HomeCards";
import { TasksPanel } from "@/components/tasks/TasksPanel";
import { ThemeProvider } from "@montage-ui/core";
import {
  emptyWorkspace,
  type Meeting,
  type Research,
  type Task,
} from "@/lib/domain";
import type { ReviewNotification } from "@/lib/notifications";
import { MobileHome } from "@/pages/home/MobileHome";

const workspace = vi.hoisted(() => ({ current: {} as unknown }));
const recorder = vi.hoisted(() => ({ current: null as unknown }));
vi.mock("@/lib/workspace", () => ({ useWorkspace: () => workspace.current }));
vi.mock("@/components/recording/RecordingProvider", () => ({
  useOptionalRecorder: () => recorder.current,
}));
afterEach(() => {
  cleanup();
  recorder.current = null;
});

const stamp = "2026-12-10T00:00:00Z";
const research: Research = {
  id: "research",
  ownerId: "me",
  name: "연구",
  description: "",
  createdAt: stamp,
  updatedAt: stamp,
};
const meeting = (patch: Partial<Meeting> = {}): Meeting => ({
  id: "m1",
  researchId: "research",
  title: "제6차 논문 지도",
  date: "2026-12-16",
  time: "14:00:00",
  status: "preparing",
  goal: "",
  memo: "",
  memoRevision: 0,
  taskIds: [],
  versionIds: [],
  questionIds: [],
  createdAt: stamp,
  updatedAt: stamp,
  ...patch,
});
const task = (id: string, patch: Partial<Task> = {}): Task => ({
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
  ...patch,
});

function mount({
  meetings = [],
  tasks = [],
  next,
  updates = [],
}: {
  meetings?: Meeting[];
  tasks?: Task[];
  next?: Meeting;
  updates?: ReviewNotification[];
}) {
  const data = { ...emptyWorkspace(), researches: [research], meetings, tasks };
  workspace.current = {
    data,
    user: { id: "me", email: "me@example.com", name: "나" },
    save: vi.fn(),
    remove: vi.fn(),
  };
  render(
    <RouterProvider
      router={createMemoryRouter([
        {
          path: "*",
          element: (
            <ThemeProvider>
              <MobileHome
                research={research}
                next={next}
                meetings={meetings}
                updates={updates}
              />
            </ThemeProvider>
          ),
        },
      ])}
    />,
  );
}

const lead = () => document.querySelector<HTMLElement>(".mh-lead")!;

it("미팅도 보낸 검토도 없으면 맨 위 카드가 미팅 없이 검토 요청을 연다(07 3-1의 2)", () => {
  mount({});
  expect(
    screen.getByRole("heading", { name: "첫 원고가 준비됐나요?" }),
  ).toBeTruthy();
  const card = lead();
  expect(
    within(card).getByRole("link", { name: "검토 요청" }).getAttribute("href"),
  ).toBe("/r/research/meetings?new=review");
  // 같은 버튼을 아래 묶음 머리에 한 번 더 두지 않아요.
  expect(screen.getAllByRole("link", { name: "검토 요청" })).toHaveLength(1);
  // 막 만든 연구에는 빈 묶음을 늘어놓지 않고, 바로 적을 수 있는 할 일만 남겨요.
  expect(screen.queryByText("아직 미팅과 검토 요청이 없어요.")).toBeNull();
  expect(
    screen
      .getAllByRole("heading", { level: 2 })
      .slice(1)
      .map((heading) => heading.textContent?.replace(/\s*\d+$/, "")),
  ).toEqual(["남은 할 일"]);
});

it("다음 미팅이 있으면 가져갈 것과 진행 수, 준비·녹음 버튼을 보여 준다", () => {
  const tasks = [task("a"), task("b", { status: "done" }), task("c")];
  // 진행 수는 준비함 표시(preparedIds)로 셉니다. 할 일을 끝냈는지와는 따로예요.
  const next = meeting({
    goal: "선행연구 비교 기준 검토",
    taskIds: ["a", "b", "c"],
    preparedIds: ["b"],
  });
  mount({ meetings: [next], tasks, next });
  const card = lead();
  expect(within(card).getByText(next.goal)).toBeTruthy();
  expect(
    within(card).getByRole("heading", { name: "제6차 논문 지도" }),
  ).toBeTruthy();
  expect(within(card).getByRole("meter").getAttribute("aria-valuenow")).toBe(
    "1",
  );
  expect(
    within(card).getAllByRole("link", { name: /할 일 [ac]/ }),
  ).toHaveLength(2);
  expect(
    within(card).getByRole("link", { name: "준비 보기" }).getAttribute("href"),
  ).toBe("/r/research/meetings/m1?tab=prepare");
  expect(
    within(card).getByRole("link", { name: "녹음 시작" }).getAttribute("href"),
  ).toBe("/r/research/meetings/m1?tab=record&start=1#meeting-recording");
  // 휴대폰은 가져갈 것에 든 할 일도 ‘남은 할 일’에 셉니다(맨 위 카드가 바뀌어도 사라지지 않게).
  expect(screen.getByRole("heading", { name: /남은 할 일\s*2/ })).toBeTruthy();
});

it("안 본 교수님 응답이 있으면 미팅보다 먼저 보여 주고 그 쪽으로 여는 링크를 둔다", () => {
  const next = meeting();
  mount({
    meetings: [next],
    next,
    updates: [
      {
        id: "n1",
        kind: "response",
        requestId: "req",
        researchId: "research",
        roundId: "round",
        itemId: "item",
        roundNumber: 1,
        title: "2장 이론적 배경",
        message: "교수님이 4쪽에 의견을 남겼어요.",
        excerpt: "표 2에 비교 대상을 넣어 주세요.",
        page: 4,
        tone: "amber",
        createdAt: new Date().toISOString(),
      },
    ],
  });
  const card = lead();
  expect(
    within(card).getByRole("heading", {
      name: "교수님이 4쪽에 의견을 남겼어요",
    }),
  ).toBeTruthy();
  expect(
    within(card).getByText(/2장 이론적 배경 · 1차 검토 · 방금/),
  ).toBeTruthy();
  expect(
    within(card).getByText("표 2에 비교 대상을 넣어 주세요."),
  ).toBeTruthy();
  expect(
    within(card).getByRole("link", { name: "의견 보기" }).getAttribute("href"),
  ).toContain("page=4");
});

it("이 연구의 녹음이 진행 중이면 맨 위 카드가 녹음 카드가 되고 일시정지·마치기를 바로 누를 수 있다", () => {
  const togglePause = vi.fn();
  const stop = vi.fn();
  recorder.current = {
    session: { researchId: "research", meetingId: "m1" },
    state: "recording",
    seconds: 754,
    togglePause,
    stop,
    setPanelVisible: vi.fn(),
  };
  const next = meeting();
  mount({ meetings: [next], next });
  const card = lead();
  expect(within(card).getByRole("heading", { name: "녹음 중" })).toBeTruthy();
  expect(within(card).getByText("12:34")).toBeTruthy();
  expect(within(card).getByText("제6차 논문 지도")).toBeTruthy();
  fireEvent.click(within(card).getByRole("button", { name: "일시정지" }));
  fireEvent.click(within(card).getByRole("button", { name: "녹음 마치기" }));
  expect(togglePause).toHaveBeenCalledTimes(1);
  expect(stop).toHaveBeenCalledTimes(1);
  expect(
    within(card)
      .getByRole("link", { name: "기록으로 돌아가기" })
      .getAttribute("href"),
  ).toBe("/r/research/meetings/m1?tab=record#meeting-recording");
});

it("녹음을 마쳤지만 저장 전이면 저장하러 가는 버튼만 남기고, 다른 연구의 녹음은 보여 주지 않는다", () => {
  recorder.current = {
    session: { researchId: "research", meetingId: "m1" },
    state: "review",
    seconds: 61,
    togglePause: vi.fn(),
    stop: vi.fn(),
    setPanelVisible: vi.fn(),
  };
  mount({ meetings: [meeting()] });
  let card = lead();
  expect(
    within(card).getByRole("heading", { name: "저장 전 녹음" }),
  ).toBeTruthy();
  expect(within(card).queryByRole("button", { name: "일시정지" })).toBeNull();
  expect(
    within(card).getByRole("link", { name: "저장하러 가기" }),
  ).toBeTruthy();
  cleanup();

  recorder.current = {
    session: { researchId: "other", meetingId: "x" },
    state: "recording",
    seconds: 5,
    togglePause: vi.fn(),
    stop: vi.fn(),
    setPanelVisible: vi.fn(),
  };
  mount({ meetings: [meeting()] });
  card = lead();
  expect(within(card).queryByText("녹음 중")).toBeNull();
  expect(
    within(card).getByRole("heading", { name: "다음 미팅이 아직 없어요" }),
  ).toBeTruthy();
});

it.each([true, false])(
  "모든 할 일이 미팅에 포함되면 빈 목록과 구별한다 · 남은 일 %s",
  (hasTask) => {
    workspace.current = {
      data: {
        ...emptyWorkspace(),
        researches: [research],
        tasks: hasTask ? [task("a")] : [],
      },
      user: { id: "me", email: "me@example.com", name: "나" },
      save: vi.fn(),
      remove: vi.fn(),
    };
    const router = createMemoryRouter([
      {
        path: "*",
        element: (
          <ThemeProvider>
            <HomeTasksCard
              researchId="research"
              carryIds={["a"]}
              archived={false}
            />
          </ThemeProvider>
        ),
      },
    ]);
    render(<RouterProvider router={router} />);
    expect(!!screen.queryByText("남은 할 일이 없어요.")).toBe(!hasTask);
    if (hasTask)
      expect(
        screen.getByText("남은 할 일은 모두 가져갈 것에 있어요."),
      ).toBeTruthy();
  },
);

it("보낸 검토 상태 문구는 답장 0·1·여러 건과 첫 원고 여부를 구분한다", () => {
  const base = {
    request: { id: "r1", firstManuscript: false } as never,
    sentAt: stamp,
    round: 1,
  };
  expect(sentStatusLabel({ ...base, state: "waiting", replies: 0 })).toBe(
    "검토 전",
  );
  expect(sentStatusLabel({ ...base, state: "reply", replies: 1 })).toBe(
    "답장 1",
  );
  expect(sentStatusLabel({ ...base, state: "reply", replies: 3 })).toBe(
    "답장 3",
  );
  expect(sentStatusLabel({ ...base, state: "confirmed", replies: 0 })).toBe(
    "확인함",
  );
  expect(
    sentStatusLabel({
      ...base,
      request: { id: "r2", firstManuscript: true } as never,
      state: "changes",
      replies: 0,
    }),
  ).toBe("수정 의견 있음");
});

it("할 일 옆 창은 숫자 없는 모두·할 일·피드백 탭과 하단 '할 일 전체 보기'를 보여 주고 빈 상태를 구분한다", () => {
  workspace.current = {
    data: {
      ...emptyWorkspace(),
      researches: [research],
      tasks: [],
      feedback: [],
    },
    user: { id: "me", email: "me@example.com", name: "나" },
    save: vi.fn(),
    remove: vi.fn(),
  };
  const router = createMemoryRouter([
    {
      path: "*",
      element: (
        <ThemeProvider>
          <TasksPanel researchId="research" onClose={() => {}} />
        </ThemeProvider>
      ),
    },
  ]);
  render(<RouterProvider router={router} />);
  expect(screen.getAllByRole("tab").map((el) => el.textContent)).toEqual([
    "모두",
    "할 일",
    "피드백",
  ]);
  expect(screen.getByText("남은 할 일이 없어요.")).toBeTruthy();
  expect(
    screen.getByRole("link", { name: "할 일 전체 보기" }).getAttribute("href"),
  ).toBe("/r/research/tasks");
  fireEvent.click(screen.getByRole("tab", { name: "피드백" }));
  expect(screen.getByText("남은 피드백이 없어요.")).toBeTruthy();
});
