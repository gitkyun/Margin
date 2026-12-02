import {
  type ButtonHTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";
import "./ds.css";

/**
 * 버튼 묶음. 관련된 행동 몇 개를 하나의 몸체로 묶습니다(Liquid Glass UI GlassButtonGroup).
 * 떠 있는 자리(글 선택 막대, PDF 확대 막대, 답변 아래 도구)에서는 glass,
 * 화면에 붙은 자리에서는 plain을 씁니다.
 *
 * 키보드: role="toolbar". ←→로 버튼 사이를 옮기고 Tab은 묶음 밖으로 나갑니다.
 */
export function ButtonGroup({
  label,
  material = "glass",
  className,
  children,
}: {
  label: string;
  material?: "glass" | "plain";
  className?: string;
  children: ReactNode;
}) {
  function keyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    const buttons = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>(
        "button:not(:disabled)",
      ),
    );
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (index < 0) return;
    event.preventDefault();
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? buttons.length - 1
          : (index + (event.key === "ArrowRight" ? 1 : -1) + buttons.length) %
            buttons.length;
    buttons[next]?.focus();
  }
  return (
    <div
      role="toolbar"
      aria-label={label}
      className={cn(
        "ds-button-group",
        material === "glass" && "ds-glass",
        className,
      )}
      data-material={material === "glass" ? "regular" : undefined}
      onKeyDown={keyDown}
    >
      {children}
    </div>
  );
}

export function ButtonGroupItem({
  icon,
  shortcut,
  pressed,
  children,
  className,
  ...rest
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type"> & {
  icon?: ReactNode;
  /** 같은 일을 하는 단축키. 버튼 끝에 보이고 aria-keyshortcuts로 알려요. */
  shortcut?: string;
  /** 켜고 끄는 버튼이면 지금 상태 */
  pressed?: boolean;
}) {
  return (
    <button
      type="button"
      className={cn("ds-button-group-item", className)}
      data-icon-only={!children || undefined}
      aria-pressed={pressed}
      aria-keyshortcuts={shortcut}
      {...rest}
    >
      {icon}
      {children}
      {shortcut ? <kbd aria-hidden="true">{shortcut}</kbd> : null}
    </button>
  );
}

export function ButtonGroupSeparator() {
  return <span className="ds-button-group-separator" aria-hidden="true" />;
}
