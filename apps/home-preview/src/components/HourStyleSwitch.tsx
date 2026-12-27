import { useState } from "react";
import { SettingsRow } from "@/components/settings/settings-parts";
import { SegmentedControl } from "@/components/ui/segmented";
import { t } from "@/lib/i18n";
import {
  formatClock,
  hourStyle,
  readHourPreference,
  saveHourPreference,
  type HourPreference,
} from "@/lib/time-format";

export function HourStyleSwitch() {
  const [preference, setPreference] = useState(readHourPreference);
  return (
    <SettingsRow
      stack
      label={t("시간 형식")}
      hint={
        <span role="status">
          {t("예시 {time}", { time: formatClock("14:30", hourStyle()) })}
        </span>
      }
    >
      <SegmentedControl
        label={t("시간 형식")}
        value={preference}
        size="small"
        onValueChange={(value) => {
          saveHourPreference(value as HourPreference);
          setPreference(value as HourPreference);
        }}
        options={[
          { value: "24h", label: t("24시간제") },
          { value: "12h", label: t("12시간제") },
          { value: "auto", label: t("기기 설정 따르기") },
        ]}
      />
    </SettingsRow>
  );
}
