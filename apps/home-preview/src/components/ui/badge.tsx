import { ContentBadge } from "@montage-ui/core";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import "./badge.css";

export type BadgeTone =
  "neutral" | "blue" | "green" | "amber" | "red" | "violet";

const accentColors = {
  blue: "semantic.foreground.brand.primary",
  green: "semantic.foreground.positive.primary",
  amber: "semantic.foreground.cautionary.primary",
  red: "semantic.foreground.negative.primary",
  violet: "semantic.foreground.accent.violet",
} as const;

export type BadgeProps = {
  children: ReactNode;
  tone?: BadgeTone;
  /**
   * soft: 옅은 채움(기본, 상태) · solid: 진한 채움(개수·강조 하나) ·
   * outline: 선(교수 결과처럼 학생 상태와 구분할 때) · glass: 떠 있는 면 위 배지
   */
  variant?: "soft" | "solid" | "outline" | "glass";
  size?: "sm" | "md";
  icon?: ReactNode;
  /** 앞에 점. live와 함께 쓰면 숨쉬어요. */
  dot?: boolean;
  /** 지금 진행 중(녹음·AI 정리 중): 빛이 글자 위를 흐릅니다. 한 화면에 하나만. */
  live?: boolean;
  className?: string;
};

/**
 * 상태 배지. 색은 상태의 뜻에만 씁니다(파랑=진행·지금, 초록=완료, 주황=기한·주의, 빨강=지남·오류).
 * Liquid Glass UI GlassBadge의 흐르는 빛은 live에서만 씁니다.
 */
export function Badge({
  children,
  tone = "neutral",
  variant = "soft",
  size = "sm",
  icon,
  dot = false,
  live = false,
  className,
}: BadgeProps) {
  return (
    <ContentBadge
      className={cn("ds-badge", className)}
      color={tone === "neutral" ? "neutral" : "accent"}
      accentColor={tone === "neutral" ? undefined : accentColors[tone]}
      neutralColor="semantic.foreground.neutral.secondary"
      variant={variant === "outline" ? "outlined" : "solid"}
      size={size === "md" ? "small" : "xsmall"}
      leadingContent={
        dot || live ? (
          <>
            <span className="ds-badge-dot" aria-hidden="true" />
            {icon}
          </>
        ) : (
          icon
        )
      }
      data-tone={tone}
      data-variant={variant}
      data-size={size}
      data-live={live || undefined}
    >
      {children}
    </ContentBadge>
  );
}
