/**
 * 화면 시안(2026-12-18). 같은 데이터와 같은 기능을 골격·밀도·옆 도구·달력·움직임이 다른 네 벌로 보여 줍니다.
 * 기본으로 쓸 시안은 아래 DEFAULT_DESIGN 한 줄이 정합니다.
 * 바꾸는 방법: 앱 안 전환기의 [기본으로 쓰기](개발 서버) 또는 `node scripts/set-design.mjs clear`.
 */
export type DesignId = "base" | "calm" | "clear" | "desk";

export const DEFAULT_DESIGN: DesignId = "base";

export const DESIGN_IDS: readonly DesignId[] = ["base", "calm", "clear", "desk"];

export function isDesignId(value: unknown): value is DesignId {
  return typeof value === "string" && (DESIGN_IDS as readonly string[]).includes(value);
}
