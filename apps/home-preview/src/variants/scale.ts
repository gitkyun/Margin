import { useSyncExternalStore } from "react";

/** 지금 화면 배율(lib/ui-scale). 손으로 좌표를 계산하는 달력이 글자와 같은 비율로 커지게 합니다. */
export function useUiScale(): number {
  return useSyncExternalStore(
    (notify) => {
      window.addEventListener("resize", notify);
      return () => window.removeEventListener("resize", notify);
    },
    () => Number(getComputedStyle(document.documentElement).getPropertyValue("--ui-scale")) || 1,
    () => 1,
  );
}
