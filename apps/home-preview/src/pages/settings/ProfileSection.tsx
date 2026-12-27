import { toast } from "sonner";
import { InlineName } from "@/components/settings/InlineName";
import { SettingsGroup, SettingsRow } from "@/components/settings/settings-parts";
import { useSwitchSettings } from "@/components/settings/use-settings-nav";
import { Avatar } from "@/components/ui/avatar";
import { t } from "@/lib/i18n";
import { useMajiniColor } from "@/lib/majini-color";
import { assertConnected, friendlyError } from "@/lib/supabase";
import { useWorkspace } from "@/lib/workspace";
import { MajiniDot, majiniColorName } from "./MajiniSetting";
import { PasswordRow } from "./PasswordRow";
import "./profile-section.css";

const NAME_MAX = 40;

/** 설정 › 프로필. 사진·이름·이메일은 한 번씩만 보이고, 바꿀 수 있는 것만 누를 곳을 둡니다. */
export function ProfileSection() {
  const { user, mode } = useWorkspace();
  const color = useMajiniColor();
  const switchTo = useSwitchSettings();

  async function saveName(name: string) {
    if (mode === "preview") {
      toast.info(t("미리보기에서는 이름을 저장할 수 없어요."));
      return false;
    }
    try {
      const { error } = await assertConnected().auth.updateUser({ data: { name } });
      if (error) throw error;
      toast.success(t("이름을 바꿨어요."));
      return true;
    } catch (e) {
      toast.error(friendlyError(e));
      return false;
    }
  }

  return (
    <>
      <div className="profile-hero">
        <Avatar me name={user.name} size={72} />
        <div className="profile-hero-text">
          <InlineName
            value={user.name}
            label={t("표시 이름")}
            editLabel={t("이름 바꾸기")}
            hint={t("이름을 바꿔도 연구와 검토 권한은 그대로예요.")}
            maxLength={NAME_MAX}
            required
            onSave={saveName}
          />
          <p>{user.email}</p>
        </div>
      </div>
      <SettingsGroup>
        <SettingsRow
          label={t("프로필 색")}
          hint={t("연구 도우미 캐릭터와 같은 색을 써요.")}
          onOpen={() => switchTo("assistant")}
        >
          <MajiniDot color={color} />
          {majiniColorName(color)}
        </SettingsRow>
        <PasswordRow />
      </SettingsGroup>
    </>
  );
}
