import { forwardRef, type ReactNode } from "react";
import { motion, type HTMLMotionProps } from "motion/react";
import { Link } from "react-router-dom";

const PRESS = { type: "spring", bounce: 0, visualDuration: 0.16 } as const;

/** 누르는 순간 작아졌다 놓으면 돌아오는 단추. 모양은 쓰는 화면의 클래스가 정합니다. */
export const Press = forwardRef<HTMLButtonElement, HTMLMotionProps<"button"> & { depth?: number }>(
  function Press({ depth = 0.97, type = "button", ...props }, ref) {
    return <motion.button ref={ref} type={type} whileTap={{ scale: depth }} transition={PRESS} {...props} />;
  },
);

/** 같은 반응을 하는 링크 */
export const PressLink = motion.create(Link);
export const pressLinkMotion = { whileTap: { scale: 0.98 }, transition: PRESS } as const;

/** 동그란 체크. 켤 때 선을 그려 넣고, 끌 때는 바로 지웁니다. */
export function Check({
  checked,
  disabled,
  label,
  onChange,
  className = "",
}: {
  checked: boolean;
  disabled?: boolean;
  label: string;
  onChange(): void;
  className?: string;
}): ReactNode {
  return (
    <Press
      className={`vx-check ${className}`}
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      depth={0.88}
      onClick={(event) => {
        event.stopPropagation();
        onChange();
      }}
    >
      <span className="vx-check-box">
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <motion.path
            d="M3.6 8.4 6.7 11.4 12.4 5"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.9}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
            transition={{ ...PRESS, opacity: { duration: 0.01 } }}
          />
        </svg>
      </span>
    </Press>
  );
}
