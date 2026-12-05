import { useCallback, useEffect, useRef } from "react";

/** 메뉴가 닫히며 포커스를 ⋯로 돌려주는 동안(이 시간 안)에는 포커스를 팝오버 안으로 다시 옮겨요. */
const SETTLE_MS = 600;

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** 팝오버 안의 첫 조작 요소, 없으면 팝오버 자체(tabIndex=-1)에 포커스를 둬요. */
export function focusInto(content: HTMLElement | null) {
  if (!content) return;
  const first = content.querySelector<HTMLElement>(FOCUSABLE);
  (first ?? content).focus();
}

/**
 * ⋯ 메뉴 항목으로 여는 팝오버(Popover.Trigger 없이 Anchor에 붙음)의 키보드 길(QA-14 후속).
 * - 열리면 포커스를 팝오버 안으로 옮겨요. 메뉴가 닫히며 ⋯로 포커스를 돌려줘도 잠깐 동안은 다시 안으로 옮겨요.
 * - 그 뒤 포커스가 팝오버 밖으로 나가면 평소처럼 닫혀요.
 * - 닫히면 포커스를 ⋯ 버튼으로 돌려줘요.
 */
export function useMenuPopoverFocus(open: boolean) {
  const anchorRef = useRef<HTMLSpanElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const openedAt = useRef(0);
  useEffect(() => {
    if (!open) return;
    openedAt.current = Date.now();
    // 메뉴가 닫히는 것을 기다린 뒤 한 번 더 옮겨요(메뉴의 포커스 돌려주기보다 뒤에).
    const timer = window.setTimeout(() => focusInto(contentRef.current), 50);
    return () => window.clearTimeout(timer);
  }, [open]);
  const onOpenAutoFocus = useCallback((event: Event) => {
    event.preventDefault();
    focusInto(contentRef.current);
  }, []);
  const onFocusOutside = useCallback((event: Event) => {
    if (Date.now() - openedAt.current > SETTLE_MS) return;
    // 막 열린 동안은 닫지 않아요. 메뉴가 닫히며 아직 포커스를 쥐고 있을 수 있어서요.
    event.preventDefault();
    const target = (event as CustomEvent<{ originalEvent?: FocusEvent }>).detail
      ?.originalEvent?.target;
    // 메뉴가 ⋯ 버튼으로 포커스를 돌려준 경우만 다시 안으로 옮겨요. 메뉴 안의 포커스와는 다투지 않아요.
    if (target instanceof Node && anchorRef.current?.contains(target))
      window.setTimeout(() => focusInto(contentRef.current), 0);
  }, []);
  const onCloseAutoFocus = useCallback((event: Event) => {
    event.preventDefault();
    anchorRef.current
      ?.querySelector<HTMLElement>('button:not([aria-hidden="true"])')
      ?.focus();
  }, []);
  return {
    anchorRef,
    contentProps: {
      ref: contentRef,
      tabIndex: -1,
      onOpenAutoFocus,
      onFocusOutside,
      onCloseAutoFocus,
    },
  };
}
