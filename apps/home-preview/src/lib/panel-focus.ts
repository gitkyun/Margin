import { useEffect, useLayoutEffect, useRef } from "react";

const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[contenteditable='true']",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

/** 보이는(숨김·inert 밖) 첫 조작 요소. 없으면 null. */
export function firstControl(root: HTMLElement): HTMLElement | null {
  for (const element of root.querySelectorAll<HTMLElement>(FOCUSABLE)) {
    if (element.closest("[hidden], [inert], [aria-hidden='true']")) continue;
    if (element.getAttribute("aria-disabled") === "true") continue;
    // 배치를 모르는 환경(jsdom)에는 checkVisibility가 없어 보이는 것으로 봅니다.
    if (
      element.checkVisibility &&
      !element.checkVisibility({ visibilityProperty: true })
    )
      continue;
    return element;
  }
  return null;
}

/** 마지막 입력이 키보드였는지(Tab·Enter·단축키) 기억합니다. 마우스·터치를 누르면 지웁니다. */
function useKeyboardInput() {
  const keyboard = useRef(false);
  useEffect(() => {
    const onKey = () => {
      keyboard.current = true;
    };
    const onPointer = () => {
      keyboard.current = false;
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("pointerdown", onPointer, true);
    window.addEventListener("mousedown", onPointer, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("pointerdown", onPointer, true);
      window.removeEventListener("mousedown", onPointer, true);
    };
  }, []);
  return keyboard;
}

/**
 * 사이드 창 초점(02-shell §9, patterns.md §2-1, QA-24).
 * - 키보드(`]` 키, 아이콘 줄 Enter)로 창을 열면 창 안 첫 조작 요소로 초점을 옮깁니다.
 *   창 안 부품이 스스로 초점을 가져갔으면 그대로 둡니다.
 * - 창이 닫히면서 초점이 창 안에 있었거나 사라졌으면, 열기 전에 있던 자리(누른 단추)로 돌려 놓습니다.
 * `open`은 열린 탭 이름처럼 열림을 나타내는 값(닫히면 null), `panel`은 창 요소를 돌려주는 함수입니다.
 */
export function usePanelFocus(
  open: string | null,
  panel: () => HTMLElement | null,
) {
  const keyboard = useKeyboardInput();
  const returnTo = useRef<HTMLElement | null>(null);
  const previous = useRef(open);
  useLayoutEffect(() => {
    const was = previous.current;
    previous.current = open;
    if (!!was === !!open) return;
    const root = panel();
    if (open) {
      const active = document.activeElement;
      returnTo.current =
        active instanceof HTMLElement &&
        active !== document.body &&
        !root?.contains(active)
          ? active
          : null;
      if (!keyboard.current || !root) return;
      // 탭 내용이 늦게 그려지거나 여는 전환 중에는 초점을 받지 못할 수 있어,
      // 초점이 실제로 들어갈 때까지 몇 프레임 동안 다시 시도합니다.
      let frame = 0;
      let tries = 0;
      const move = () => {
        const current = panel();
        if (!current || current.contains(document.activeElement)) return;
        const target = firstControl(current);
        target?.focus({ preventScroll: true });
        if (target && document.activeElement === target) return;
        if (++tries < 12) frame = requestAnimationFrame(move);
        else current.focus({ preventScroll: true });
      };
      move();
      return () => cancelAnimationFrame(frame);
    }
    const target = returnTo.current;
    returnTo.current = null;
    const active = document.activeElement;
    const focusLost =
      !active || active === document.body || !!root?.contains(active);
    if (target?.isConnected && focusLost) target.focus({ preventScroll: true });
  }, [open]);
}
