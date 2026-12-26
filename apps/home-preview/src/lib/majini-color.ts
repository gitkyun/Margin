import { useEffect, useSyncExternalStore } from "react";
import {
  DEFAULT_MAJINI_COLOR,
  MAJINI_PALETTES,
  isMajiniColor,
  type MajiniColor,
} from "@/components/brand/majini-palette";

// 연구 도우미 캐릭터(마진이)의 색. 설정 › 연구 도우미에서 골라요.
// 계정 메타데이터 preferences.majiniColor에 저장하고, 다음 접속에 바로 그리도록 이 기기에도 적어 둡니다.
// 공개 소개 화면이나 디자인 시스템처럼 로그인 정보가 없는 곳도 같은 값을 쓰도록 워크스페이스에 기대지 않아요.

export const MAJINI_COLOR_KEY = "majiniColor";
const STORAGE_KEY = "margin.majini-color";

const listeners = new Set<() => void>();
/** 이번 접속에서 사람이 직접 고른 적이 있는지. 고른 뒤에는 오래된 계정 값으로 덮지 않아요. */
let chosen = false;
let current: MajiniColor = readStored() ?? DEFAULT_MAJINI_COLOR;

function readStored(): MajiniColor | null {
  try {
    const value = globalThis.localStorage?.getItem(STORAGE_KEY);
    return isMajiniColor(value) ? value : null;
  } catch {
    return null;
  }
}

/* 도우미 자리의 은은한 빛(--majini-mid·--majini-glow, brand.css)을 캐릭터와 같은 때에 바꿔요.
   캐릭터가 등을 보이는 동안(0.95초 중 0.3~0.7) 색이 넘어가도록 같은 곡선으로 이어 칠합니다. */
const SPIN_MS = 950;
const FADE_MS = 300;
let shown: [number[], number[]] | null = null;
let tween = 0;

const hexRgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const css = (rgb: number[]) => `rgb(${rgb.map((v) => Math.round(v)).join(" ")})`;
const smooth = (a: number, b: number, x: number) => {
  const p = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return p * p * (3 - 2 * p);
};

function paint(root: HTMLElement, mid: number[], glow: number[]) {
  shown = [mid, glow];
  root.style.setProperty("--majini-mid", css(mid));
  root.style.setProperty("--majini-glow", css(glow));
}

function applyToDocument(color: MajiniColor) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.majini = color;
  // 내 프로필 사진(ui/avatar.css)은 마진이와 같은 색을 씁니다. 부드럽게 넘어가는 것은 CSS가 맡아요.
  // 밝은 화면과 어두운 화면 가운데 어느 값을 쓸지는 tokens.css가 고릅니다.
  const { photo, photoDark } = MAJINI_PALETTES[color];
  root.style.setProperty("--majini-photo-light", photo[0]);
  root.style.setProperty("--majini-photo-ink-light", photo[1]);
  root.style.setProperty("--majini-photo-dark", photoDark[0]);
  root.style.setProperty("--majini-photo-ink-dark", photoDark[1]);
  const target = [hexRgb(MAJINI_PALETTES[color].mid), hexRgb(MAJINI_PALETTES[color].glow)];
  if (tween) cancelAnimationFrame(tween);
  tween = 0;
  const from = shown;
  if (!from || typeof requestAnimationFrame === "undefined") {
    paint(root, target[0], target[1]);
    return;
  }
  const reduce = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const duration = reduce ? FADE_MS : SPIN_MS;
  const start = performance.now();
  const step = (now: number) => {
    const p = Math.min(1, (now - start) / duration);
    const k = reduce ? smooth(0, 1, p) : smooth(0.3, 0.7, p);
    const mix = (a: number[], b: number[]) => a.map((v, i) => v + (b[i] - v) * k);
    paint(root, mix(from[0], target[0]), mix(from[1], target[1]));
    tween = p < 1 ? requestAnimationFrame(step) : 0;
  };
  tween = requestAnimationFrame(step);
}

applyToDocument(current);

function publish(color: MajiniColor) {
  if (color === current) return;
  current = color;
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, color);
  } catch {
    // 저장소를 쓸 수 없는 창(사생활 보호 모드 등)에서는 이번 접속에만 기억해요.
  }
  applyToDocument(color);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function readMajiniColor(value: unknown): MajiniColor | null {
  return isMajiniColor(value) ? value : null;
}

/** 사람이 고른 색. 화면 모든 마진이가 한 바퀴 돌며 이 색으로 바뀌어요. */
export function setMajiniColor(color: MajiniColor): void {
  chosen = true;
  publish(color);
}

export function getMajiniColor(): MajiniColor {
  return current;
}

export function useMajiniColor(): MajiniColor {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => current,
  );
}

/**
 * 로그인한 계정에 저장된 색을 이 기기에 맞춰요. 워크스페이스 틀에서 한 번 부릅니다.
 * 이번 접속에서 이미 고른 색이 있으면 그대로 둬요(계정 정보가 저장 전 값일 수 있어서).
 */
export function useAdoptAccountMajiniColor(value: unknown): void {
  const color = readMajiniColor(value);
  useEffect(() => {
    if (color && !chosen) publish(color);
  }, [color]);
}

/** 테스트용 */
export function resetMajiniColorForTest(color: MajiniColor = DEFAULT_MAJINI_COLOR) {
  chosen = false;
  current = color;
  listeners.forEach((listener) => listener());
}
