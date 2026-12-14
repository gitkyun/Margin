import { Button } from "@/components/ui/button";
import { DisplayOptions } from "./DisplayOptions";
import { Icon } from "@/components/icons";
import { useTheme, type ThemePreference } from "@/lib/theme";
import { t } from "@/lib/i18n";

export function ThemeSwitch({ compact = false }: { compact?: boolean }) {
  const { theme, resolvedTheme, setTheme } = useTheme();
  if (compact) {
    return (
      <DisplayOptions<ThemePreference>
        label={t("화면 테마")}
        value={theme}
        onChange={setTheme}
        options={[
          { value: "light", label: t("라이트") },
          { value: "dark", label: t("다크") },
          { value: "system", label: t("시스템") },
        ]}
      />
    );
  }
  const dark = resolvedTheme === "dark";
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={t("테마 전환")}
      aria-pressed={dark}
      onClick={() => setTheme(dark ? "light" : "dark")}
    >
      <Icon name={dark ? "moon" : "sun"} size={16} />
    </Button>
  );
}
