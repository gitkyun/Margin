/**
 * 큰 화면 배율(D11, 07 기획안 10절). 1536×864 작업 공간을 기준으로 창이 크면 화면 전체를 같은 비율로 키웁니다.
 *
 * - 배율 = 가로÷1536과 세로÷864 중 작은 값. 1 아래로 내리지 않고 2.5(3840×2160)에서 멈춥니다.
 *   정해 둔 단계 없이 창 크기에 맞춰 계속 바뀝니다(주인 메모 "반응형으로, 미리 정하지 말고").
 * - 모니터 해상도가 아니라 브라우저 창의 실제 크기를 봅니다(04 결정안 6절).
 * - 브라우저 확대(⌘+)를 상쇄하지 않습니다. 확대하면 창의 CSS 폭이 줄어드는데, 그만큼 배율도 줄이면
 *   사용자가 키운 글자가 도로 작아집니다. 그래서 확대한 만큼을 따로 기억해 두고 창 크기를 계산할 때 되돌립니다.
 */

import { useSyncExternalStore } from "react";

export const SCALE_BASE_WIDTH = 1536;
export const SCALE_BASE_HEIGHT = 864;
export const SCALE_MAX = 2.5;

export function uiScale(width: number, height: number) {
  const scale = Math.min(
    width / SCALE_BASE_WIDTH,
    height / SCALE_BASE_HEIGHT,
    SCALE_MAX,
  );
  return Math.max(1, Math.round(scale * 1000) / 1000);
}

export interface ScaleViewport {
  /** CSS 픽셀 창 크기(window.innerWidth·innerHeight) */
  width: number;
  height: number;
  /** window.devicePixelRatio */
  ratio: number;
}

export interface ScaleState {
  viewport: ScaleViewport;
  /** 이 페이지를 연 뒤 사용자가 브라우저에서 확대·축소한 비율(1 = 연 때 그대로) */
  browserZoom: number;
  scale: number;
}

export function initialScale(viewport: ScaleViewport): ScaleState {
  return {
    viewport,
    browserZoom: 1,
    scale: uiScale(viewport.width, viewport.height),
  };
}

/**
 * 창 크기가 바뀔 때마다 부릅니다. 기기 픽셀 크기는 그대로인데 픽셀 비율만 바뀌었으면 브라우저 확대로 보고
 * 배율을 그대로 둡니다. 그 밖의 변화(창 크기 조절, 다른 모니터로 이동)는 확대를 되돌린 크기로 다시 계산합니다.
 */
export function nextScale(
  state: ScaleState,
  viewport: ScaleViewport,
): ScaleState {
  const before = state.viewport;
  const sameDevicePixels =
    Math.abs(viewport.width * viewport.ratio - before.width * before.ratio) <=
      2 &&
    Math.abs(viewport.height * viewport.ratio - before.height * before.ratio) <=
      2;
  const zoomed = sameDevicePixels && viewport.ratio !== before.ratio;
  const browserZoom = zoomed
    ? state.browserZoom * (viewport.ratio / before.ratio)
    : state.browserZoom;
  return {
    viewport,
    browserZoom,
    scale: zoomed
      ? state.scale
      : uiScale(viewport.width * browserZoom, viewport.height * browserZoom),
  };
}

/** 지금 화면에 적용된 배율. 화면에서 잰 px를 배율 1 기준 값으로 되돌릴 때 씁니다. */
export function currentUiScale(): number {
  return (
    Number(document.documentElement.style.getPropertyValue("--ui-scale")) || 1
  );
}

function subscribeResize(notify: () => void) {
  window.addEventListener("resize", notify);
  return () => window.removeEventListener("resize", notify);
}

/** 지금 배율. 창 크기가 바뀌면 다시 그립니다(배율은 화면을 그리기 전에 먼저 적용됩니다). */
export function useUiScale(): number {
  return useSyncExternalStore(subscribeResize, currentUiScale);
}

function currentViewport(): ScaleViewport {
  return {
    width: window.innerWidth,
    height: window.innerHeight,
    ratio: window.devicePixelRatio || 1,
  };
}

/**
 * 문서 뿌리에 배율을 적어 둡니다: `--ui-scale` 변수와, 배율이 1보다 크면 `data-ui-wide`.
 * 글자(rem)·간격·치수 토큰과 본문 최대 폭(tokens.css), 레일·옆 창 폭(shell.css)이 이 배율을 씁니다.
 * 옆 창은 배율이 1보다 큰 화면에서 처음부터 넓게(440 × 배율) 엽니다.
 */
export function installUiScale(root: HTMLElement = document.documentElement) {
  let state = initialScale(currentViewport());
  const apply = () => {
    root.style.setProperty("--ui-scale", String(state.scale));
    if (state.scale > 1) root.dataset.uiWide = "";
    else delete root.dataset.uiWide;
  };
  const onResize = () => {
    const next = nextScale(state, currentViewport());
    const changed = next.scale !== state.scale;
    state = next;
    if (changed) apply();
  };
  apply();
  window.addEventListener("resize", onResize);
  return () => window.removeEventListener("resize", onResize);
}
