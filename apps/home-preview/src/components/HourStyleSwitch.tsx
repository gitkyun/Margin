import { useState } from "react";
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
    <section className="display-row">
      <div>
        <h3>{t("시각 표기")}</h3>
        <p role="status" className="display-time">
          {t("미팅 시작 시각 예시 · {time}", {
            time: formatClock("14:30", hourStyle()),
          })}
        </p>
      </div>
      <SegmentedControl
        label={t("시각 표기")}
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
    </section>
  );
}
