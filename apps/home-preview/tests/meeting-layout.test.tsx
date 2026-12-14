// @vitest-environment jsdom
import { ThemeProvider } from "@montage-ui/core";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { RecordList } from "@/components/meetings/RecordList";
import { PrepareSide } from "@/components/meetings/RecordSide";
import { emptyWorkspace, type Meeting } from "@/lib/domain";

const store = vi.hoisted(() => ({ value: {} as unknown }));
vi.mock("@/lib/workspace", () => ({ useWorkspace: () => store.value }));
vi.mock("@/components/recording/RecordingProvider", () => ({
  useOptionalRecorder: () => null,
}));
afterEach(cleanup);

const stamp = "2026-12-14T00:00:00Z";
const current: Meeting = {
  id: "m",
  researchId: "r",
  title: "자료 분석 계획",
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
};
const earlier: Meeting = {
  ...current,
  id: "past",
  date: "2026-12-09",
  status: "recorded",
  title: "자료 정리",
  memo: "대학원생의 경험을 살펴본다.",
};
const other = {
  ...earlier,
  researchId: "other",
  id: "other",
  title: "다른 연구",
  date: "2026-12-10",
};
function mount(meetings: Meeting[], path = "/r/r/meetings/m") {
  store.value = {
    data: { ...emptyWorkspace(), meetings },
    user: { id: "student", name: "학생", email: "student@example.test" },
    save: vi.fn(),
    remove: vi.fn(),
  };
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ThemeProvider>
        <Routes>
          <Route
            path="/r/:researchId/meetings/:meetingId"
            element={
              <>
                <RecordList collapsible />
                <PrepareSide meeting={current} />
              </>
            }
          />
        </Routes>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

it("목록 접기와 복귀 시 현재 회차가 유지되고 날짜 링크만 키보드로 이동한다", () => {
  mount([current, earlier, other]);
  fireEvent.click(screen.getByRole("button", { name: "회차 목록 접기" }));
  const list = screen.getByRole("navigation", { name: "기록 목록" });
  const links = within(list).getAllByRole("link");
  expect(links).toHaveLength(2);
  expect(
    links
      .find((link) => link.getAttribute("aria-current") === "page")
      ?.getAttribute("href"),
  ).toBe("/r/r/meetings/m");
  links[0].focus();
  fireEvent.keyDown(links[0], { code: "KeyJ" });
  expect(document.activeElement).toBe(links[1]);
  fireEvent.click(screen.getByRole("button", { name: "회차 목록 펼치기" }));
  expect(list.hasAttribute("data-compact")).toBe(false);
  expect(within(list).getByText(current.title)).toBeTruthy();
});

it("지난 기록에서 다른 연구와 취소된 회차를 제외하고 펼친 상태를 전한다", () => {
  mount([
    current,
    earlier,
    other,
    { ...earlier, id: "cancel", date: "2026-12-11", status: "cancelled" },
  ]);
  const button = screen.getByRole("button", { name: /지난 기록에서/ });
  expect(button.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(button);
  const panel = document.getElementById(button.getAttribute("aria-controls")!)!;
  expect(panel.textContent).toContain(earlier.memo);
  expect(panel.textContent).not.toContain(other.title);
  expect(button.getAttribute("aria-expanded")).toBe("true");
  expect(within(panel).getByRole("link").getAttribute("href")).toBe(
    "/r/r/meetings/past",
  );
});

it("첫 미팅과 검색 결과에서는 불필요한 접기 동작을 만들지 않는다", () => {
  mount([current, other], "/r/r/meetings/m?q=자료");
  expect(
    screen.queryByRole("button", { name: /지난 기록에서|회차 목록 접기/ }),
  ).toBeNull();
});
