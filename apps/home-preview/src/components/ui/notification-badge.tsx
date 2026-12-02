import {
  cloneElement,
  Fragment,
  isValidElement,
  useId,
  type ReactNode,
} from "react";
import { t } from "@/lib/i18n";
import "./ds.css";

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
    <span className="ds-notification-badge">
      {anchor}
      {showBadge && (
        <>
          <span
            className="ds-notification-marker"
            data-dot={dot || undefined}
            aria-hidden="true"
          >
            {!dot && (total > max ? `${max}+` : total)}
          </span>
          <span id={descriptionId} className="sr-only">
            {label ??
              (total > 0
                ? t("새 알림 {count}개", { count: total })
                : t("새 알림"))}
          </span>
        </>
      )}
    </span>
  );
}
