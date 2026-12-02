import {
  forwardRef,
  useEffect,
  type CSSProperties,
  type ElementType,
  type HTMLAttributes,
} from "react";
import { cn } from "@/lib/utils";
import "./ds.css";

const REFRACT_SVG_ID = "ds-glass-refract-defs";

/**
 * 크로뮴 계열 브라우저에서만 동작하는 SVG 변위 필터(점진적 향상).
 * 지원하지 않는 브라우저(Safari·Firefox)나 동작·투명도 줄이기 설정에서는
 * 아무것도 붙이지 않고 기본 CSS 유리 재질만 유지합니다.
 */
export function ensureGlassRefractFilter(): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (document.getElementById(REFRACT_SVG_ID)) return;
  const isChromium =
    "chrome" in window &&
    typeof CSS !== "undefined" &&
    CSS.supports("backdrop-filter", "blur(1px)");
  if (!isChromium) return;
  const reducedMotion = window.matchMedia?.(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const reducedTransparency = window.matchMedia?.(
    "(prefers-reduced-transparency: reduce)",
  ).matches;
  if (reducedMotion || reducedTransparency) return;

  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.id = REFRACT_SVG_ID;
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", "ds-glass-defs");
  svg.innerHTML =
    '<defs><filter id="ds-glass-refract" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">' +
    '<feTurbulence type="fractalNoise" baseFrequency="0.015 0.025" numOctaves="1" seed="3" result="noise" />' +
    '<feGaussianBlur in="noise" stdDeviation="3" result="smooth" />' +
    '<feDisplacementMap in="SourceGraphic" in2="smooth" scale="3" xChannelSelector="R" yChannelSelector="G" />' +
    "</filter></defs>";
  document.body.appendChild(svg);
  document.documentElement.dataset.glassRefract = "ready";
}

export type GlassMaterial = "thin" | "regular" | "thick";

export type GlassSurfaceProps = HTMLAttributes<HTMLElement> & {
  /** 얇음: 칩·렌즈 · 보통: 메뉴·도구 막대 · 두꺼움: 대화상자처럼 글이 많은 면 */
  material?: GlassMaterial;
  /** Montage 모서리 눈금(px). 기본 16 */
  radius?: 8 | 10 | 12 | 14 | 16 | 20 | 24 | "full";
  /** 그림자 없이 테두리 빛만(화면에 붙은 막대) */
  flat?: boolean;
  as?: ElementType;
};

/**
 * 유리 표면. Liquid Glass UI의 GlassCard를 CSS 재질(design/glass.css)로 옮겼습니다.
 * 화면 위에 떠 있는 층(도구 막대·떠 있는 패널·안내)에만 씁니다.
 * 본문 카드·목록 행에는 쓰지 않습니다(docs/design/glass.md).
 */
export const GlassSurface = forwardRef<HTMLElement, GlassSurfaceProps>(
  function GlassSurface(
    {
      material = "regular",
      radius = 16,
      flat = false,
      as: Comp = "div",
      className,
      style,
      ...rest
    },
    ref,
  ) {
    useEffect(() => {
      ensureGlassRefractFilter();
    }, []);
    return (
      <Comp
        ref={ref}
        className={cn("ds-glass", className)}
        data-material={material}
        data-flat={flat || undefined}
        style={
          {
            "--ds-radius":
              radius === "full" ? "var(--radius-full)" : `var(--radius-${radius})`,
            ...style,
          } as CSSProperties
        }
        {...rest}
      />
    );
  },
);
