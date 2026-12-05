import { ContentBadge } from "@montage-ui/core";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import "./badge.css";

/**
 * 톤은 색 이름이 아니라 역할 이름만 받습니다(docs/design/patterns.md §1 색 역할).
 * active=진행·지금·새 소식(브랜드 파랑), positive=완료·확정(초록),
 * cautionary=보류·주의·미확정(주황), negative=오류·삭제·지남(빨강), neutral=시작 전·취소·보관.
 */
export type BadgeTone =
  "neutral" | "active" | "positive" | "cautionary" | "negative";

const accentColors = {
  active: "semantic.foreground.brand.primary",
  positive: "semantic.foreground.positive.primary",
  cautionary: "semantic.foreground.cautionary.primary",
  negative: "semantic.foreground.negative.primary",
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
 * 상태 배지. 색은 상태의 뜻에만 씁니다(위 BadgeTone 설명).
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
