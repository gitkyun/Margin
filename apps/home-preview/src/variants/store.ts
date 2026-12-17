import { useSyncExternalStore } from "react";
import { DEFAULT_DESIGN, isDesignId, type DesignId } from "./config";

/**
 * 지금 보는 시안. 주소의 `?design=` → 이 브라우저에서 고른 값 → 기본값 순으로 정합니다.
 * 주소 값은 한 번 읽고 지워서, 그 뒤 전환기로 바꾼 시안이 새로고침에도 남게 합니다.
 */
const KEY = "margin-design";
const COMPARE_KEY = "margin-design-compare";

let current: DesignId = DEFAULT_DESIGN;
let comparing = false;
const listeners = new Set<() => void>();

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // 저장소를 쓸 수 없으면 이번 화면에서만 바뀝니다.
  }
}

function apply(): void {
  document.documentElement.dataset.design = current;
  listeners.forEach((listener) => listener());
}

/** 화면을 그리기 전에 한 번 부릅니다(main.tsx). */
export function installDesign(): void {
  const url = new URL(window.location.href);
  const asked = url.searchParams.get("design");
  const stored = read(KEY);
  if (isDesignId(asked)) {
    current = asked;
    write(KEY, asked);
    write(COMPARE_KEY, "1");
  } else if (isDesignId(stored)) {
    current = stored;
  }
  if (asked !== null) {
    url.searchParams.delete("design");
    window.history.replaceState(window.history.state, "", url);
  }
  comparing = import.meta.env.DEV || read(COMPARE_KEY) === "1";
  apply();
}

/** 비교용 전환기를 보여 줄지: 개발 서버이거나 `?design=`으로 들어온 브라우저 */
export function isComparing(): boolean {
  return comparing;
}

export function setDesign(next: DesignId): void {
  if (next === current) return;
  current = next;
  write(KEY, next);
  apply();
}

/** 고른 시안이 기본값이 되면 브라우저에 남은 선택을 지워 기본값을 그대로 따르게 합니다. */
export function clearDesignChoice(): void {
  write(KEY, null);
}

export function useDesign(): DesignId {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => current,
    () => current,
  );
}
