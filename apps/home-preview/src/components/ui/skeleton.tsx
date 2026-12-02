import type { CSSProperties } from "react";
import "./ds.css";

export type SkeletonProps = {
  width?: CSSProperties["width"];
  height?: CSSProperties["height"];
  radius?: CSSProperties["borderRadius"];
  circle?: boolean;
};

export function Skeleton({
  width,
  height,
  radius,
  circle = false,
}: SkeletonProps) {
  return (
    <span
      className="ds-skeleton"
      data-circle={circle || undefined}
      style={{
        width: width ?? (circle ? height : undefined),
        height: circle ? undefined : height,
        borderRadius: circle ? undefined : radius,
      }}
      aria-hidden="true"
    />
  );
}

export function SkeletonText({ lines = 3 }: { lines?: number }) {
  return (
    <div className="ds-skeleton-text" aria-hidden="true">
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton key={index} />
      ))}
    </div>
  );
}
