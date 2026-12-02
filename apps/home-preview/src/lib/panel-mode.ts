import { PUSH_MIN_WIDTH } from "./side-panel";

export type PanelMode = "default" | "wide" | "focus";

export const MAIN_MIN_WIDTH = 640;
export const WIDE_DEFAULT_WIDTH = 560;
export const WIDE_MIN_WIDTH = 440;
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

export function clampStoredWideWidth(width: number): number {
  return clampWideWidth(width, Number.MAX_SAFE_INTEGER);
}
