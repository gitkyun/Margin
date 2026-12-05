import { useLayoutEffect, useState, type RefObject } from "react";

/**
 * 가로로 넘치는 줄에서 child가 다 보이지 않으면 그 줄만 가로로 옮겨 보이게 합니다.
 * 화면(세로) 스크롤은 건드리지 않습니다. 앞 단계가 조금 보이도록 `lead`만큼 앞을 남깁니다.
 */
export function revealInline(
  container: HTMLElement,
  child: HTMLElement,
  lead = 24,
): void {
  const box = container.getBoundingClientRect();
  const item = child.getBoundingClientRect();
  if (item.left >= box.left && item.right <= box.right) return;
  container.scrollLeft = Math.max(
    0,
    container.scrollLeft + item.left - box.left - lead,
  );
}

/** 가로로 넘친 쪽(앞·뒤)을 알려 줍니다. `data-overflow-start/end`로 페이드를 그립니다. */
export function useInlineOverflow(
  ref: RefObject<HTMLElement | null>,
  key: unknown,
) {
  const [overflow, setOverflow] = useState({ start: false, end: false });
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const sync = () => {
      const start = element.scrollLeft > 2;
      const end =
        element.scrollLeft + element.clientWidth < element.scrollWidth - 2;
      setOverflow((prev) =>
        prev.start === start && prev.end === end ? prev : { start, end },
      );
    };
    sync();
    element.addEventListener("scroll", sync, { passive: true });
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(sync);
    observer?.observe(element);
    return () => {
      element.removeEventListener("scroll", sync);
      observer?.disconnect();
    };
  }, [ref, key]);
  return overflow;
}
