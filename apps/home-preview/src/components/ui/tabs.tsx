import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";
import {
  Tabs as TabsRoot,
  TabsList,
  TabsTab,
  type TabsSize,
} from "./coss/tabs";
import "./ds.css";

export type TabOption = { value: string; label: ReactNode; count?: number };

const SIZES: Record<"small" | "medium" | "large", TabsSize> = {
  small: "default",
  medium: "lg",
  large: "lg",
};

/**
 * 화면 안 탭(미팅 준비·기록, 피드백·할 일 등). coss ui(Base UI) 탭을 씁니다(2026-11-11 결정).
 * 키보드 이동은 Base UI가 맡고, 선택 표시는 다음 탭으로 미끄러져 이동합니다.
 * variant="chip"은 유리 렌즈가 미끄러지며 아래 글자가 살짝 확대됩니다.
 * 보기 전환 토글은 Segments, 화면 이동 탭은 이 컴포넌트를 씁니다.
 */
export function Tabs({
  value,
  onChange,
  options,
  label,
  size = "small",
  variant = "underline",
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  options: TabOption[];
  label: string;
  size?: "small" | "medium" | "large";
  variant?: "underline" | "chip";
  className?: string;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [traveling, setTraveling] = useState(false);
  const [overflow, setOverflow] = useState<{ start: boolean; end: boolean }>({
    start: false,
    end: false,
  });
  const previous = useRef(value);

  const syncOverflow = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const start = scroller.scrollLeft > 2;
    const end =
      scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 2;
    setOverflow((prev) =>
      prev.start === start && prev.end === end ? prev : { start, end },
    );
  }, []);

  useEffect(() => {
    if (previous.current === value) return;
    previous.current = value;
    setTraveling(true);
    const timer = window.setTimeout(() => setTraveling(false), 300);
    return () => window.clearTimeout(timer);
  }, [value]);

  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    syncOverflow();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(syncOverflow);
    observer.observe(scroller);
    if (scroller.firstElementChild) observer.observe(scroller.firstElementChild);
    return () => observer.disconnect();
  }, [syncOverflow, options.length]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    const active = scroller?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!scroller || !active || scroller.scrollWidth <= scroller.clientWidth + 1)
      return;
    if (typeof active.scrollIntoView === "function") {
      const reduced =
        typeof window !== "undefined" &&
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      active.scrollIntoView({
        block: "nearest",
        inline: "nearest",
        behavior: reduced ? "auto" : "smooth",
      });
    }
  }, [value]);

  return (
    <TabsRoot
      value={value}
      onValueChange={(next) => onChange(String(next))}
      className={cn("margin-tabs", variant === "chip" && "ds-tabs-chip")}
      data-variant={variant}
      data-traveling={traveling || undefined}
    >
      <div
        ref={scrollerRef}
        className="margin-tabs-scroll"
        data-overflow-start={overflow.start || undefined}
        data-overflow-end={overflow.end || undefined}
        onScroll={syncOverflow}
        // 키보드(화살표·Home·End)로 옮긴 포커스는 선택을 바꾸지 않아서, 포커스 받은 탭도 보이게 끌어옵니다.
        onFocus={(event) => {
          const tab = event.target as HTMLElement;
          if (tab.getAttribute("role") === "tab" && typeof tab.scrollIntoView === "function")
            tab.scrollIntoView({ block: "nearest", inline: "nearest" });
        }}
      >
        <TabsList
          aria-label={label}
          variant={variant === "chip" ? "default" : "underline"}
          size={SIZES[size]}
          className={cn(
            "margin-tabs-list",
            variant === "chip" && "ds-tabs-chip-list",
            className,
          )}
        >
          {options.map((option) => (
            <TabsTab
              key={option.value}
              value={option.value}
              className={cn(
                "margin-tabs-tab",
                variant === "chip" && "ds-tabs-chip-tab",
              )}
            >
              <span className="ds-tab-label">
                {option.label}
                {option.count ? (
                  <span className="margin-tab-count">{option.count}</span>
                ) : null}
              </span>
            </TabsTab>
          ))}
        </TabsList>
      </div>
    </TabsRoot>
  );
}
