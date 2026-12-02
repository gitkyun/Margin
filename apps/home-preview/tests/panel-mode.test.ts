// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import {
  canPushWidePanel,
  clampWideWidth,
  maxWideWidth,
  widePanelWidthLimit,
} from "@/lib/panel-mode";
import { contextualRailItems, contextualRailTab } from "@/lib/side-panel";

describe("옆 창 너비", () => {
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
});

describe("PDF 문맥형 레일", () => {
  it("PDF에서만 나타나고 데스크톱에서 열린 상시 탭을 번역으로 바꾼다", () => {
    const pdf = contextualRailItems({ pathname: "/r/a/docs/m/m1", pdf: true });
    const other = contextualRailItems({ pathname: "/r/a", pdf: false });
    expect(pdf.map(({ tab }) => tab)).toEqual(["translate"]);
    expect(other).toEqual([]);
    expect(contextualRailTab(pdf, "materials", false)).toBe("translate");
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
