// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { FeatureTour } from "../src/components/onboarding/FeatureTour";
import {
  TOUR_FEATURES,
  TOUR_SCENE_MS,
  nextTourIndex,
  swipeDirection,
} from "../src/lib/feature-tour";
import { isIntroSeen, markIntroSeen, shouldShowIntro } from "../src/lib/intro";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const total = TOUR_FEATURES.length;
const eyebrow = (n: number) => `주요 기능 ${n} / ${total}`;

function renderTour(props: Partial<Parameters<typeof FeatureTour>[0]> = {}) {
  const done = vi.fn();
  render(
    <MemoryRouter>
      <FeatureTour onDone={done} {...props} />
    </MemoryRouter>,
  );
  return done;
}

describe("주요 기능 둘러보기를 보여 줄지", () => {
  it("연구가 없고 이 브라우저에서 아직 보지 않았으면 저절로 보여 준다", () => {
    const base = { hasResearches: false, seen: false, forced: false };
    expect(shouldShowIntro(base)).toBe(true);
    expect(shouldShowIntro({ ...base, seen: true })).toBe(false);
    expect(shouldShowIntro({ ...base, hasResearches: true })).toBe(false);
    expect(shouldShowIntro({ ...base, loadFailed: true })).toBe(false);
    expect(shouldShowIntro({ ...base, loadFailed: true, forced: true })).toBe(
      true,
    );
  });

  it("?intro=1로 들어오면 이미 봤어도 다시 보여 준다", () => {
    expect(
      shouldShowIntro({ hasResearches: true, seen: true, forced: true }),
    ).toBe(true);
  });

  it("봤다는 기록을 이 브라우저에 남긴다", () => {
    expect(isIntroSeen()).toBe(false);
    markIntroSeen();
    expect(isIntroSeen()).toBe(true);
  });
});

describe("둘러보기 순서와 밀기", () => {
  it("주요 기능 여섯 가지를 차례로 보여 주고 마지막에서 멈춘다", () => {
    expect(TOUR_FEATURES.map((feature) => feature.id)).toEqual([
      "meeting",
      "feedback",
      "tasks",
      "manuscript",
      "review",
      "schedule",
    ]);
    expect(nextTourIndex(0)).toBe(1);
    expect(nextTourIndex(total - 1)).toBeNull();
  });

  it("옆으로 충분히 밀었을 때만 넘긴다", () => {
    expect(swipeDirection(-120, 10)).toBe(1);
    expect(swipeDirection(120, 10)).toBe(-1);
    // 짧게 밀거나 위아래로 밀면(화면 내리기) 넘기지 않아요.
    expect(swipeDirection(-20, 0)).toBe(0);
    expect(swipeDirection(-80, 120)).toBe(0);
  });
});

describe("주요 기능 둘러보기 화면", () => {
  it("다음을 눌러 끝까지 보고 첫 연구 만들기로 넘어간다", () => {
    const done = renderTour();
    expect(screen.getByText(eyebrow(1))).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: TOUR_FEATURES[0].title }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "다음" }));
    const second = screen.getByRole("heading", {
      name: TOUR_FEATURES[1].title,
    });
    // 사람이 넘기면 새 제목으로 초점이 옮겨 가요.
    expect(document.activeElement).toBe(second);

    for (let n = 2; n < total; n += 1)
      fireEvent.click(screen.getByRole("button", { name: "다음" }));
    expect(screen.getByText(eyebrow(total))).toBeTruthy();
    expect(screen.queryByRole("button", { name: "소개 건너뛰기" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "첫 연구 만들기" }));
    expect(done).toHaveBeenCalledTimes(1);
  });

  it("어느 장면에서든 건너뛸 수 있다", () => {
    const done = renderTour();
    fireEvent.click(screen.getByRole("button", { name: "다음" }));
    fireEvent.click(screen.getByRole("button", { name: "소개 건너뛰기" }));
    expect(done).toHaveBeenCalledTimes(1);
  });

  it("위 진행 막대와 ←/→ 키로 원하는 장면으로 옮긴다", () => {
    renderTour();
    const segments = screen.getAllByRole("button", { name: /^\d \/ 6\./ });
    expect(segments).toHaveLength(total);
    fireEvent.click(screen.getByRole("button", { name: "4 / 6. 원고" }));
    expect(screen.getByText(eyebrow(4))).toBeTruthy();
    expect(
      screen
        .getByRole("button", { name: "4 / 6. 원고" })
        .getAttribute("aria-current"),
    ).toBe("step");

    const heading = screen.getByRole("heading", {
      name: TOUR_FEATURES[3].title,
    });
    fireEvent.keyDown(heading, { key: "ArrowLeft" });
    expect(screen.getByText(eyebrow(3))).toBeTruthy();
    fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
    fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
    expect(screen.getByText(eyebrow(5))).toBeTruthy();
  });

  it("예시 화면을 옆으로 밀어 넘긴다", () => {
    const { container } = render(
      <MemoryRouter>
        <FeatureTour onDone={() => {}} />
      </MemoryRouter>,
    );
    const stage = container.querySelector(".ft-stage")!;
    fireEvent.pointerDown(stage, { clientX: 300, clientY: 100 });
    fireEvent.pointerUp(stage, { clientX: 100, clientY: 110 });
    expect(screen.getByText(eyebrow(2))).toBeTruthy();
    fireEvent.pointerDown(stage, { clientX: 100, clientY: 100 });
    fireEvent.pointerUp(stage, { clientX: 300, clientY: 100 });
    expect(screen.getByText(eyebrow(1))).toBeTruthy();
  });

  it("할 일 장면에서는 체크 칸을 직접 눌러 볼 수 있다", () => {
    renderTour();
    fireEvent.click(screen.getByRole("button", { name: "3 / 6. 할 일" }));
    const box = screen.getByRole("checkbox", {
      name: "선행연구 표에 출처 적기",
    });
    expect(box.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(box);
    expect(box.getAttribute("aria-checked")).toBe("true");
  });

  it("초점이 어디에 있든 ←/→로 옮기고, 보조 키와 함께면 브라우저에 맡긴다", () => {
    renderTour();
    fireEvent.keyDown(document.body, { key: "ArrowRight" });
    expect(screen.getByText(eyebrow(2))).toBeTruthy();
    fireEvent.keyDown(document.body, { key: "ArrowLeft", metaKey: true });
    fireEvent.keyDown(document.body, { key: "ArrowLeft", altKey: true });
    expect(screen.getByText(eyebrow(2))).toBeTruthy();
  });

  it("마우스로 끈 것은 장면을 넘기지 않는다", () => {
    const { container } = render(
      <MemoryRouter>
        <FeatureTour onDone={() => {}} />
      </MemoryRouter>,
    );
    const stage = container.querySelector(".ft-stage")!;
    fireEvent.pointerDown(stage, {
      clientX: 300,
      clientY: 100,
      pointerType: "mouse",
    });
    fireEvent.pointerUp(stage, {
      clientX: 100,
      clientY: 100,
      pointerType: "mouse",
    });
    expect(screen.getByText(eyebrow(1))).toBeTruthy();
  });

  it("이미 연구가 있는 사람이 다시 보면 마지막 단추가 새 연구 만들기다", () => {
    renderTour({ canLeave: true });
    fireEvent.click(screen.getByRole("button", { name: "6 / 6. 시간 조율" }));
    expect(screen.getByRole("button", { name: "새 연구 만들기" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "첫 연구 만들기" })).toBeNull();
  });

  it("교수 검토 장면은 교수 결과 이름을 제품 용어 그대로 쓴다", () => {
    renderTour();
    fireEvent.click(screen.getByRole("button", { name: "5 / 6. 교수 검토" }));
    expect(screen.getByText("수정 내용 확인")).toBeTruthy();
    expect(screen.getByText("추가 수정 필요")).toBeTruthy();
  });

  it("이미 연구가 있으면 내 연구로 돌아가는 길을 둔다", () => {
    renderTour({ canLeave: true });
    expect(
      screen
        .getByRole("link", { name: "내 연구로 돌아가기" })
        .getAttribute("href"),
    ).toBe("/r");
  });

  it("저절로 넘어가다가 마지막 장면에서 멈춘다", () => {
    vi.useFakeTimers();
    try {
      renderTour();
      for (let n = 2; n <= total; n += 1) {
        act(() => vi.advanceTimersByTime(TOUR_SCENE_MS));
        expect(screen.getByText(eyebrow(n))).toBeTruthy();
      }
      // 저절로 넘어갈 때는 초점을 옮기지 않고 알림 줄로 읽어 줘요.
      expect(
        screen.getByText(
          `${total} / ${total}. ${TOUR_FEATURES[total - 1].title}`,
        ),
      ).toBeTruthy();
      act(() => vi.advanceTimersByTime(60_000));
      expect(screen.getByText(eyebrow(total))).toBeTruthy();
      expect(screen.queryByRole("button", { name: /자동 넘김/ })).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("저절로 넘어가도 단추에 있던 초점이 사라지지 않는다", () => {
    vi.useFakeTimers();
    try {
      renderTour();
      const next = screen.getByRole("button", { name: "다음" });
      next.focus();
      act(() => vi.advanceTimersByTime(TOUR_SCENE_MS));
      expect(screen.getByText(eyebrow(2))).toBeTruthy();
      expect(next.isConnected).toBe(true);
      expect(document.activeElement).toBe(next);
    } finally {
      vi.useRealTimers();
    }
  });

  it("자동 넘김을 멈추면 더 넘어가지 않고, 다시 켜면 이어 간다", () => {
    vi.useFakeTimers();
    try {
      renderTour();
      fireEvent.click(screen.getByRole("button", { name: "자동 넘김 멈추기" }));
      act(() => vi.advanceTimersByTime(60_000));
      expect(screen.getByText(eyebrow(1))).toBeTruthy();
      fireEvent.click(screen.getByRole("button", { name: "자동 넘김 켜기" }));
      act(() => vi.advanceTimersByTime(TOUR_SCENE_MS));
      expect(screen.getByText(eyebrow(2))).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it("예시 화면을 가리키는 동안은 멈추고, 벗어나면 다시 넘어간다", () => {
    vi.useFakeTimers();
    try {
      const { container } = render(
        <MemoryRouter>
          <FeatureTour onDone={() => {}} />
        </MemoryRouter>,
      );
      const stage = container.querySelector(".ft-stage")!;
      fireEvent.pointerEnter(stage);
      act(() => vi.advanceTimersByTime(60_000));
      expect(screen.getByText(eyebrow(1))).toBeTruthy();
      fireEvent.pointerLeave(stage);
      act(() => vi.advanceTimersByTime(TOUR_SCENE_MS));
      expect(screen.getByText(eyebrow(2))).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it("동작 줄이기 설정이면 저절로 넘기지 않는다", () => {
    vi.useFakeTimers();
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query.includes("reduce"),
      addEventListener() {},
      removeEventListener() {},
    }));
    try {
      renderTour();
      act(() => vi.advanceTimersByTime(60_000));
      expect(screen.getByText(eyebrow(1))).toBeTruthy();
      expect(
        screen.getByRole("button", { name: "자동 넘김 켜기" }),
      ).toBeTruthy();
    } finally {
      vi.unstubAllGlobals();
      vi.useRealTimers();
    }
  });
});
