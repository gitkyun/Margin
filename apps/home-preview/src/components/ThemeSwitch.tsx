import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented";
import { Icon } from "@/components/icons";
import { useTheme, type ThemePreference } from "@/lib/theme";
import { t } from "@/lib/i18n";

/**
 * 테마 고르기(W11: Kokonut SwitchButton·ProfileThemeRow → 패딩 부품).
 * compact: 설정 화면의 라이트·다크·시스템 세그먼트(같은 설정의 보기 전환이므로 세그먼트).
 * 기본: 아이콘 하나로 라이트↔다크를 바꾸는 버튼.
 */
export function ThemeSwitch({ compact = false }: { compact?: boolean }) {
  const { theme, resolvedTheme, setTheme } = useTheme();
  if (compact) {
    return (
      <SegmentedControl
        label={t("화면 테마")}
        size="small"
        value={theme}
        onValueChange={(value) => setTheme(value as ThemePreference)}
        options={[
          { value: "light", label: t("라이트"), icon: <Icon name="sun" size={14} /> },
          { value: "dark", label: t("다크"), icon: <Icon name="moon" size={14} /> },
          { value: "system", label: t("시스템"), icon: <Icon name="monitor" size={14} /> },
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
