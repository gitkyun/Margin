import { IconButton, SectionMessage } from "@montage-ui/core";
import {
  IconCircleCheckFill,
  IconCircleCloseFill,
  IconCircleInfoFill,
  IconTriangleExclamationFill,
} from "@montage-ui/icon";
import { useId, type ReactNode } from "react";
import { Icon } from "../icons";
import { t } from "@/lib/i18n";
import "./callout.css";

const toneVariants = {
  neutral: "custom",
  info: "info",
  positive: "positive",
  warning: "cautionary",
  danger: "negative",
} as const;

const toneIcons = {
  neutral: <Icon name="info" size={20} />,
  info: <IconCircleInfoFill />,
  positive: <IconCircleCheckFill />,
  warning: <IconTriangleExclamationFill />,
  danger: <IconCircleCloseFill />,
};

export type CalloutProps = {
  tone?: keyof typeof toneVariants;
  title?: ReactNode;
  children: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  onClose?: () => void;
  className?: string;
  role?: "group" | "alert";
};

export function Callout({
  tone = "neutral",
  title,
  children,
  icon = toneIcons[tone],
  action,
  onClose,
  className,
  role = "group",
}: CalloutProps) {
  const descriptionId = useId();
  const hasTitle = Boolean(title) || title === 0;
  const text = typeof children === "string" || typeof children === "number";
  const richBody = !text && children != null && typeof children !== "boolean";
  return (
    <SectionMessage
      className={["ds-callout", className].filter(Boolean).join(" ")}
      variant={toneVariants[tone]}
      role={role}
      leadingContent={icon ? <span aria-hidden="true">{icon}</span> : null}
      {...(!hasTitle && !text ? { "aria-labelledby": undefined } : {})}
      sx={{ border: "none", background: "transparent" }}
      description={hasTitle && text ? children : undefined}
      {...(!hasTitle || !text
        ? {
            "aria-describedby": richBody ? descriptionId : undefined,
          }
        : {})}
      bottomButton={
        richBody ? (
          <div>
            <div id={descriptionId}>{children}</div>
            {action}
          </div>
        ) : (
          action
        )
      }
      trailingButton={
        onClose && (
          <IconButton
            type="button"
            size="large"
            aria-label={t("안내 닫기")}
            onClick={onClose}
          >
            <Icon name="close" size={16} />
          </IconButton>
        )
      }
    >
      {hasTitle ? title : text ? children : null}
    </SectionMessage>
  );
}
