import { useEffect, useRef, useState, type ReactNode } from "react";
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
  const [traveling, setTraveling] = useState(false);
  const previous = useRef(value);
  useEffect(() => {
    if (previous.current === value) return;
    previous.current = value;
    setTraveling(true);
    const timer = window.setTimeout(() => setTraveling(false), 300);
    return () => window.clearTimeout(timer);
  }, [value]);

  return (
    <TabsRoot
      value={value}
      onValueChange={(next) => onChange(String(next))}
      className={cn("margin-tabs", variant === "chip" && "ds-tabs-chip")}
      data-variant={variant}
      data-traveling={traveling || undefined}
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
    </TabsRoot>
  );
}
