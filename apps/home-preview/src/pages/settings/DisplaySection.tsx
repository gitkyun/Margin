import { HourStyleSwitch } from "@/components/HourStyleSwitch";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import {
  SettingsGroup,
  SettingsRow,
} from "@/components/settings/settings-parts";
import { t } from "@/lib/i18n";
import { useMediaQuery } from "@/lib/use-media-query";
import { useWorkspace } from "@/lib/workspace";
import { PanelSideSetting } from "./PanelSideSetting";
import { SoundSetting } from "./SoundSetting";
import "./display-settings.css";

/** 설정 › 화면. 고르면 바로 바뀝니다. */
export function DisplaySection() {
  const { mode } = useWorkspace();
  // 휴대폰에는 옆 창 위치 칸이 없어 그 안내도 빼요.
  const phone = useMediaQuery("(max-width: 767px)");
  return (
    <>
      <div className="display-layout">
        <ThemeSwitch compact />
        <PanelSideSetting />
      </div>
      <SettingsGroup
        note={
          phone
            ? t("이 브라우저에만 저장돼요.")
            : mode === "preview"
              ? t(
                  "미리보기 설정은 이 브라우저에만 저장돼요. 사이드 창 위치는 저장되지 않아요.",
                )
              : t(
                  "사이드 창 위치는 계정에, 나머지 설정은 이 브라우저에 저장돼요.",
                )
        }
      >
        <SettingsRow
          label={t("언어")}
          hint={t("바꾸면 화면을 새로고침해요. 기록과 답장은 그대로예요.")}
        >
          <LanguageSwitch />
        </SettingsRow>
        <HourStyleSwitch />
        <SoundSetting />
      </SettingsGroup>
    </>
  );
}
