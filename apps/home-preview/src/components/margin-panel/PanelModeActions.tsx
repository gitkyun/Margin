import { createContext, useContext } from "react";
import { t } from "@/lib/i18n";
import type { PanelMode } from "@/lib/panel-mode";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Hint } from "@/components/ui/hint";

export const PanelModeContext = createContext<{
  mode: PanelMode;
  toggleWide(): void;
  toggleFocus(): void;
  /** 지금보다 넓힐 자리가 있는지. 없으면 '넓게 보기'를 그리지 않습니다. */
  canWiden?: boolean;
  /** 결과 목록이 나왔을 때 창이 좁으면 넓힙니다. */
  widenForResults?(): void;
} | null>(null);

function PanelAction({
  label,
  icon,
  pressed,
  onClick,
  iconSize,
}: {
  label: string;
  icon: string;
  pressed?: boolean;
  onClick(): void;
  iconSize: number;
}) {
  return (
    <Hint label={label}>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={label}
        className={pressed === undefined ? undefined : "panel-size-action"}
        aria-pressed={pressed}
        onClick={onClick}
      >
        <Icon name={icon} size={iconSize} />
      </Button>
    </Hint>
  );
}

/** 하위 보기에서 앞 보기로 돌아가는 ←. 상세 창처럼 창 이름의 왼쪽에 둡니다. */
export function PanelBack({ onBack }: { onBack(): void }) {
  return (
    <span className="panel-back">
      <PanelAction label={t("뒤로")} icon="arrow-left" onClick={onBack} iconSize={18} />
    </span>
  );
}

export function PanelModeActions({ iconSize = 18 }: { iconSize?: number }) {
  const controls = useContext(PanelModeContext);
  const wide = controls?.mode === "wide";
  const focus = controls?.mode === "focus";
  return (
    <>
      {controls && (
        <>
          {!focus && (wide || controls.canWiden !== false) && (
            <PanelAction
              label={wide ? t("원래 크기로") : t("넓게 보기")}
              icon={wide ? "width-collapse" : "width-expand"}
              pressed={wide}
              onClick={controls.toggleWide}
              iconSize={iconSize}
            />
          )}
          <PanelAction
            label={focus ? t("돌아가기") : t("크게 보기")}
            icon={focus ? "minimize" : "full"}
            pressed={focus}
            onClick={controls.toggleFocus}
            iconSize={iconSize}
          />
        </>
      )}
    </>
  );
}

/**
 * 창 닫기(×). 아이콘 줄이 보이는 폭(768px 이상)에서는 창 바로 옆의 접기(≫)가 같은 일을 하므로 그리지 않고,
 * 아이콘 줄이 없는 휴대폰에서만 씁니다.
 */
export function PanelClose({ label, onClose }: { label: string; onClose?: () => void }) {
  if (useContext(PanelModeContext)) return null;
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      className="ia-panel-close"
      aria-label={label}
      onClick={onClose}
    >
      <Icon name="close" size={18} />
    </Button>
  );
}
