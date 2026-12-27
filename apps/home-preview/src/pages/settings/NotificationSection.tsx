import { SettingsGroup, SettingsRow } from "@/components/settings/settings-parts";
import { Switch } from "@/components/ui/switch";
import { t } from "@/lib/i18n";
import { usePreferences } from "./use-preferences";

/** 알림 종류. 그림은 알림 목록에서 같은 종류에 쓰는 것과 같습니다. */
const KINDS = [
  { id: "review", icon: "message", label: t("검토 요청과 답변, 댓글") },
  { id: "assignment", icon: "tasks", label: t("할 일 변경") },
  { id: "schedule", icon: "calendar", label: t("미팅 일정과 조율") },
  { id: "collaboration", icon: "users", label: t("공동연구 변경") },
] as const;

/** 설정 › 알림. 바꾸면 바로 저장하고, 저장하지 못하면 스위치를 원래 자리로 돌려요. */
export function NotificationSection() {
  const { prefs, setPrefs, persist, busy, error } = usePreferences();

  async function change(id: string, next: boolean) {
    const before = prefs;
    const updated = { ...prefs, [id]: next };
    setPrefs(updated);
    if (!(await persist(updated))) setPrefs(before);
  }

  return (
    <SettingsGroup note={t("알림은 마진 화면에서만 받아요.")}>
      {KINDS.map(({ id, icon, label }) => (
        <SettingsRow key={id} toggle icon={icon} label={label}>
          <Switch
            data-glass-control="switch"
            checked={prefs[id] !== false}
            disabled={busy}
            onCheckedChange={(next: boolean) => void change(id, next)}
          />
        </SettingsRow>
      ))}
      {error && (
        <p className="rms-error" role="alert">
          {error}
        </p>
      )}
    </SettingsGroup>
  );
}
