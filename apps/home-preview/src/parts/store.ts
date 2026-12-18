import { PART_PICKS } from "./config";

export type PartChoice = 0 | 1 | 2 | 3;

/**
 * 부분 시안 적용. 고른 번호를 `<html data-p-부분="번호">`로 두고, 각 시안 CSS는 이 속성 아래에서만 켜집니다.
 * 비교 화면의 칸은 주소 `?parts=부분:번호,…`로 한 부분만 바꿔 띄웁니다(저장하지 않음).
 */
const picks = new Map<string, PartChoice>(Object.entries(PART_PICKS));

function asChoice(value: string | undefined): PartChoice | null {
  return value === "0" || value === "1" || value === "2" || value === "3"
    ? (Number(value) as PartChoice)
    : null;
}

export function parsePartsParam(value: string | null): Map<string, PartChoice> {
  const out = new Map<string, PartChoice>();
  for (const pair of (value ?? "").split(",")) {
    const [id, choice] = pair.split(":");
    const parsed = asChoice(choice);
    if (id && /^[a-z0-9-]+$/.test(id) && parsed !== null) out.set(id, parsed);
  }
  return out;
}

/** 화면을 그리기 전에 한 번 부릅니다(main.tsx). */
export function installParts(root: HTMLElement = document.documentElement): void {
  const asked = parsePartsParam(new URL(window.location.href).searchParams.get("parts"));
  asked.forEach((choice, id) => picks.set(id, choice));
  picks.forEach((choice, id) => {
    if (choice === 0) root.removeAttribute(`data-p-${id}`);
    else root.setAttribute(`data-p-${id}`, String(choice));
  });
  if (asked.size > 0) root.dataset.partsLab = "";
}

/** 글자나 짜임이 달라지는 시안에서 씁니다. 화면을 그리는 동안 바뀌지 않습니다. */
export function part(id: string): PartChoice {
  return picks.get(id) ?? 0;
}
