import { SegmentedControl } from "@/components/ui/segmented";
import { LANGUAGES, currentLang, setLang, t, type Lang } from "@/lib/i18n";

export function LanguageSwitch() {
  return (
    <SegmentedControl
      label={t("화면 언어")}
      value={currentLang()}
      size="small"
      onValueChange={(value) => setLang(value as Lang)}
      options={LANGUAGES.map(({ value, label }) => ({ value, label }))}
    />
  );
}
