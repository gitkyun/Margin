import { useState } from "react";
import { Choice } from "@/components/experience";
import { DateChip } from "@/components/log/DateChip";
import { SettingsGroup, SettingsRow } from "@/components/settings/settings-parts";
import { TimeField } from "@/components/ui/date-field";
import { Switch } from "@/components/ui/switch";
import { formatDate } from "@/lib/domain";
import { t } from "@/lib/i18n";
import {
  CADENCE_EVERY,
  CADENCE_WEEKDAYS,
  everyLabel,
  weekdayName,
  nextCadenceDate,
  readCadence,
  type MeetingCadence,
} from "@/lib/recurrence";
import { formatClock } from "@/lib/time-format";
import { friendlyError } from "@/lib/supabase";
import { useWorkspace } from "@/lib/workspace";
import "./meeting-cadence.css";

const DEFAULT_CADENCE: MeetingCadence = { weekday: 3, time: "14:00", every: 1 };

/**
 * 설정 › 이 연구 › 미팅 주기(IA v2 07 §1.3). 바꾸면 바로 연구에 저장하고,
 * '다음 미팅 잡기'를 열 때 날짜·시각을 미리 채우는 데만 씁니다.
 */
export function MeetingCadenceSection({ researchId }: { researchId?: string }) {
  const { data, user, mode, saveResearch } = useWorkspace();
  const research = data.researches.find((r) => r.id === researchId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!research) return null;
  const cadence = readCadence(research.meetingCadence);
  const hasPermission =
    research.ownerId === user.id ||
    data.members.some(
      (m) =>
        m.researchId === research.id &&
        m.userId === user.id &&
        m.status === "active",
    );
  const previewOnly = mode === "preview";
  const readOnly = !!research.archivedAt || previewOnly || !hasPermission;

  async function save(next: MeetingCadence | null) {
    if (!research || readOnly) return;
    setBusy(true);
    setError("");
    try {
      const { meetingCadence: _drop, ...rest } = research;
      await saveResearch(next ? { ...rest, meetingCadence: next } : rest);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  }
  const change = (patch: Partial<MeetingCadence>) =>
    cadence && !readOnly && void save({ ...cadence, ...patch });

  const next =
    cadence &&
    nextCadenceDate(
      cadence,
      data.meetings.filter((m) => m.researchId === research.id),
    );
  const readOnlyNotice = research.archivedAt
    ? t("보관한 연구는 미팅 주기를 바꿀 수 없어요.")
    : previewOnly
      ? t("미리보기에서는 미팅 주기를 바꿀 수 없어요.")
      : !hasPermission
        ? t("이 연구의 소유자와 공동연구자만 미팅 주기를 바꿀 수 있어요.")
        : "";
  const locked = busy || readOnly;
  return (
    <>
      {error && (
        <p className="rms-error" role="alert">
          {error}
        </p>
      )}
      <SettingsGroup
        note={
          readOnlyNotice ||
          t("‘다음 미팅 잡기’를 열 때 날짜를 미리 채워요. 미팅을 자동으로 만들지 않아요.")
        }
      >
        <SettingsRow toggle label={t("정해진 미팅 요일이 있어요")}>
          <Switch
            checked={!!cadence}
            disabled={locked}
            onCheckedChange={(on: boolean) => void save(on ? DEFAULT_CADENCE : null)}
          />
        </SettingsRow>
        {cadence && (
          <>
            <SettingsRow label={t("요일")}>
              <Choice
                compact
                label={t("요일")}
                value={String(cadence.weekday)}
                disabled={locked}
                options={CADENCE_WEEKDAYS.map((day) => ({
                  value: String(day),
                  label: weekdayName(day),
                }))}
                onChange={(value) => change({ weekday: Number(value) })}
              />
            </SettingsRow>
            <SettingsRow label={t("시각")}>
              <span className="meeting-cadence-time">
                <TimeField
                  aria-label={t("시각")}
                  value={cadence.time}
                  disabled={locked}
                  onChange={(time) => time && change({ time })}
                />
              </span>
            </SettingsRow>
            <SettingsRow label={t("간격")}>
              <Choice
                compact
                label={t("간격")}
                value={String(cadence.every)}
                disabled={locked}
                options={CADENCE_EVERY.map((every) => ({
                  value: String(every),
                  label: everyLabel(every),
                }))}
                onChange={(value) => change({ every: Number(value) })}
              />
            </SettingsRow>
          </>
        )}
      </SettingsGroup>
      {cadence && next && (
        <div className="meeting-cadence-next" aria-live="polite">
          <DateChip date={next} />
          <div>
            <span>{t("다음 차례")}</span>
            <strong>
              {t("{date} {time}", {
                date: formatDate(next),
                time: formatClock(cadence.time),
              })}
            </strong>
          </div>
        </div>
      )}
    </>
  );
}
