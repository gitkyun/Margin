import {
  cloneElement,
  Fragment,
  isValidElement,
  useCallback,
  useId,
  type ReactNode,
} from "react";
import { PushBadge } from "@montage-ui/core";
import { t } from "@/lib/i18n";
import "./notification-badge.css";

export type NotificationBadgeProps = {
  count?: number;
  max?: number;
  dot?: boolean;
  label?: string;
  children: ReactNode;
};

export function NotificationBadge({
  count,
  max = 99,
  dot = false,
  label,
  children,
}: NotificationBadgeProps) {
  const descriptionId = useId();
  const total =
    count !== undefined && Number.isFinite(count) ? Math.floor(count) : 0;
  const showBadge = dot || total > 0;
  // Montage's marker only hides from assistive technology when invisible.
  const hideMarker = useCallback((wrapper: HTMLElement | null) => {
    wrapper
      ?.querySelector('[data-component="push-badge"]')
      ?.setAttribute("aria-hidden", "true");
  }, []);
  const inlineElement = { as: "span" };

  const anchor =
    showBadge &&
    isValidElement<{ "aria-describedby"?: string }>(children) &&
    children.type !== Fragment
      ? cloneElement(children, {
          "aria-describedby": [
            children.props["aria-describedby"],
            descriptionId,
          ]
            .filter(Boolean)
            .join(" "),
        })
      : children;

  return (
    <PushBadge
      {...inlineElement}
      ref={showBadge ? hideMarker : undefined}
      className="ds-notification-badge"
      variant={dot ? "dot" : "max-count"}
      invisible={!showBadge}
      text={total}
      maxCount={max}
    >
      {anchor}
      {showBadge && (
        <span id={descriptionId} className="sr-only">
          {label ??
            (total > 0
              ? t("새 알림 {count}개", { count: total })
              : t("새 알림"))}
        </span>
      )}
    </PushBadge>
  );
}
