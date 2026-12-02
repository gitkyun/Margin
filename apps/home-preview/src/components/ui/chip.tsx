import { useId, type ReactNode } from "react";
import { Icon } from "../icons";
import { t } from "@/lib/i18n";
import "./ds.css";

export type ChipProps = {
  selected?: boolean;
  onSelectedChange?: (selected: boolean) => void;
  icon?: ReactNode;
  onRemove?: () => void;
  size?: "sm" | "md";
  children: ReactNode;
};

export function Chip({
  selected = false,
  onSelectedChange,
  icon,
  onRemove,
  size = "md",
  children,
}: ChipProps) {
  const labelId = useId();
  const content = (
    <>
      {icon && (
        <span className="ds-chip-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <span id={onRemove ? labelId : undefined} className="ds-chip-label">
        {children}
      </span>
    </>
  );

  return (
    <span
      className="ds-chip"
      data-size={size}
      data-selected={selected || undefined}
    >
      {onSelectedChange ? (
        <button
          className="ds-chip-content"
          type="button"
          aria-pressed={selected}
          onClick={() => onSelectedChange(!selected)}
        >
          {content}
        </button>
      ) : (
        <span className="ds-chip-content">{content}</span>
      )}
      {onRemove && (
        <button
          className="ds-chip-remove"
          type="button"
          aria-label={t("태그 삭제")}
          aria-describedby={labelId}
          onClick={onRemove}
        >
          <Icon name="close" size={16} />
        </button>
      )}
    </span>
  );
}

export function TagGroup({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="ds-tag-group" role="group" aria-label={label}>
      {children}
    </div>
  );
}
