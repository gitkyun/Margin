import { describe, expect, it } from "vitest";
import { initialScale, nextScale, uiScale } from "@/lib/ui-scale";

describe("큰 화면 배율(D11)", () => {
  it("가로÷1536과 세로÷864 중 작은 값을 쓰고 1 아래·2.5 위로 가지 않는다", () => {
    expect(uiScale(390, 844)).toBe(1);
    expect(uiScale(1440, 900)).toBe(1);
    expect(uiScale(1920, 1080)).toBe(1.25);
    expect(uiScale(2048, 1152)).toBeCloseTo(4 / 3, 2);
    expect(uiScale(2560, 1440)).toBeCloseTo(5 / 3, 2);
    // 초광폭은 높이가 같은 2560×1440과 같은 배율
    expect(uiScale(3440, 1440)).toBeCloseTo(5 / 3, 2);
    expect(uiScale(3840, 2160)).toBe(2.5);
    expect(uiScale(5120, 2880)).toBe(2.5);
    // 세로가 짧은 창은 커지지 않는다
    expect(uiScale(3840, 768)).toBe(1);
  });

  it("창 크기를 바꾸면 단계 없이 다시 계산한다", () => {
    let state = initialScale({ width: 1920, height: 1080, ratio: 1 });
    expect(state.scale).toBe(1.25);
    state = nextScale(state, { width: 2200, height: 1240, ratio: 1 });
    expect(state.scale).toBeCloseTo(1.432, 3);
  });

  it("브라우저 확대는 배율을 줄여 상쇄하지 않고, 확대 뒤 창 크기 조절도 반영한다", () => {
    // 2560×1440 창에서 125%로 확대하면 CSS 폭은 2048×1152가 되고 기기 픽셀은 그대로다.
    let state = initialScale({ width: 2560, height: 1440, ratio: 2 });
    const before = state.scale;
    state = nextScale(state, { width: 2048, height: 1152, ratio: 2.5 });
    expect(state.scale).toBe(before);
    expect(state.browserZoom).toBeCloseTo(1.25);
    // 확대한 채로 창을 1920×1080 크기(CSS 1536×864)로 줄이면 확대 전 기준 1920×1080으로 계산한다.
    state = nextScale(state, { width: 1536, height: 864, ratio: 2.5 });
    expect(state.scale).toBe(1.25);
  });

  it("다른 모니터로 옮겨 픽셀 비율만 바뀌어도 창의 CSS 크기가 같으면 배율이 같다", () => {
    let state = initialScale({ width: 1920, height: 1080, ratio: 2 });
    state = nextScale(state, { width: 1920, height: 1080, ratio: 1 });
    expect(state.scale).toBe(1.25);
    expect(state.browserZoom).toBe(1);
  });
});
