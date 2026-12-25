// @vitest-environment jsdom
import { createElement as h } from "react";
import { ThemeProvider } from "@montage-ui/core";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { phaseTitles, type BaseRecord } from "../src/lib/domain";
import { OnboardingPage } from "../src/pages/OnboardingPage";
import {
  onboardingLeadLabel,
  onboardingMeeting,
  startChecklist,
  type ChecklistData,
} from "../src/lib/onboarding";

const mocks = vi.hoisted(() => ({
  save: vi.fn(),
  saveResearch: vi.fn(),
  error: vi.fn(),
  researches: [] as { id: string }[],
  loading: false,
  loadError: null as string | null,
  loaded: undefined as boolean | undefined,
}));
vi.mock("@/lib/workspace", () => ({
  useWorkspace: () => ({
    data: { researches: mocks.researches },
    user: { id: "onboarding-user" },
    save: mocks.save,
    saveResearch: mocks.saveResearch,
    loading: mocks.loading,
    error: mocks.loadError,
    loaded: mocks.loaded,
  }),
}));
vi.mock("sonner", () => ({ toast: { error: mocks.error } }));
vi.mock("@/lib/expand-home", () => ({
  expandIntoHome: (navigate: () => void) => navigate(),
}));
vi.mock("@/components/onboarding/HomePreview", () => ({
  HomePreview: () => null,
}));
vi.mock("@/components/StartGlow", () => ({
  StartGlow: ({ children }: { children: unknown }) => children,
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  mocks.researches.length = 0;
  mocks.loading = false;
  mocks.loadError = null;
  mocks.loaded = undefined;
  localStorage.clear();
});

function onboardingTree(path = "/r/new") {
  return h(ThemeProvider, null,
      h(MemoryRouter, { initialEntries: [path] },
        h(Routes, null,
          h(Route, { path: "/r/new", element: h(OnboardingPage) }),
          h(Route, { path: "/r/:id", element: h("div", null, "연구 홈") }),
        ),
      ),
    );
}

function renderOnboarding(path = "/r/new") {
  return render(onboardingTree(path));
}

describe("처음 시작할 때 주요 기능 둘러보기(D-PRD-28)", () => {
  it("연구가 없는 사람에게 한 번 보여 주고, 건너뛰면 연구 만들기 질문으로 간다", () => {
    renderOnboarding();
    expect(screen.getByRole("heading", { name: "미팅을 녹음하면 받아쓴 글이 남아요" })).toBeTruthy();
    expect(screen.queryByRole("textbox", { name: /연구 이름/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "소개 건너뛰기" }));
    expect(screen.getByRole("textbox", { name: /연구 이름/ })).toBeTruthy();
    expect(localStorage.getItem("margin-intro-seen")).toBe("true");
    cleanup();
    // 같은 브라우저에서 다시 오면 바로 질문부터 봐요.
    renderOnboarding();
    expect(screen.getByRole("textbox", { name: /연구 이름/ })).toBeTruthy();
  });

  it("연구 목록을 읽는 동안에는 정하지 않고, 다 읽은 뒤 연구가 있으면 보여 주지 않는다", () => {
    mocks.loading = true;
    const view = renderOnboarding();
    expect(screen.queryByText("주요 기능 1 / 6")).toBeNull();
    expect(screen.queryByRole("textbox", { name: /연구 이름/ })).toBeNull();
    mocks.loading = false;
    mocks.researches.push({ id: "r1" });
    view.rerender(onboardingTree());
    expect(screen.queryByText("주요 기능 1 / 6")).toBeNull();
    expect(screen.getByRole("textbox", { name: /연구 이름/ })).toBeTruthy();
  });

  it("연결이 끊겨 불러오기가 대기 중이면 정하지 않고, 목록이 오면 그때 정한다", () => {
    // 대기 중: 읽는 중도 아니고 오류도 없지만, 실제 목록은 아직 받지 못함.
    mocks.loaded = false;
    const view = renderOnboarding();
    expect(screen.queryByText("주요 기능 1 / 6")).toBeNull();
    expect(screen.queryByRole("textbox", { name: /연구 이름/ })).toBeNull();
    mocks.loaded = true;
    mocks.researches.push({ id: "r1" });
    view.rerender(onboardingTree());
    expect(screen.queryByText("주요 기능 1 / 6")).toBeNull();
    expect(screen.getByRole("textbox", { name: /연구 이름/ })).toBeTruthy();
  });

  it("연구 목록을 불러오지 못했으면 빈 목록이어도 저절로 보여 주지 않는다", () => {
    mocks.loadError = "연결이 불안정해요";
    renderOnboarding();
    expect(screen.queryByText("주요 기능 1 / 6")).toBeNull();
    expect(screen.getByRole("textbox", { name: /연구 이름/ })).toBeTruthy();
  });

  it("불러오지 못했어도 사용 안내에서 다시 보기로 오면 보여 준다", () => {
    mocks.loadError = "연결이 불안정해요";
    renderOnboarding("/r/new?intro=1");
    expect(screen.getByText("주요 기능 1 / 6")).toBeTruthy();
  });

  it("연구 목록을 다 읽었는데 연구가 없으면 그때 보여 준다", () => {
    mocks.loading = true;
    const view = renderOnboarding();
    mocks.loading = false;
    view.rerender(onboardingTree());
    expect(screen.getByText("주요 기능 1 / 6")).toBeTruthy();
  });

  it("이미 연구가 있으면 저절로 보여 주지 않고, 사용 안내에서 다시 볼 수 있다", () => {
    mocks.researches.push({ id: "r1" });
    renderOnboarding();
    expect(screen.getByRole("textbox", { name: /연구 이름/ })).toBeTruthy();
    cleanup();
    renderOnboarding("/r/new?intro=1");
    expect(screen.getByRole("link", { name: "내 연구로 돌아가기" })).toBeTruthy();
    expect(screen.getByText("주요 기능 1 / 6")).toBeTruthy();
  });
});

it("retries the same phase and first meeting when their save responses are lost", async () => {
  const persisted = new Map<string, BaseRecord>();
  const failedKinds = new Set(["phases", "meetings"]);
  mocks.saveResearch.mockImplementation(async (research) => research);
  mocks.save.mockImplementation(async (kind: string, value: BaseRecord) => {
    persisted.set(value.id, value);
    if (failedKinds.delete(kind)) throw new Error("저장 응답 끊김");
    return value;
  });

  // 주요 기능 둘러보기는 따로 확인해요(아래). 여기서는 이미 본 사람으로 바로 질문부터 봐요.
  localStorage.setItem("margin-intro-seen", "true");
  renderOnboarding();
  fireEvent.change(screen.getByRole("textbox", { name: /연구 이름/ }), {
    target: { value: "다시 시도하는 연구" },
  });
  fireEvent.click(screen.getByRole("button", { name: phaseTitles[0] }));
  fireEvent.click(screen.getByRole("button", { name: "다음" }));
  fireEvent.click(screen.getByRole("radio", { name: "방금 미팅을 마쳤어요" }));
  const finish = () => fireEvent.click(screen.getByRole("button", { name: "연구 시작하기" }));
  finish();
  await waitFor(() => expect(mocks.error).toHaveBeenCalledTimes(1));
  finish();
  await waitFor(() => expect(mocks.error).toHaveBeenCalledTimes(2));
  finish();
  await screen.findByText("연구 홈");

  const phases = mocks.save.mock.calls.filter(([kind]) => kind === "phases");
  const meetings = mocks.save.mock.calls.filter(([kind]) => kind === "meetings");
  expect(phases).toHaveLength(phaseTitles.length + 1);
  expect(phases[0][1]).toEqual(phases[1][1]);
  expect(meetings).toHaveLength(2);
  expect(meetings[0][1]).toEqual(meetings[1][1]);
  expect(persisted.size).toBe(phaseTitles.length + 1);
  expect(mocks.saveResearch).toHaveBeenCalledTimes(1);
});

it("does not jump into the new research when the user leaves while it is saving", async () => {
  mocks.researches.push({ id: "earlier-research" });
  let finishResearch: () => void = () => {};
  mocks.saveResearch.mockImplementation(
    (research) => new Promise((resolve) => { finishResearch = () => resolve(research); }),
  );
  mocks.save.mockImplementation(async (_kind: string, value: BaseRecord) => value);

  render(
    h(ThemeProvider, null,
      h(MemoryRouter, { initialEntries: ["/r/new"] },
        h(Routes, null,
          h(Route, { path: "/r/new", element: h(OnboardingPage) }),
          h(Route, { path: "/r", element: h("div", null, "내 연구 목록") }),
          h(Route, { path: "/r/:id", element: h("div", null, "연구 홈") }),
        ),
      ),
    ),
  );
  fireEvent.change(screen.getByRole("textbox", { name: /연구 이름/ }), {
    target: { value: "저장 중에 나간 연구" },
  });
  fireEvent.click(screen.getByRole("button", { name: phaseTitles[0] }));
  fireEvent.click(screen.getByRole("button", { name: "다음" }));
  fireEvent.click(screen.getByRole("button", { name: "연구 시작하기" }));
  await waitFor(() => expect(mocks.saveResearch).toHaveBeenCalledTimes(1));
  fireEvent.click(screen.getByRole("link", { name: "내 연구로 돌아가기" }));
  await screen.findByText("내 연구 목록");

  finishResearch();
  // 저장은 끝까지 마쳐요(단계 기록까지). 다만 화면은 사용자가 고른 내 연구 목록에 남습니다.
  await waitFor(() =>
    expect(mocks.save.mock.calls.filter(([kind]) => kind === "phases")).toHaveLength(phaseTitles.length),
  );
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(screen.getByText("내 연구 목록")).toBeTruthy();
  expect(screen.queryByText("연구 홈")).toBeNull();
});

const TODAY = "2026-11-10";
const empty: ChecklistData = {
  meetings: [],
  recordings: [],
  feedback: [],
  tasks: [],
  documents: [],
  materials: [],
};
const rec = (patch: Record<string, unknown>) =>
  ({ id: "x", researchId: "r1", ...patch }) as never;

describe("onboardingMeeting", () => {
  it("keeps the chosen date and time", () => {
    expect(
      onboardingMeeting(
        { kind: "dated", date: "2026-11-13", time: "14:00" },
        TODAY,
      ),
    ).toEqual({ title: "지도 미팅", date: "2026-11-13", time: "14:00" });
  });
  it("drops the time when no date was chosen and treats it as undated", () => {
    expect(
      onboardingMeeting({ kind: "dated", date: "", time: "14:00" }, TODAY),
    ).toEqual({ title: "지도 미팅", date: null, time: null });
    expect(onboardingMeeting({ kind: "undated" }, TODAY)).toEqual({
      title: "지도 미팅",
      date: null,
      time: null,
    });
  });
  it("uses today and the current time for a meeting that just finished", () => {
    expect(onboardingMeeting({ kind: "just_finished" }, TODAY)).toEqual({
      title: "지도 미팅",
      date: TODAY,
      time: null,
    });
    // 지금 시각으로 남겨 홈에서 '지난 미팅 기록 남기기'가 되게 합니다(IA v2 03 §3).
    expect(
      onboardingMeeting({ kind: "just_finished" }, TODAY, "15:20"),
    ).toEqual({ title: "지도 미팅", date: TODAY, time: "15:20" });
  });
  it("creates nothing when the question is skipped or unanswered", () => {
    expect(onboardingMeeting({ kind: "skip" }, TODAY)).toBeNull();
    expect(onboardingMeeting(null, TODAY)).toBeNull();
  });
});

describe("onboardingLeadLabel", () => {
  it("matches the home lead action for each answer", () => {
    expect(
      onboardingLeadLabel(
        { kind: "dated", date: "2026-11-13", time: "" },
        TODAY,
      ),
    ).toBe("미팅 준비하기");
    expect(
      onboardingLeadLabel({ kind: "dated", date: TODAY, time: "" }, TODAY),
    ).toBe("녹음 시작");
    expect(onboardingLeadLabel({ kind: "just_finished" }, TODAY)).toBe(
      "지난 미팅 기록 남기기",
    );
    // 날짜가 없으면 홈 카드의 단추도 '날짜 정하기'입니다.
    expect(onboardingLeadLabel({ kind: "undated" }, TODAY)).toBe("날짜 정하기");
    expect(onboardingLeadLabel({ kind: "skip" }, TODAY)).toBe("다음 미팅 잡기");
  });
});

describe("startChecklist", () => {
  it("starts with four open items for an empty research", () => {
    const items = startChecklist(empty, "r1");
    expect(items.map((item) => item.key)).toEqual([
      "record",
      "feedback",
      "task",
      "material",
    ]);
    expect(items.every((item) => !item.done)).toBe(true);
    expect(items[0].href).toBe("/r/r1/meetings?new=1&intent=record");
  });

  it("counts a meeting record only when it has a memo or a recording", () => {
    const blank = rec({ id: "m1", memo: "  ", status: "preparing" });
    expect(
      startChecklist({ ...empty, meetings: [blank] }, "r1")[0],
    ).toMatchObject({
      done: false,
      href: "/r/r1/meetings/m1?tab=record#meeting-recording",
    });
    expect(
      startChecklist(
        { ...empty, meetings: [rec({ id: "m1", memo: "비교 기준 보완" })] },
        "r1",
      )[0].done,
    ).toBe(true);
    expect(
      startChecklist(
        { ...empty, meetings: [blank], recordings: [rec({ meetingId: "m1" })] },
        "r1",
      )[0].done,
    ).toBe(true);
  });

  it("derives the other items from existing records and ignores other researches and the trash", () => {
    const items = startChecklist(
      {
        ...empty,
        feedback: [rec({})],
        tasks: [rec({ archivedAt: "2026-11-09T00:00:00Z" })],
        documents: [rec({ researchId: "other" })],
        materials: [rec({})],
      },
      "r1",
    );
    expect(items.map((item) => item.done)).toEqual([false, true, false, true]);
  });
});
