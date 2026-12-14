// @vitest-environment jsdom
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
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { HourStyleSwitch } from "@/components/HourStyleSwitch";
import { PanelSideSetting } from "@/pages/settings/PanelSideSetting";
import { setPanelSide } from "@/lib/panel-side";
import { saveHourPreference } from "@/lib/time-format";

const state = vi.hoisted(() => ({
  mode: "preview",
  persist: vi.fn(async () => true),
}));
vi.mock("@/lib/workspace", () => ({
  useWorkspace: () => ({ user: { preferences: {} }, mode: state.mode }),
}));
vi.mock("@/pages/settings/use-preferences", () => ({
  usePreferences: () => ({ persist: state.persist, busy: false, error: "" }),
}));

afterEach(() => {
  cleanup();
  setPanelSide(null);
  state.mode = "preview";
  state.persist.mockClear();
});

const option = (name: string) => screen.getByRole("radio", { name });

it("화면 테마는 시스템을 포함한 세 가지 중 하나만 선택된다", () => {
  render(
    <ThemeProvider>
      <ThemeSwitch compact />
    </ThemeProvider>,
  );
  const options = within(screen.getByRole("radiogroup", { name: "화면 테마" }));
  expect(options.getAllByRole("radio")).toHaveLength(3);
  for (const name of ["다크", "라이트", "시스템"]) {
    fireEvent.click(option(name));
    expect(options.getByRole("radio", { checked: true })).toBe(option(name));
  }
});

it("미리보기에서 왼쪽 그림을 누르면 위치만 바뀌고 계정에는 쓰지 않는다", () => {
  render(<PanelSideSetting />);
  expect(option("오른쪽").getAttribute("aria-checked")).toBe("true");
  fireEvent.click(option("왼쪽").querySelector("svg")!);
  expect(option("왼쪽").getAttribute("aria-checked")).toBe("true");
  expect(state.persist).not.toHaveBeenCalled();
});

it("계정 저장에 실패하면 기존 사이드 창 위치로 돌아온다", async () => {
  state.mode = "connected";
  state.persist.mockResolvedValueOnce(false);
  render(<PanelSideSetting />);
  fireEvent.click(option("왼쪽"));
  await waitFor(() =>
    expect(option("오른쪽").getAttribute("aria-checked")).toBe("true"),
  );
  expect(state.persist).toHaveBeenCalledTimes(1);
});

it("시각 표기를 바꾸면 하나의 미팅 예시에 바로 반영된다", () => {
  saveHourPreference("24h");
  render(<HourStyleSwitch />);
  expect(screen.getByRole("status").textContent).toContain("14:30");
  fireEvent.click(option("12시간제"));
  expect(screen.getByRole("status").textContent).toContain("오후 2:30");
  fireEvent.click(option("24시간제"));
  expect(screen.getByRole("status").textContent).toContain("14:30");
});
