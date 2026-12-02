import { createContext, useContext } from "react";
import { t } from "@/lib/i18n";
import type { PanelMode } from "@/lib/panel-mode";
import type { PanelSide } from "@/lib/panel-side";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Hint } from "@/components/ui/hint";

export const PanelModeContext = createContext<{
  mode: PanelMode;
  side: PanelSide;
  toggleWide(): void;
  toggleFocus(): void;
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
        aria-pressed={pressed}
        onClick={onClick}
      >
        <Icon name={icon} size={iconSize} />
      </Button>
    </Hint>
  );
}

export function PanelModeActions({
  onBack,
  iconSize = 18,
}: {
  onBack?: () => void;
  iconSize?: number;
}) {
  const controls = useContext(PanelModeContext);
  const wide = controls?.mode === "wide";
  const focus = controls?.mode === "focus";
  return (
    <>
      {onBack && (
        <PanelAction
          label={t("뒤로")}
          icon="arrow-left"
          onClick={onBack}
          iconSize={iconSize}
        />
      )}
      {controls && (
        <>
          {!focus && (
            <PanelAction
              label={wide ? t("원래 크기로") : t("넓게 보기")}
              icon={
                (controls.side === "left") === wide
                  ? "chevrons-left"
                  : "chevrons-right"
              }
              pressed={wide}
              onClick={controls.toggleWide}
              iconSize={iconSize}
            />
          )}
          <PanelAction
            label={focus ? t("돌아가기") : t("크게 보기")}
            icon={focus ? "panel" : "full"}
            pressed={focus}
            onClick={controls.toggleFocus}
            iconSize={iconSize}
          />
        </>
      )}
    </>
  );
}
