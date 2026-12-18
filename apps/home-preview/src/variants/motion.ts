import { useEffect, useRef, type RefObject } from "react";
import { animate, useMotionValue, useReducedMotion, type MotionValue } from "motion/react";

/**
 * 시안 공용 움직임(apple-design 기준).
 * - 기본 스프링은 튀지 않게(bounce 0), 손가락으로 던진 것만 살짝 튀게 합니다.
 * - 모든 전환은 같은 MotionValue를 이어 움직여, 도중에 잡거나 되돌려도 지금 위치와 속도에서 이어집니다.
 */
export const SPRING = { type: "spring", bounce: 0, visualDuration: 0.34 } as const;
export const SPRING_QUICK = { type: "spring", bounce: 0, visualDuration: 0.22 } as const;
export const SPRING_FLICK = { type: "spring", bounce: 0.2, visualDuration: 0.36 } as const;

/** 놓은 속도(px/s)로 더 나아갈 거리. 스크롤 감속과 같은 식입니다. */
export function project(velocity: number, deceleration = 0.998): number {
  return ((velocity / 1000) * deceleration) / (1 - deceleration);
}

/** 끝을 넘겨 끌 때의 저항. 멀리 끌수록 덜 따라옵니다. */
export function rubberband(overshoot: number, dimension: number, constant = 0.55): number {
  if (!dimension) return 0;
  const distance = Math.abs(overshoot);
  return Math.sign(overshoot) * ((distance * dimension * constant) / (dimension + constant * distance));
}

/** 최근 100ms의 움직임으로 놓는 순간의 속도를 잽니다. */
export class VelocityTracker {
  private points: { at: number; value: number }[] = [];
  add(value: number, at = performance.now()): void {
    this.points.push({ at, value });
    while (this.points.length > 2 && at - this.points[0].at > 100) this.points.shift();
  }
  get(at = performance.now()): number {
    const first = this.points[0];
    const last = this.points.at(-1);
    if (!first || !last || at - last.at > 80 || last.at === first.at) return 0;
    return ((last.value - first.value) / (last.at - first.at)) * 1000;
  }
}

/** 창을 잡아 끌 수 있는 자리: 창 머리와 손잡이. 안의 버튼·입력칸은 그대로 눌립니다. */
const GRAB_AREA = ".vx-grabber, .panel-head, .ia-layer-head, .assistant-panel-head, .citation-panel-head, .item-detail-head";
const NO_GRAB = "button, a, input, textarea, select, [role='tab'], [role='radio'], [contenteditable='true']";
const START_DISTANCE = 6;

/**
 * 옆 창·시트를 스프링으로 여닫고, 머리를 잡아 끌면 그대로 따라오게 합니다.
 * 놓을 때는 놓은 위치가 아니라 속도로 갈 자리를 보고 닫을지 정합니다.
 */
export function usePanelMotion({
  ref,
  axis,
  open,
  enabled,
  rest = 0,
  onClose,
}: {
  ref: RefObject<HTMLElement | null>;
  axis: "x" | "y";
  open: boolean;
  /** 열린 채 쉬는 자리(창 크기의 비율). 0.45면 반쯤 올라와 있고, 끌어 올리면 끝까지 엽니다. */
  rest?: number;
  enabled: boolean;
  onClose(): void;
}): MotionValue<number> {
  const offset = useMotionValue(open ? 0 : 1600);
  const reduced = useReducedMotion();
  const close = useRef(onClose);
  close.current = onClose;
  const opened = useRef(open);
  opened.current = open;
  const size = () => {
    const rect = ref.current?.getBoundingClientRect();
    // 그림자까지 화면 밖으로 나가게 조금 더 밉니다.
    return (axis === "x" ? (rect?.width ?? 400) : (rect?.height ?? 600)) + 32;
  };
  const restAt = () => {
    if (!rest) return 0;
    const rect = ref.current?.getBoundingClientRect();
    return Math.round((axis === "x" ? (rect?.width ?? 400) : (rect?.height ?? 600)) * rest);
  };

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (!enabled) {
      element.style.removeProperty("--vx-panel-offset");
      return;
    }
    const write = (value: number) => element.style.setProperty("--vx-panel-offset", `${value}px`);
    write(offset.get());
    return offset.on("change", write);
  }, [enabled, offset, ref]);

  useEffect(() => {
    if (!enabled) return;
    const target = open ? restAt() : size();
    if (reduced) {
      offset.jump(target);
      return;
    }
    // 화면 밖 멀리 있던 값은 창 크기만큼만 떨어진 곳에서 출발해야 바로 보입니다.
    if (open && offset.get() > size()) offset.jump(size());
    const controls = animate(offset, target, SPRING);
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, enabled, axis, reduced, rest]);

  useEffect(() => {
    const element = ref.current;
    if (!element || !enabled) return;
    let pointer: number | null = null;
    let startX = 0;
    let startY = 0;
    let base = 0;
    let dragging = false;
    let tracker = new VelocityTracker();
    const along = (event: PointerEvent) => (axis === "x" ? event.clientX - startX : event.clientY - startY);
    const across = (event: PointerEvent) => (axis === "x" ? event.clientY - startY : event.clientX - startX);
    const down = (event: PointerEvent) => {
      const target = event.target;
      if (!opened.current || event.button !== 0 || !(target instanceof Element)) return;
      if (!target.closest(GRAB_AREA) || target.closest(NO_GRAB)) return;
      pointer = event.pointerId;
      startX = event.clientX;
      startY = event.clientY;
      dragging = false;
      tracker = new VelocityTracker();
    };
    const move = (event: PointerEvent) => {
      if (event.pointerId !== pointer) return;
      const distance = along(event);
      if (!dragging) {
        if (Math.abs(distance) < START_DISTANCE) return;
        if (Math.abs(across(event)) > Math.abs(distance)) {
          pointer = null;
          return;
        }
        dragging = true;
        // 움직이는 도중에 잡아도 지금 자리에서 이어 끕니다.
        offset.stop();
        base = offset.get() - distance;
        element.setPointerCapture(event.pointerId);
      }
      const next = base + distance;
      tracker.add(next);
      offset.set(next >= 0 ? next : rubberband(next, size()));
      event.preventDefault();
    };
    const up = (event: PointerEvent) => {
      if (event.pointerId !== pointer) return;
      pointer = null;
      if (!dragging) {
        // 반만 올라온 시트는 손잡이를 누르면 끝까지 열고, 다시 누르면 반으로 내립니다.
        const resting = restAt();
        if (resting && event.type === "pointerup" && event.target instanceof Element && event.target.closest(".vx-grabber")) {
          animate(offset, offset.get() > resting / 2 ? 0 : resting, SPRING);
        }
        return;
      }
      dragging = false;
      const velocity = event.type === "pointercancel" ? 0 : tracker.get();
      const landing = offset.get() + project(velocity);
      const resting = restAt();
      if (landing > (resting + size()) / 2) {
        // 닫기는 밖의 상태가 맡고, 위 효과가 지금 속도에서 이어 움직입니다.
        close.current();
        // 고치던 내용을 확인하느라 닫히지 않았으면 제자리로 돌려놓습니다.
        window.setTimeout(() => {
          if (opened.current) animate(offset, resting, SPRING);
        }, 160);
        return;
      }
      // 쉬는 자리가 있으면 던진 끝에서 가까운 쪽(끝까지 · 반)으로 갑니다.
      const snap = resting && Math.abs(landing - resting) < Math.abs(landing) ? resting : 0;
      animate(offset, snap, { ...SPRING_FLICK, velocity });
    };
    // 키보드로 시트 아래쪽 칸에 들어가면 가려지지 않게 끝까지 엽니다.
    const focus = (event: FocusEvent) => {
      if (!restAt() || offset.get() <= 0) return;
      if (event.target instanceof Element && event.target.matches(":focus-visible")) animate(offset, 0, SPRING);
    };
    element.addEventListener("focusin", focus);
    element.addEventListener("pointerdown", down);
    element.addEventListener("pointermove", move);
    element.addEventListener("pointerup", up);
    element.addEventListener("pointercancel", up);
    return () => {
      element.removeEventListener("focusin", focus);
      element.removeEventListener("pointerdown", down);
      element.removeEventListener("pointermove", move);
      element.removeEventListener("pointerup", up);
      element.removeEventListener("pointercancel", up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [axis, enabled, offset, ref, rest]);

  return offset;
}
