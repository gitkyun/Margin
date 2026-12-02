import {
  forwardRef,
  type CSSProperties,
  type ElementType,
  type HTMLAttributes,
} from "react";
import { cn } from "@/lib/utils";
import "./ds.css";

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
