import { forwardRef } from "react";
import { motion, type HTMLMotionProps } from "motion/react";

const PRESS = { type: "spring", bounce: 0, visualDuration: 0.16 } as const;

/** 누르는 순간 작아졌다 놓으면 돌아오는 단추. 모양은 쓰는 화면의 클래스가 정합니다. */
export const Press = forwardRef<HTMLButtonElement, HTMLMotionProps<"button"> & { depth?: number }>(
  function Press({ depth = 0.97, type = "button", ...props }, ref) {
    return <motion.button ref={ref} type={type} whileTap={{ scale: depth }} transition={PRESS} {...props} />;
  },
);
