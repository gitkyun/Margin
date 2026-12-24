import { t } from "@/lib/i18n";
import "./log.css";

/** 달력 한 장 모양의 날짜 칸. 미팅 목록과 머리의 날짜 칸과 같은 그림입니다. */
export function DateChip({ date }: { date: string }) {
  const [, month, day] = date.split("-").map(Number);
  return (
    <span className="log-date" aria-hidden="true">
      <span>{t("{month}월", { month })}</span>
      <b>{day}</b>
    </span>
  );
}
