import type { ReactNode } from "react";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Press } from "@/components/ui/press";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import "./settings-parts.css";

/** 설정 창의 한 묶음. 이름은 작은 회색 글자, 아래로 같은 규격의 줄이 이어집니다(07 §1.4). */
export function SettingsGroup({
  title,
  large = false,
  note,
  children,
}: {
  title?: string;
  /** 입력 칸이 이어지는 화면은 칸 이름보다 제목이 한 단계 커야 묶음이 먼저 보입니다. */
  large?: boolean;
  /** 묶음 끝에 한 번만 두는 안내 */
  note?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="set-group" data-large={large || undefined}>
      {title && <h3 className="set-group-title">{title}</h3>}
      {children}
      {note && <p className="set-note">{note}</p>}
    </section>
  );
}

/**
 * 설정 한 줄: (그림) 이름과 짧은 설명 | 오른쪽 끝에 값이나 조작 하나.
 * `toggle`이면 줄 전체가 스위치의 이름표가 되고, `onOpen`이면 줄 전체를 눌러 다음 화면을 엽니다.
 */
export function SettingsRow({
  lead,
  icon,
  label,
  labelId,
  hint,
  toggle = false,
  stack = false,
  onOpen,
  className,
  children,
}: {
  /** 앞자리에 둘 것(프로필 사진 등). 없으면 `icon`을 네모 칸에 담아 둡니다. */
  lead?: ReactNode;
  icon?: string;
  label: ReactNode;
  labelId?: string;
  hint?: ReactNode;
  toggle?: boolean;
  /** 휴대폰처럼 좁으면 조작을 이름 아래로 내립니다(폭이 넓은 조작에만). */
  stack?: boolean;
  onOpen?: () => void;
  className?: string;
  children?: ReactNode;
}) {
  const row = cn("set-row", className);
  const front =
    lead ??
    (icon && (
      <span className="set-row-tile">
        <Icon name={icon} size={18} />
      </span>
    ));
  const body = (
    <>
      {front && <span className="set-row-lead">{front}</span>}
      <span className="set-row-main" data-stack={stack || undefined}>
        <span className="set-row-text">
          <span className="set-row-label" id={labelId}>
            {label}
          </span>
          {hint && <span className="set-row-hint">{hint}</span>}
        </span>
        {(children || onOpen) && (
          <span className="set-row-end">
            {children}
            {onOpen && <Icon name="chevron-right" size={16} />}
          </span>
        )}
      </span>
    </>
  );
  if (toggle) return <label className={row}>{body}</label>;
  if (onOpen)
    return (
      <Press className={row} data-press="" depth={0.99} onClick={onOpen}>
        {body}
      </Press>
    );
  return <div className={row}>{body}</div>;
}

/** 바뀐 것이 있을 때만 창 아래에 떠오르는 저장 줄. 칸이 여럿인 화면은 모두 이것 하나로 저장합니다. */
export function SettingsSaveBar({
  show,
  busy,
  form,
  problem,
  onCancel,
  onSave,
}: {
  show: boolean;
  busy: boolean;
  /** 저장할 폼의 id. 없으면 `onSave`를 부릅니다. */
  form?: string;
  /** 저장할 수 없는 이유 */
  problem?: string;
  onCancel: () => void;
  onSave?: () => void;
}) {
  if (!show) return null;
  return (
    <div className="set-save" role="region" aria-label={t("바뀐 내용 저장")}>
      <span className="set-save-text">{problem ?? t("바뀐 내용이 있어요.")}</span>
      <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={onCancel}>
        {t("취소")}
      </Button>
      <Button
        type={form ? "submit" : "button"}
        form={form}
        size="sm"
        disabled={busy || !!problem}
        onClick={form ? undefined : onSave}
      >
        {busy ? t("저장 중") : t("저장")}
      </Button>
    </div>
  );
}
