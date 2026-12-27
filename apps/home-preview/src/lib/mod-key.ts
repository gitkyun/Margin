/** 맥에서는 ⌘, 그 밖에서는 Ctrl. 화면에 적는 단축키 글자를 쓰는 사람의 자판에 맞춥니다. */
const IS_MAC =
  typeof navigator !== "undefined" &&
  /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);

export const MOD_KEY = IS_MAC ? "⌘" : "Ctrl";
export const SHIFT_KEY = IS_MAC ? "⇧" : "Shift";
/** 한 덩이로 적을 때: 맥은 붙여서 ⌘K, 그 밖은 Ctrl+K */
export const modShortcut = (key: string) => (IS_MAC ? `⌘${key}` : `Ctrl+${key}`);
