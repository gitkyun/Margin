// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { buildDemo, previewUser } from "../src/lib/demo";
import { emptyWorkspace } from "../src/lib/domain";
import { NavigationGuardProvider } from "../src/lib/navigation-guard";
import { DEFAULT_DESIGN, DESIGN_IDS, isDesignId } from "../src/variants/config";
import { monthCells, sameDayIn, shiftMonth, weekStart } from "../src/variants/dates";
import { project, rubberband, VelocityTracker } from "../src/variants/motion";

const state = vi.hoisted(() => ({ workspace: null as unknown }));
vi.mock("../src/lib/workspace", () => ({
  useWorkspace: () => state.workspace,
  useOptionalWorkspace: () => state.workspace,
}));

beforeAll(() => {
  Object.defineProperty(window, "matchMedia", {
    value: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
  });
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView = () => {};
  Element.prototype.scrollTo = () => {};
});
beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/r");
  vi.resetModules();
});
afterEach(cleanup);

describe("시안 고르기", () => {
  it("기본값은 정해진 네 벌 가운데 하나다", () => {
    expect(DESIGN_IDS).toContain(DEFAULT_DESIGN);
    expect(isDesignId("toString")).toBe(false);
    expect(isDesignId(null)).toBe(false);
  });

  it("주소로 고르면 주소는 지우고 선택은 남긴다", async () => {
    window.history.replaceState(null, "", "/r?design=clear&panel=tasks");
    const store = await import("../src/variants/store");
    store.installDesign();
    expect(document.documentElement.dataset.design).toBe("clear");
    expect(window.location.search).toBe("?panel=tasks");
    expect(localStorage.getItem("margin-design")).toBe("clear");
    expect(store.isComparing()).toBe(true);
  });

  it("없는 시안 이름은 무시하고 기본값을 보여 준다", async () => {
    window.history.replaceState(null, "", "/r?design=nope");
    localStorage.setItem("margin-design", "지워진 시안");
    const store = await import("../src/variants/store");
    store.installDesign();
    expect(document.documentElement.dataset.design).toBe(DEFAULT_DESIGN);
    expect(window.location.search).toBe("");
  });

  it("저장소를 막은 브라우저에서도 바뀐다", async () => {
    const blocked = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("차단");
    });
    const store = await import("../src/variants/store");
    store.installDesign();
    store.setDesign("desk");
    expect(document.documentElement.dataset.design).toBe("desk");
    blocked.mockRestore();
  });

  it("set-design이 찾는 줄이 설정 파일에 하나만 있다", () => {
    const source = readFileSync("src/variants/config.ts", "utf8");
    expect(source.match(/^export const DEFAULT_DESIGN: DesignId = "[a-z]+";$/gm)).toHaveLength(1);
  });
});

describe("달력 계산", () => {
  it("달 칸은 일요일에 시작해 주 단위로 채운다", () => {
    const cells = monthCells("2026-12");
    expect(cells[0]).toBe("2026-11-29");
    expect(cells.at(-1)).toBe("2027-01-02");
    expect(cells.length % 7).toBe(0);
    // 일요일에 시작해 28일로 끝나는 달은 네 줄이면 된다.
    expect(monthCells("2026-02")).toHaveLength(28);
  });

  it("해를 넘겨 옮기고, 없는 날짜는 그 달 마지막 날로 맞춘다", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(sameDayIn("2027-02", "2027-01-31")).toBe("2027-02-28");
    expect(weekStart("2026-12-18")).toBe("2026-12-13");
  });
});

describe("움직임 계산", () => {
  it("빨리 던질수록 멀리 가고, 방향을 지킨다", () => {
    expect(project(0)).toBe(0);
    expect(project(1000)).toBeGreaterThan(project(500));
    expect(project(-1000)).toBeLessThan(0);
  });

  it("끝을 넘겨 끌면 덜 따라오고 칸 크기를 넘지 않는다", () => {
    expect(rubberband(100, 400)).toBeLessThan(100);
    expect(rubberband(100_000, 400)).toBeLessThan(400);
    expect(rubberband(-100, 400)).toBe(-rubberband(100, 400));
    expect(rubberband(100, 0)).toBe(0);
  });

  it("잡은 채 멈췄다 놓으면 속도를 0으로 본다", () => {
    const tracker = new VelocityTracker();
    tracker.add(0, 0);
    tracker.add(50, 50);
    expect(tracker.get(50)).toBe(1000);
    expect(tracker.get(200)).toBe(0);
  });
});

/** 세 시안의 홈과 달력. 같은 데이터에서 같은 핵심 정보가 빠지지 않는지 봅니다. */
const SCREENS = {
  calm: [() => import("../src/variants/calm/CalmHome").then((m) => m.CalmHome), () => import("../src/variants/calm/CalmCalendar").then((m) => m.CalmCalendar)],
  clear: [() => import("../src/variants/clear/ClearHome").then((m) => m.ClearHome), () => import("../src/variants/clear/ClearCalendar").then((m) => m.ClearCalendar)],
  desk: [() => import("../src/variants/desk/DeskHome").then((m) => m.DeskHome), () => import("../src/variants/desk/DeskCalendar").then((m) => m.DeskCalendar)],
} as const;

function workspace(data: unknown) {
  return {
    data,
    user: previewUser,
    mode: "preview",
    loading: false,
    save: vi.fn(),
    refresh: vi.fn(),
    saveResearch: vi.fn(),
    upload: vi.fn(),
    runAI: vi.fn(),
  };
}

function show(Screen: React.ComponentType, researchId: string) {
  const router = createMemoryRouter(
    [{ path: "/r/:researchId/*", element: <NavigationGuardProvider><Screen /></NavigationGuardProvider> }],
    { initialEntries: [`/r/${researchId}`] },
  );
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

describe.each(Object.entries(SCREENS))("시안 %s", (_id, [home, calendar]) => {
  it("홈에 다음 미팅과 할 일이 보인다", async () => {
    const data = buildDemo();
    state.workspace = workspace(data);
    show(await home(), data.researches[0].id);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getAllByText("선행연구 비교 기준 정리").length).toBeGreaterThan(0);
    expect(screen.getAllByRole("checkbox").length).toBeGreaterThan(0);
  });

  it("기록이 없는 연구에서도 홈과 달력이 열린다", async () => {
    const now = new Date().toISOString();
    const research = { id: "r1", name: "빈 연구", ownerId: previewUser.id, description: "", createdAt: now, updatedAt: now };
    state.workspace = workspace({ ...emptyWorkspace(), researches: [research] });
    show(await home(), "r1");
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(document.body.textContent).not.toMatch(/NaN|undefined|null/);
    cleanup();
    show(await calendar(), "r1");
    expect(document.body.textContent).not.toMatch(/NaN|undefined|null/);
  });
});
