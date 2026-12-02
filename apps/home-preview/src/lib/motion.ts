/**
 * 움직임 토큰(JS용). 값은 src/design/tokens.css의 --motion-* 와 같습니다.
 * motion(framer) 전환을 직접 숫자로 적지 않고 이 상수를 씁니다(패딩 규칙 8절 4항).
 *
 *   --motion-duration-micro 120ms · enter 200ms · exit 160ms · page 300ms
 *   --motion-ease-standard cubic-bezier(0.2, 0, 0, 1) · --motion-ease-exit cubic-bezier(0.3, 0, 1, 1)
 *
 * 동작 줄이기: 부품은 `<MotionConfig reducedMotion="user">` 안에 두거나
 * `motionTransition(전환, useReducedMotion())`로 감싸 바로 바뀌게 합니다.
 */
import type { Transition } from "motion/react";

/** 초 단위(motion 라이브러리 기준). */
export const MOTION_DURATION = {
  micro: 0.12,
  enter: 0.2,
  exit: 0.16,
  page: 0.3,
} as const;

export const EASE_STANDARD = [0.2, 0, 0, 1] as const;
export const EASE_EXIT = [0.3, 0, 1, 1] as const;

export const T_MICRO: Transition = {
  duration: MOTION_DURATION.micro,
  ease: EASE_STANDARD,
};
export const T_ENTER: Transition = {
  duration: MOTION_DURATION.enter,
  ease: EASE_STANDARD,
};
export const T_EXIT: Transition = {
  duration: MOTION_DURATION.exit,
  ease: EASE_EXIT,
};
export const T_PAGE: Transition = {
  duration: MOTION_DURATION.page,
  ease: EASE_STANDARD,
};
export const T_INSTANT: Transition = { duration: 0 };

/** 동작 줄이기가 켜져 있으면 바로 바뀌는 전환을 돌려줍니다. */
export function motionTransition(
  transition: Transition,
  reduced: boolean | null | undefined,
): Transition {
  return reduced ? T_INSTANT : transition;
}
