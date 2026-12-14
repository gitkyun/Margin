import { t } from "@/lib/i18n";
import { useState } from "react";
import { Switch } from "@montage-ui/core";
import { isUiSoundOn, playCue, setUiSound } from "@/lib/ui-sound";

export function SoundSetting() {
  const [on, setOn] = useState(isUiSoundOn);
  return (
    <section className="display-row display-sound">
      <div>
        <h3>{t("효과음")}</h3>
        <p>{t("녹음 시작·종료, 할 일 완료, 링크 복사 때 소리가 나요.")}</p>
      </div>
      <Switch
        size="small"
        aria-label={t("효과음 켜기")}
        checked={on}
        onCheckedChange={(next: boolean) => {
          setUiSound(next);
          setOn(next);
          if (next) playCue("copy");
        }}
      />
    </section>
  );
}
