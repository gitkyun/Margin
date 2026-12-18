import { PART_PICKS } from "./config";

type PartChoice = 0 | 1 | 2 | 3;

/**
 * 2026-12-18에 고른 부분 모양(D-DS-20). 고른 번호를 `<html data-p-부분="번호">`로 두고 `src/parts/css`의 규칙이 이 속성 아래에서 켜집니다.
 * 화면을 그리기 전에 한 번 부릅니다(main.tsx).
 */
export function installParts(root: HTMLElement = document.documentElement): void {
  for (const [id, choice] of Object.entries(PART_PICKS)) root.setAttribute(`data-p-${id}`, String(choice));
}

/** 글자나 짜임이 달라지는 부분에서 고른 번호를 읽습니다. 0은 고르지 않은 원래 모양입니다. */
export function part(id: string): PartChoice {
  return PART_PICKS[id] ?? 0;
}
