import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";
import "./ds.css";

export type SegmentedOption = {
  value: string;
  label: ReactNode;
  icon?: ReactNode;
  count?: number;
  disabled?: boolean;
  /** 글자가 없는 칸(아이콘만)의 접근성 이름 */
  "aria-label"?: string;
};

export type SegmentedControlProps = {
  value: string;
  onValueChange: (value: string) => void;
  options: SegmentedOption[];
  /** 묶음의 접근성 이름. 예: ‘보기 선택’ */
  label: string;
  size?: "small" | "medium" | "large";
  /** 부모 너비를 채우고 칸을 같은 너비로 */
  fill?: boolean;
  className?: string;
};

/**
 * 보기 전환. 고른 칸 뒤로 유리 렌즈가 미끄러져 옮겨 갑니다(Liquid Glass UI GlassTabs의 렌즈 이동).
 * 화면 이동 탭은 Tabs, 같은 목록을 다르게 보는 전환은 이 부품을 씁니다.
 *
 * 키보드: ←→(↑↓)로 옮기면 바로 고르고, Home·End로 처음·끝. 고른 칸만 Tab으로 들어와요(radio 묶음).
 */
export function SegmentedControl({
  value,
  onValueChange,
  options,
  label,
  size = "medium",
  fill = false,
  className,
}: SegmentedControlProps) {
  const root = useRef<HTMLDivElement>(null);
  const [lens, setLens] = useState<{ x: number; w: number } | null>(null);
  const [ready, setReady] = useState(false);
  const [pressing, setPressing] = useState(false);
  const [traveling, setTraveling] = useState(false);
  const previous = useRef(value);

  const measure = useCallback(() => {
    const host = root.current;
    const active = host?.querySelector<HTMLElement>('[aria-checked="true"]');
    if (!host || !active) return setLens(null);
    setLens({ x: active.offsetLeft, w: active.offsetWidth });
  }, []);

  useLayoutEffect(() => {
    measure();
  }, [measure, value, options.length]);

  // 값이 바뀌면 렌즈가 옮겨 가는 동안만 부풀어요(원본 GlassLens의 travel).
  useEffect(() => {
    if (previous.current === value) return;
    previous.current = value;
    setTraveling(true);
    const timer = window.setTimeout(() => setTraveling(false), 260);
    return () => window.clearTimeout(timer);
  }, [value]);

  useLayoutEffect(() => {
    const host = root.current;
    if (!host || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    // 첫 위치를 잡은 다음 프레임부터 움직임을 켜요(처음 그릴 때 왼쪽에서 날아오지 않게).
    const frame = requestAnimationFrame(() => setReady(true));
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [measure]);

  const enabled = options.filter((option) => !option.disabled);

  function keyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = enabled.findIndex((option) => option.value === value);
    let next = -1;
    if (event.key === "ArrowRight" || event.key === "ArrowDown")
      next = (index + 1) % enabled.length;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp")
      next = (index - 1 + enabled.length) % enabled.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = enabled.length - 1;
    if (next < 0) return;
    event.preventDefault();
    const target = enabled[next];
    // 고를 칸으로 포커스를 먼저 옮기고 값을 바꿔요(radio 묶음: 포커스와 선택이 함께 움직임).
    root.current
      ?.querySelector<HTMLElement>(`[data-value="${CSS.escape(target.value)}"]`)
      ?.focus();
    onValueChange(target.value);
  }

  return (
    <div
      ref={root}
      role="radiogroup"
      aria-label={label}
      className={cn("ds-segmented", className)}
      data-size={size}
      data-fill={fill || undefined}
      data-ready={ready || undefined}
      data-pressing={pressing || undefined}
      data-traveling={traveling || undefined}
      onKeyDown={keyDown}
      onPointerUp={() => setPressing(false)}
      onPointerLeave={() => setPressing(false)}
      style={
        lens
          ? ({ "--_x": `${lens.x}px`, "--_w": `${lens.w}px` } as CSSProperties)
          : undefined
      }
    >
      {lens ? <span className="ds-segmented-lens" aria-hidden="true" /> : null}
      {options.map((option) => {
        const checked = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={option["aria-label"]}
            tabIndex={checked ? 0 : -1}
            disabled={option.disabled}
            className="ds-segmented-item"
            data-value={option.value}
            onPointerDown={() => checked && setPressing(true)}
            onClick={() => !checked && onValueChange(option.value)}
          >
            {option.icon}
            {option.label}
            {option.count !== undefined && (
              <small className="segment-count">{option.count}</small>
            )}
          </button>
        );
      })}
    </div>
  );
}
