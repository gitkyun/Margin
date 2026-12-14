import {
  Children,
  forwardRef,
  isValidElement,
  type ComponentPropsWithoutRef,
  type ElementType,
  type ReactElement,
  type ReactNode,
} from "react";
import "./ds.css";
import {
  Button as MontageButton,
  IconButton,
  TextButton,
} from "@montage-ui/core";

/**
 * 마진 공통 버튼. 모양은 모두 Montage 4.2.0 컴포넌트가 맡습니다.
 *
 * | variant      | Montage                                  |
 * |--------------|------------------------------------------|
 * | default      | Button solid · primary (올림·누름은 토스 값, D1) |
 * | soft         | Button solid · primary 자리의 연한 파랑 채움(07 5-1) |
 * | secondary    | Button solid · assistive                  |
 * | outline      | Button outlined · assistive               |
 * | destructive  | Button solid · negative                   |
 * | ghost        | TextButton · assistive                    |
 * | link         | TextButton · primary                      |
 * | size=icon*   | IconButton (ghost → normal, outline → outlined, 그 밖 → solid) |
 * | glass        | 마진 유리 버튼(투명) — 떠 있는 자리의 행동만(docs/design/glass.md) |
 * | glass-primary| 마진 유리 버튼(브랜드 색 유리) — 사진·그림 위 주 행동 하나 |
 *
 * | size            | Montage                     |
 * |-----------------|-----------------------------|
 * | xs              | xsmall (28)                 |
 * | sm              | small (32)                  |
 * | default         | medium (40)                 |
 * | lg              | large (48)                  |
 *
 * `asChild`는 자식 요소(예: react-router Link)를 Montage의 `as`로 넘겨
 * 버튼 모양의 링크를 만듭니다. `data-slot="button"`은 화면 배치용 선택자로만
 * 남깁니다. 이 속성으로 색·크기·모서리를 다시 덮지 않습니다.
 */
export type ButtonVariant =
  | "default"
  | "soft"
  | "destructive"
  | "outline"
  | "secondary"
  | "ghost"
  | "link"
  | "glass"
  | "glass-primary";
export type ButtonSize =
  "default" | "xs" | "sm" | "lg" | "icon" | "icon-xs" | "icon-sm" | "icon-lg";

export type ButtonProps = Omit<ComponentPropsWithoutRef<"button">, "color"> & {
  asChild?: boolean;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  /**
   * 부모 너비를 꽉 채웁니다(Montage fullWidth). 버튼 너비는 CSS 대신 이 값으로 정합니다.
   * "mobile"은 768px 아래에서만, "desktop"은 992px 이상에서만 채웁니다.
   */
  fullWidth?: boolean | "mobile" | "desktop";
};

const BUTTON_SIZE = {
  xs: "xsmall",
  sm: "small",
  default: "medium",
  lg: "large",
} as const;

const ICON_SIZE = {
  "icon-xs": "small",
  "icon-sm": "medium",
  icon: "large",
  "icon-lg": "xlarge",
} as const;

function resolveAs(asChild: boolean, children: ReactNode) {
  if (!asChild) return { as: undefined, content: children, childProps: {} };
  const child = Children.only(children) as ReactElement<{
    children?: ReactNode;
  }>;
  if (!isValidElement(child)) {
    return { as: undefined, content: children, childProps: {} };
  }
  const { children: content, ...childProps } = child.props;
  return { as: child.type as ElementType, content, childProps };
}

/**
 * 글자 앞뒤의 아이콘 요소를 Montage의 leadingContent·trailingContent로 옮깁니다.
 * (Montage는 글자를 span 하나로 감싸므로 아이콘을 그 안에 두면 줄이 바뀝니다.)
 */
function splitIcons(content: ReactNode) {
  const items = Children.toArray(content);
  const isText = (item: ReactNode) =>
    typeof item === "string" || typeof item === "number";
  if (items.length < 2 || !items.some(isText)) {
    return { leading: undefined, body: content, trailing: undefined };
  }
  const leading = isValidElement(items[0]) ? items.shift() : undefined;
  const trailing =
    items.length > 1 && isValidElement(items[items.length - 1])
      ? items.pop()
      : undefined;
  return { leading, body: items, trailing };
}

const ENABLED = "&:not(:disabled):not([aria-disabled='true'])";

/**
 * 토스 주 버튼(D1): 올림 #2272eb · 누름 #1b59c5(다크 #2562b9 · #29518e).
 * Montage는 글자색 덮개 5%·12%로 그려 이 값과 달라서, 덮개를 끄고 의미 변수 색을 씁니다.
 */
const PRIMARY_STATES = {
  "@media (hover: hover)": {
    [`${ENABLED}:hover`]: {
      backgroundColor: "var(--semantic-surface-brand-strong)",
    },
  },
  [`${ENABLED}:active`]: {
    backgroundColor: "var(--semantic-surface-brand-heavy)",
  },
};

/** 연한 파랑 버튼(07 5-1): 바탕 0.09 · 올림 0.14 · 누름 0.27, 글자는 대비 보정 파랑(5.9:1). */
const SOFT_STATES = {
  [ENABLED]: {
    color: "var(--brand-on-selected)",
    backgroundColor: "var(--button-soft-fill)",
  },
  "& [data-role='button-loading']": { color: "inherit" },
  "@media (hover: hover)": {
    [`${ENABLED}:hover`]: { backgroundColor: "var(--button-soft-fill-hover)" },
  },
  [`${ENABLED}:active`]: {
    backgroundColor: "var(--button-soft-fill-pressed)",
  },
};

/** 회색 버튼: Montage 원본의 배경 흐림(유리)을 끕니다(앱 안 유리 없음, 07 5-2). */
const ASSISTIVE_STATES = { backdropFilter: "none" };

/** Montage 반응형 속성은 모바일 우선(min-width)입니다. */
function fullWidthProps(fullWidth: ButtonProps["fullWidth"]) {
  if (fullWidth === "mobile")
    return { fullWidth: true, sm: { fullWidth: false } };
  if (fullWidth === "desktop")
    return { fullWidth: false, md: { fullWidth: true } };
  return { fullWidth: fullWidth ?? false };
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "default",
      size = "default",
      asChild = false,
      fullWidth,
      children,
      ...props
    },
    ref,
  ) {
    const { as, content, childProps } = resolveAs(asChild, children);
    const link = as !== undefined;
    const shared = {
      ...childProps,
      ...props,
      ref,
      as,
      "data-slot": "button",
      "data-variant": variant,
      "data-size": size,
      // 링크로 그릴 때 button 전용 type 속성을 남기지 않습니다.
      ...(link ? { type: undefined } : {}),
      // Montage는 이름을 안쪽 글자(aria-labelledby)로 정합니다.
      // 호출부가 aria-label을 주면 그 이름을 그대로 씁니다.
      ...(props["aria-label"] ? { "aria-labelledby": undefined } : {}),
    } as Record<string, unknown>;

    if (variant === "glass" || variant === "glass-primary") {
      // Montage에 유리 재질이 없어 마진 부품(ds.css .ds-glass-button)이 그립니다.
      const Comp = (as ?? "button") as ElementType;
      const glassSize = size.startsWith("icon")
        ? ({ "icon-xs": "xs", "icon-sm": "sm", icon: "default", "icon-lg": "lg" } as const)[
            size as "icon"
          ]
        : size;
      return (
        <Comp
          {...shared}
          {...(link ? {} : { type: props.type ?? "button" })}
          className={["ds-glass-button", props.className]
            .filter(Boolean)
            .join(" ")}
          data-tint={variant === "glass-primary" ? "brand" : undefined}
          data-size={glassSize}
          data-icon={size.startsWith("icon") || undefined}
          aria-disabled={link && props.disabled ? true : undefined}
        >
          {content}
        </Comp>
      );
    }

    if (size.startsWith("icon")) {
      return (
        <IconButton
          {...shared}
          variant={
            variant === "ghost" || variant === "link"
              ? "normal"
              : variant === "outline"
                ? "outlined"
                : "solid"
          }
          size={ICON_SIZE[size as keyof typeof ICON_SIZE]}
        >
          {content}
        </IconButton>
      );
    }

    const montageSize = BUTTON_SIZE[size as keyof typeof BUTTON_SIZE];
    const { leading, body, trailing } = splitIcons(content);
    const slots = { leadingContent: leading, trailingContent: trailing };
    if (variant === "ghost" || variant === "link") {
      return (
        <TextButton
          {...shared}
          {...slots}
          color={variant === "link" ? "primary" : "assistive"}
          size={
            montageSize === "small" || montageSize === "xsmall"
              ? "small"
              : "medium"
          }
        >
          {body}
        </TextButton>
      );
    }

    return (
      <MontageButton
        {...shared}
        {...slots}
        {...fullWidthProps(fullWidth)}
        size={montageSize}
        variant={variant === "outline" ? "outlined" : "solid"}
        color={
          variant === "destructive"
            ? "negative"
            : variant === "default" || variant === "soft"
              ? "primary"
              : "assistive"
        }
        disableInteraction={
          variant === "default" || variant === "soft" || undefined
        }
        sx={
          variant === "default"
            ? PRIMARY_STATES
            : variant === "soft"
              ? SOFT_STATES
              : variant === "secondary"
                ? ASSISTIVE_STATES
                : undefined
        }
      >
        {body}
      </MontageButton>
    );
  },
);
