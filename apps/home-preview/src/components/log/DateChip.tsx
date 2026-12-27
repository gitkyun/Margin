import { t } from "@/lib/i18n";
import { Icon } from "@/components/icons";
import "./log.css";

/** 달력 한 장 모양의 날짜 칸. 미팅 목록과 머리의 날짜 칸과 같은 그림입니다. */
export function DateChip({ date }: { date: string }) {
  // 날짜만 읽습니다(저장 시각이 붙은 값도 옴). 날짜가 없으면 숫자 자리에 달력 그림을 둬요.
  const [, month, day] = date.slice(0, 10).split("-").map(Number);
  if (!month || !day)
    return (
      <span className="log-date" aria-hidden="true">
        <span>&nbsp;</span>
        <b>
          <Icon name="calendar" size={18} />
        </b>
      </span>
    );
  return (
    <span className="log-date" aria-hidden="true">
      <span>{t("{month}월", { month })}</span>
      <b>{day}</b>
    </span>
  );
}
