import { t } from "@/lib/i18n";
import { useState } from "react";
import { SettingsRow } from "@/components/settings/settings-parts";
import { Switch } from "@/components/ui/switch";
import { isUiSoundOn, playCue, setUiSound } from "@/lib/ui-sound";

export function SoundSetting() {
  const [on, setOn] = useState(isUiSoundOn);
  return (
    <SettingsRow
      toggle
      label={t("효과음")}
      hint={t("녹음 시작과 끝, 할 일 완료, 링크 복사에 소리가 나요.")}
    >
      <Switch
        checked={on}
        onCheckedChange={(next: boolean) => {
          setUiSound(next);
          setOn(next);
          if (next) playCue("copy");
        }}
      />
    </SettingsRow>
  );
}
