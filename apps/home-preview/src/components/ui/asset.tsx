import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Icon } from "../icons";
import "./ds.css";

export type AssetShape = "square" | "circle" | "rect" | "card";
export type AssetSize = "sm" | "md" | "lg";
export type AssetTone = "neutral" | "brand" | "green" | "amber" | "red" | "violet";

/** 모양·크기별 틀 크기(px). TDS Asset Frame 프리셋을 Montage 눈금에 맞췄습니다. */
const FRAME: Record<AssetShape, Record<AssetSize, [number, number]>> = {
  square: { sm: [32, 32], md: [40, 40], lg: [56, 56] },
  circle: { sm: [32, 32], md: [40, 40], lg: [56, 56] },
  rect: { sm: [48, 32], md: [56, 40], lg: [80, 56] },
  card: { sm: [32, 44], md: [40, 56], lg: [56, 76] },
};

export type AssetProps = {
  /** 아이콘 이름(components/icons) 또는 직접 그린 내용(이미지·글자) */
  icon?: string;
  children?: ReactNode;
  shape?: AssetShape;
  size?: AssetSize;
  /** 틀 바탕. 기본은 회색. 색은 뜻이 있을 때만(파랑=지금, 초록=끝남…) */
  tone?: AssetTone;
  /** 내용이 틀에서 차지하는 비율(0~1). 기본 아이콘 0.5 */
  scale?: number;
  /** 모서리 작은 표시(상태 점·체크 등) */
  acc?: ReactNode;
  accPosition?: "top-left" | "top-right" | "bottom-left" | "bottom-right";
  /** 여러 개가 겹쳐 있음을 보여 줄 때 뒤에 한 장 더 */
  overlap?: boolean;
  /** 장식이면 생략. 뜻이 있으면 이름 */
  label?: string;
  className?: string;
};

/**
 * 에셋 틀. 토스 TDS의 Asset(Frame · Content · Union)을 마진 토큰으로 옮겼습니다.
 * 목록 앞 아이콘, 사람·파일 표시처럼 ‘같은 크기·같은 모양의 틀’이 반복되는 곳에 씁니다.
 * 틀마다 다른 색을 칠해 꾸미지 않습니다(기본 회색, 뜻 있는 항목만 색).
 */
export function Asset({
  icon,
  children,
  shape = "circle",
  size = "md",
  tone = "neutral",
  scale,
  acc,
  accPosition = "bottom-right",
  overlap = false,
  label,
  className,
}: AssetProps) {
  const [w, h] = FRAME[shape][size];
  const ratio = scale ?? (icon ? 0.5 : 0.6);
  return (
    <span
      className={cn("ds-asset", className)}
      data-shape={shape}
      data-tone={tone}
      data-overlap={overlap || undefined}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{ "--_w": `${w}px`, "--_h": `${h}px`, "--_scale": ratio } as CSSProperties}
    >
      <span className="ds-asset-frame">
        {icon ? <Icon name={icon} className="ds-asset-icon" /> : children}
      </span>
      {acc ? (
        <span className="ds-asset-acc" data-position={accPosition}>
          {acc}
        </span>
      ) : null}
    </span>
  );
}

/** 액세서리로 자주 쓰는 작은 표시 */
export function AssetAccCheck() {
  return (
    <span className="ds-asset-acc-check">
      <Icon name="check" />
    </span>
  );
}
export function AssetAccDot({ tone = "red" }: { tone?: "red" | "brand" | "green" }) {
  return <span className="ds-asset-acc-dot" data-tone={tone} />;
}
