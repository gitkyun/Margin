import { t } from "@/lib/i18n";
import { DisplayOptions } from "@/components/DisplayOptions";
import { useWorkspace } from "@/lib/workspace";
import {
  PANEL_SIDE_KEY,
  setPanelSide,
  usePanelSide,
  type PanelSide,
} from "@/lib/panel-side";
import { usePreferences } from "./use-preferences";

const OPTIONS: { value: PanelSide; label: string }[] = [
  { value: "left", label: t("왼쪽") },
  { value: "right", label: t("오른쪽") },
];

/**
 * 설정 › 화면의 사이드 창 위치(07 §1.2). 고르면 틀에 바로 보이고 계정에 저장돼요.
 * 저장에 실패하면 원래 위치로 되돌립니다. 미리보기는 이 자리에서만 바뀌어요.
 */
export function PanelSideSetting() {
  const { mode } = useWorkspace();
  const side = usePanelSide();
  const { persist, error, busy } = usePreferences();
  const choose = async (next: PanelSide) => {
    const previous = side;
    setPanelSide(next);
    if (mode === "preview") return;
    if (!(await persist({ [PANEL_SIDE_KEY]: next }))) setPanelSide(previous);
  };
  return (
    <div className="display-side">
      <DisplayOptions
        label={t("사이드 창 위치")}
        value={side}
        busy={busy}
        onChange={choose}
        options={OPTIONS}
      />
      {error && (
        <p className="rms-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
