import type { ReactNode } from "react";
import { Icon } from "../icons";
import { t } from "@/lib/i18n";
import "./ds.css";

const toneIcons = {
  neutral: "info",
  info: "info",
  positive: "check-circle",
  warning: "warning",
  danger: "warning",
} as const;

export type CalloutProps = {
  tone?: keyof typeof toneIcons;
  title?: ReactNode;
  children: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  onClose?: () => void;
};

export function Callout({
  tone = "neutral",
  title,
  children,
  icon = <Icon name={toneIcons[tone]} size={20} />,
  action,
  onClose,
}: CalloutProps) {
  return (
    <div className="ds-callout" data-tone={tone}>
      {icon && (
        <span className="ds-callout-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <div className="ds-callout-body">
        {title && <strong>{title}</strong>}
        <div>{children}</div>
        {action && <div>{action}</div>}
      </div>
      {onClose && (
        <button
          className="ds-callout-close"
          type="button"
          onClick={onClose}
          aria-label={t("안내 닫기")}
        >
          <Icon name="close" size={16} />
        </button>
      )}
    </div>
  );
}
