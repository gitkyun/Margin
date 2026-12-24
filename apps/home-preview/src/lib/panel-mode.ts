import { PUSH_MIN_WIDTH } from "./side-panel";

export type PanelMode = "default" | "wide" | "focus";

export const MAIN_MIN_WIDTH = 640;
export const WIDE_DEFAULT_WIDTH = 440;
export const WIDE_MIN_WIDTH = 440;
/** 처음부터 넓게 여는 화면(글·자료 보기, 큰 화면)이나 직접 넓혀 둔 창에서 '넓게 보기'가 고르는 다음 폭. */
const WIDE_STEPS = [WIDE_DEFAULT_WIDTH, 640, 840];
export const WIDE_PANEL_WIDTH_KEY = "margin-panel-width-wide";

export function maxWideWidth(viewportWidth: number, railWidth = 60): number {
  return viewportWidth - railWidth - MAIN_MIN_WIDTH;
}

export function canPushWidePanel(
  viewportWidth: number,
  railWidth = 60,
): boolean {
  return (
    viewportWidth >= PUSH_MIN_WIDTH &&
    maxWideWidth(viewportWidth, railWidth) >= WIDE_MIN_WIDTH
  );
}

export function widePanelWidthLimit(
  viewportWidth: number,
  railWidth = 60,
): number {
  return canPushWidePanel(viewportWidth, railWidth)
    ? maxWideWidth(viewportWidth, railWidth)
    : viewportWidth - railWidth;
}

export function clampWideWidth(width: number, maximum: number): number {
  return Math.round(Math.min(maximum, Math.max(WIDE_MIN_WIDTH, width)));
}

/**
 * '넓게 보기'의 폭. 지금 폭(`base`)보다 넓어지는 첫 단계를 고릅니다. 눌러도 그대로이거나 오히려 좁아지면
 * 단추가 하는 일이 없어지므로, 더 넓힐 자리가 없으면 `null`을 돌려주고 단추를 그리지 않습니다.
 * 모든 값은 배율 1 기준입니다.
 */
export function wideWidth(
  base: number,
  stored: number | null,
  maximum: number,
): number | null {
  const wanted =
    stored !== null && stored > base
      ? stored
      : (WIDE_STEPS.find((step) => step > base) ?? maximum);
  const width = clampWideWidth(wanted, maximum);
  return width > base ? width : null;
}

export function clampStoredWideWidth(width: number): number {
  return clampWideWidth(width, Number.MAX_SAFE_INTEGER);
}
