import { Skeleton as MontageSkeleton } from "@montage-ui/core";
import type { CSSProperties } from "react";
import "./skeleton.css";

export type SkeletonProps = {
  width?: CSSProperties["width"];
  height?: CSSProperties["height"];
  radius?: CSSProperties["borderRadius"];
  circle?: boolean;
  variant?: "text" | "circle" | "rectangle";
};

export function Skeleton({
  width,
  height,
  radius,
  circle = false,
  variant = circle ? "circle" : "rectangle",
}: SkeletonProps) {
  const diameter = width ?? height ?? "var(--spacing-32)";
  return (
    <MontageSkeleton
      className="ds-skeleton"
      variant={variant}
      width={variant === "circle" ? diameter : width}
      height={
        variant === "circle"
          ? diameter
          : (height ??
            (variant === "rectangle" ? "var(--spacing-16)" : undefined))
      }
      radius={radius}
      aria-hidden="true"
    />
  );
}

export function SkeletonText({ lines = 3 }: { lines?: number }) {
  return (
    <div className="ds-skeleton-text" aria-hidden="true">
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton
          key={index}
          width={lines > 1 && index === lines - 1 ? "66.667%" : undefined}
        />
      ))}
    </div>
  );
}
