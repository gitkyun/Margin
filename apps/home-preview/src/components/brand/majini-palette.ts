/**
 * 마진이 다섯 색. 값은 캐릭터 개편안(docs/design/majini, PR #263)의 MC 표를 그대로 옮겼어요.
 * 캐릭터와 내 프로필 사진에만 쓰는 그림 색이라 화면 글자·버튼·상태 색으로는 쓰지 않습니다(D-PRD-30, D-DS-28).
 *   deep → mid → glow  안쪽 빛(가장 진한 곳 → 가장 밝은 곳)
 *   alt                안쪽에 살짝 섞이는 두 번째 색
 *   rim → rim2         겉면 가장자리의 위 → 아래
 *   shell              껍질의 밝은 쪽, 어두운 쪽
 *   photo, photoDark   내 프로필 사진의 옅은 바탕과 같은 색의 이름 첫 글자(명암비 4.5 이상). 어두운 화면은 photoDark
 */
export const MAJINI_COLORS = ["blue", "sky", "mint", "lime", "sand"] as const;
export type MajiniColor = (typeof MAJINI_COLORS)[number];

export type MajiniPalette = {
  deep: string;
  mid: string;
  glow: string;
  alt: string;
  rim: string;
  rim2: string;
  shell: readonly [string, string];
  photo: readonly [string, string];
  photoDark: readonly [string, string];
};

export const MAJINI_PALETTES: Record<MajiniColor, MajiniPalette> = {
  blue: { deep: "#0A2BE0", mid: "#128DFF", glow: "#7FE3FF", alt: "#5B4DFF", rim: "#9AD4FF", rim2: "#6F9BFF", shell: ["#FDFEFF", "#E6F0FF"], photo: ["#DEEAFE", "#115BCD"], photoDark: ["#213557", "#ADCCFE"] },
  sky: { deep: "#1B7FEA", mid: "#3CC4FF", glow: "#C4F6FF", alt: "#2F9BE8", rim: "#A9EAFB", rim2: "#74C6F6", shell: ["#FDFEFF", "#E4F7FE"], photo: ["#D1EFFF", "#006C93"], photoDark: ["#043B51", "#87D6FF"] },
  mint: { deep: "#0B8C93", mid: "#2FD3A6", glow: "#C6FBDD", alt: "#2B7FC0", rim: "#A6EBD3", rim2: "#6CC8C6", shell: ["#FDFFFE", "#E2F8F0"], photo: ["#D1F3E4", "#057558"], photoDark: ["#03402F", "#85E0BE"] },
  lime: { deep: "#93CC12", mid: "#D3F03C", glow: "#FBFFC4", alt: "#54BDF2", rim: "#CDE97C", rim2: "#86CFD8", shell: ["#FFFFFD", "#F4FBE0"], photo: ["#E5EED1", "#586D03"], photoDark: ["#303A10", "#BFD58B"] },
  sand: { deep: "#FF7F45", mid: "#FFBE6E", glow: "#FFF3CC", alt: "#86A9FF", rim: "#FADDB8", rim2: "#D9C3DC", shell: ["#FFFFFE", "#FEF4E6"], photo: ["#FFE4D0", "#944F04"], photoDark: ["#4E2C0F", "#FCBA89"] },
};

export const DEFAULT_MAJINI_COLOR: MajiniColor = "blue";

export function isMajiniColor(value: unknown): value is MajiniColor {
  return typeof value === "string" && (MAJINI_COLORS as readonly string[]).includes(value);
}
