import { useRef, type AriaAttributes, type Ref } from "react";
import { t } from "@/lib/i18n";
import { DatePicker, TimePicker } from "@montage-ui/core";
import { timeFieldFormat } from "@/lib/time-format";
import { useMontagePickerLabels } from "./montage-labels";

/**
 * 날짜·시각 입력. 달력과 시각 목록은 Montage DatePicker·TimePicker가 맡습니다.
 * 값은 지금까지와 같은 문자열(날짜 `YYYY-MM-DD`, 시각 `HH:mm`)로 주고받아
 * 저장 형식과 DB 필드가 바뀌지 않습니다. 날짜는 현지 날짜 그대로 다룹니다(시간대 변환 없음).
 */
const pad = (n: number) => String(n).padStart(2, "0");

type PickerValue = Date | string | null | undefined;

function toDate(value: PickerValue): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function toDateKey(value: PickerValue): string {
  const date = toDate(value);
  if (!date) return "";
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function toTimeKey(value: PickerValue): string {
  const date = toDate(value);
  return date ? `${pad(date.getHours())}:${pad(date.getMinutes())}` : "";
}

/** `YYYY-MM-DD`를 그날 0시(현지)로. 두 자리 연도가 1900년대로 바뀌지 않게 setFullYear를 씁니다. */
export function fromDateKey(key: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(key);
  if (!match) return null;
  const date = new Date(2000, 0, 1);
  date.setFullYear(+match[1], +match[2] - 1, +match[3]);
  date.setHours(0, 0, 0, 0);
  return date;
}

/**
 * 저장해도 되는 날짜인지. 키보드로 연도를 고치는 동안 Montage는 `0020`·`1900`처럼 덜 쓴 연도도
 * 날짜로 내보내므로(2026-12-05 배포본 검수: 기한이 사라지거나 1900년이 됨), 1970~2199년만 받습니다.
 */
export function isSavableDateKey(key: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return false;
  const year = +match[1];
  return year >= 1970 && year <= 2199;
}

/** `HH:mm`을 오늘 그 시각(현지)으로 */
export function fromTimeKey(key: string): Date | null {
  const match = /^(\d{2}):(\d{2})/.exec(key);
  if (!match) return null;
  const date = new Date();
  date.setHours(+match[1], +match[2], 0, 0);
  return date;
}

type FieldProps = {
  value: string;
  onChange: (value: string) => void;
  id?: string;
  required?: boolean;
  disabled?: boolean;
  "aria-label"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: AriaAttributes["aria-invalid"];
  inputRef?: Ref<HTMLInputElement>;
  size?: "large" | "medium";
};

export function DateField({
  value,
  onChange,
  onCommit,
  size = "large",
  ...props
}: FieldProps & {
  /**
   * 입력을 마쳤을 때 한 번만 부릅니다: 달력에서 고름, 칸을 떠남, Enter.
   * 누르는 즉시 저장하는 칸(항목 상세의 기한)은 onChange 대신 이것으로 저장해야
   * 키보드로 연도를 고치는 동안의 덜 쓴 값이 저장되지 않습니다(2026-12-05 QA-01).
   * 칸을 비웠으면 ""로 부릅니다. 저장할 수 있는지는 `savable`로 알려 줍니다(1970~2199년).
   */
  onCommit?: (value: string, savable: boolean) => void;
}) {
  const latest = useRef(value);
  latest.current = value;
  const commit = (key: string) =>
    onCommit?.(key, key === "" || isSavableDateKey(key));
  const labels = useMontagePickerLabels(t("날짜 고르기"));
  return (
    <DatePicker
      {...props}
      {...labels}
      status={
        props["aria-invalid"] === true || props["aria-invalid"] === "true"
          ? "negative"
          : "normal"
      }
      size={size}
      width="100%"
      format="YYYY.MM.DD"
      placeholder="YYYY.MM.DD"
      value={fromDateKey(value)}
      onChange={(date) => {
        const key = toDateKey(date);
        latest.current = key;
        onChange(key);
      }}
      onChangeComplete={(date) => commit(toDateKey(date))}
      onBlur={() => commit(latest.current)}
      onKeyDown={(event) => {
        if (event.key === "Enter") commit(latest.current);
      }}
    />
  );
}

export function TimeField({
  value,
  onChange,
  size = "large",
  ...props
}: FieldProps) {
  const labels = useMontagePickerLabels(t("시각 고르기"));
  return (
    <TimePicker
      {...props}
      {...labels}
      status={
        props["aria-invalid"] === true || props["aria-invalid"] === "true"
          ? "negative"
          : "normal"
      }
      size={size}
      width="100%"
      {...timeFieldFormat()}
      value={fromTimeKey(value)}
      onChange={(date) => onChange(toTimeKey(date))}
    />
  );
}

/** `YYYY-MM-DDTHH:mm`(예전 datetime-local 값)을 날짜·시각 두 칸으로 */
export function DateTimeField({
  value,
  onChange,
  label,
  required,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  required?: boolean;
  disabled?: boolean;
}) {
  const [date = "", time = ""] = value.split("T");
  const join = (nextDate: string, nextTime: string) =>
    nextDate ? `${nextDate}T${nextTime || "00:00"}` : "";
  return (
    <span className="margin-date-time">
      <DateField
        aria-label={t("{label} 날짜", { label })}
        value={date}
        required={required}
        disabled={disabled}
        size="medium"
        onChange={(next) => onChange(join(next, time))}
      />
      <TimeField
        aria-label={t("{label} 시각", { label })}
        value={time}
        required={required}
        disabled={disabled || !date}
        size="medium"
        onChange={(next) => onChange(join(date, next))}
      />
    </span>
  );
}
