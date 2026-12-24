// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import {
  canPushWidePanel,
  clampWideWidth,
  maxWideWidth,
  widePanelWidthLimit,
  wideWidth,
} from "@/lib/panel-mode";
import { clampPanelWidth } from "@/components/margin-panel/PanelResizer";
import { contextualRailItems, contextualRailTab } from "@/lib/side-panel";
import { shellSurfaceForPath } from "@/components/shell/shell-menus";

describe("옆 창 너비", () => {
  it("기본 폭에서 더 좁혀도 오히려 넓어지지 않고 저장된 폭은 유지한다", () => {
    expect(clampPanelWidth(304 - 16)).toBe(304);
    expect(clampPanelWidth(304)).toBe(304);
    expect(clampPanelWidth(312)).toBe(312);
    expect(clampPanelWidth(654)).toBe(640);
  });

  it.each([
    [1440, 740],
    [1280, 580],
    [1200, 500],
  ])(
    "%ipx에서 본문 640px을 남기고 옆 창을 최대 %ipx까지 민다",
    (viewport, maximum) => {
      expect(maxWideWidth(viewport)).toBe(maximum);
      expect(canPushWidePanel(viewport)).toBe(true);
      expect(widePanelWidthLimit(viewport)).toBe(maximum);
    },
  );

  it("화면 또는 본문이 좁으면 레일을 제외한 공간에 겹쳐 뜬다", () => {
    expect(canPushWidePanel(1100)).toBe(false);
    expect(widePanelWidthLimit(1100)).toBe(1040);
    expect(canPushWidePanel(1200, 121)).toBe(false);
    expect(widePanelWidthLimit(1200, 121)).toBe(1079);
  });

  it("넓게 기억값을 표시할 수 있는 폭으로 제한한다", () => {
    expect(clampWideWidth(312, 580)).toBe(440);
    expect(clampWideWidth(560, 580)).toBe(560);
    expect(clampWideWidth(740, 580)).toBe(580);
  });

  it("'넓게 보기'는 지금 폭보다 넓어지는 폭만 고르고, 더 넓힐 자리가 없으면 고르지 않는다", () => {
    // 기본 304 → 440, 처음부터 440인 글·자료 보기와 큰 화면 → 640
    expect(wideWidth(304, null, 740)).toBe(440);
    expect(wideWidth(440, null, 740)).toBe(640);
    // 끌어서 정한 폭은 지키되, 기본보다 좁으면 쓰지 않는다
    expect(wideWidth(304, 560, 740)).toBe(560);
    expect(wideWidth(440, 440, 740)).toBe(640);
    // 끌어서 500까지 넓혀 둔 창도 좁아지지 않는다
    expect(wideWidth(500, null, 740)).toBe(640);
    expect(wideWidth(640, null, 740)).toBe(740);
    // 본문 640을 남기느라 더 넓힐 수 없는 화면
    expect(wideWidth(440, null, 580)).toBe(580);
    expect(wideWidth(600, null, 500)).toBeNull();
  });
});

describe("PDF 문맥형 레일", () => {
  it("PDF와 원고를 열어도 작업 중인 상시 탭을 유지하고 문맥 도구를 벗어나면 복귀한다", () => {
    const pdf = contextualRailItems({ pathname: "/r/a/docs/m/m1", pdf: true });
    const other = contextualRailItems({ pathname: "/r/a", pdf: false });
    expect(pdf.map(({ tab }) => tab)).toEqual(["translate"]);
    expect(other).toEqual([]);
    const writing = contextualRailItems({ pathname: "/r/a/docs/w/doc", pdf: false });
    for (const active of ["materials", "tasks", "log", "assistant", null] as const) {
      expect(contextualRailTab(pdf, active, false)).toBe(active);
      expect(contextualRailTab(writing, active, false)).toBe(active);
    }
    expect(contextualRailTab(writing, "citations", false)).toBe("citations");
    expect(contextualRailTab(pdf, "assistant", false)).toBe("assistant");
    expect(contextualRailTab(pdf, null, false)).toBeNull();
    expect(contextualRailTab(pdf, "materials", true)).toBe("materials");
    localStorage.setItem("margin-panel-tab", "log");
    try {
      expect(contextualRailTab(other, "translate", false)).toBe("log");
      expect(contextualRailTab(other, "translate", true)).toBeNull();
    } finally {
      localStorage.removeItem("margin-panel-tab");
    }
  });
});

describe("공통 틀 표면 방식(shellSurfaceForPath)", () => {
  it("홈과 미팅 주소는 바탕(canvas), 나머지는 종이(paper)로 정한다", () => {
    expect(shellSurfaceForPath("/r/abc")).toBe("canvas");
    expect(shellSurfaceForPath("/r/abc/")).toBe("canvas");
    expect(shellSurfaceForPath("/r/abc/meetings")).toBe("canvas");
    expect(shellSurfaceForPath("/r/abc/meetings/m1")).toBe("canvas");
    expect(shellSurfaceForPath("/r/abc/meetings/m1/")).toBe("canvas");

    expect(shellSurfaceForPath("/r")).toBe("paper");
    expect(shellSurfaceForPath("/r/abc/docs")).toBe("paper");
    expect(shellSurfaceForPath("/r/abc/docs/w/d1")).toBe("paper");
    expect(shellSurfaceForPath("/r/abc/docs/m/mat1")).toBe("paper");
    expect(shellSurfaceForPath("/r/abc/tasks")).toBe("paper");
    expect(shellSurfaceForPath("/r/abc/flow")).toBe("paper");
    expect(shellSurfaceForPath("/reviews/req1")).toBe("paper");
    expect(shellSurfaceForPath("/schedule/p1")).toBe("paper");
  });
});
