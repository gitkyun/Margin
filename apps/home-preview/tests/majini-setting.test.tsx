// @vitest-environment jsdom
// D-PRD-30 · 검수 #271 D2·D6: 캐릭터 색 저장 흐름.
// 저장이 겹치면 순서대로 보내 앞 저장을 덮지 않고, 실패하면 그사이 고른 색은 건드리지 않으며,
// 계정 설정을 불러오기 전에는 고를 수 없다.
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { MajiniSetting } from "@/pages/settings/MajiniSetting";
import { usePreferences } from "@/pages/settings/use-preferences";
import { getMajiniColor, resetMajiniColorForTest } from "@/lib/majini-color";

const state = vi.hoisted(() => ({
  mode: "connected",
  updates: [] as { data: { preferences: Record<string, unknown> } }[],
  finish: [] as ((value: { error: null }) => void)[],
}));

vi.mock("@/lib/workspace", () => ({
  useWorkspace: () => ({ mode: state.mode, user: { preferences: {} } }),
}));

vi.mock("@/lib/supabase", () => ({
  assertConnected: () => ({
    auth: {
      getUser: async () => ({
        data: { user: { user_metadata: { preferences: { agentName: "옛 이름" } } } },
        error: null,
      }),
      updateUser: (arg: { data: { preferences: Record<string, unknown> } }) => {
        state.updates.push(arg);
        return new Promise((resolve) => state.finish.push(resolve));
      },
    },
  }),
  friendlyError: (e: unknown) => String(e),
}));

afterEach(() => {
  cleanup();
  resetMajiniColorForTest();
  state.mode = "connected";
  state.updates = [];
  state.finish = [];
});

describe("usePreferences", () => {
  it("저장이 겹치면 앞 저장이 끝난 값 위에 다음 조각을 덮어 보낸다", async () => {
    const { result } = renderHook(() => usePreferences());
    await vi.waitFor(() => expect(result.current.loaded).toBe(true));
    let first!: Promise<boolean>;
    let second!: Promise<boolean>;
    act(() => {
      first = result.current.persist({ agentName: "새 이름" });
      second = result.current.persist({ majiniColor: "mint" });
    });
    await vi.waitFor(() => expect(state.updates).toHaveLength(1));
    expect(result.current.busy).toBe(true);
    await act(async () => {
      state.finish[0]({ error: null });
      await first;
    });
    await vi.waitFor(() => expect(state.updates).toHaveLength(2));
    expect(state.updates[1].data.preferences).toEqual({
      agentName: "새 이름",
      majiniColor: "mint",
    });
    await act(async () => {
      state.finish[1]({ error: null });
      await second;
    });
    expect(result.current.busy).toBe(false);
  });
});

describe("MajiniSetting", () => {
  type Prefs = Parameters<typeof MajiniSetting>[0]["preferences"];
  const preferences = (over: Partial<Prefs> = {}): Prefs =>
    ({
      prefs: {},
      setPrefs: vi.fn(),
      persist: vi.fn(async () => true),
      busy: false,
      error: "",
      setError: vi.fn(),
      loaded: true,
      ...over,
    }) as Prefs;
  const option = (name: string) => screen.getByRole("radio", { name });

  it("계정 설정을 불러오기 전에는 고를 수 없고, 그렇다고 알린다", () => {
    const prefs = preferences({ loaded: false });
    render(<MajiniSetting preferences={prefs} />);
    fireEvent.click(option("민트"));
    expect(getMajiniColor()).toBe("blue");
    expect(prefs.persist).not.toHaveBeenCalled();
    expect(screen.getByText("계정 설정을 불러오면 고를 수 있어요.")).toBeTruthy();
  });

  it("저장에 실패해도 그사이 다른 색을 골랐으면 그 색을 그대로 둔다", async () => {
    const results: ((ok: boolean) => void)[] = [];
    const prefs = preferences({
      persist: vi.fn(() => new Promise<boolean>((resolve) => results.push(resolve))),
    });
    render(<MajiniSetting preferences={prefs} />);
    fireEvent.click(option("민트"));
    fireEvent.click(option("라임"));
    expect(getMajiniColor()).toBe("lime");
    await act(async () => results[0](false));
    expect(getMajiniColor()).toBe("lime");
    await act(async () => results[1](true));
    expect(getMajiniColor()).toBe("lime");
  });

  it("고른 색 저장이 실패하면 마지막으로 저장된 색으로 돌아간다", async () => {
    const prefs = preferences({
      prefs: { majiniColor: "sky" },
      persist: vi.fn(async () => false),
    });
    render(<MajiniSetting preferences={prefs} />);
    fireEvent.click(option("살구"));
    await act(async () => {});
    expect(getMajiniColor()).toBe("sky");
  });
});
