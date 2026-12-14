import { t } from "@/lib/i18n";
import type { MeetingPoll } from "@/lib/domain";
import { clockKey, dateKey, formatInstant, formatTime } from "@/lib/datetime";
import AISchedule, {
  type ScheduleSlot,
} from "@/components/kokonut/ai-schedule";

export interface AvailabilityGridProps {
  poll: MeetingPoll;
  available: readonly string[];
  editable: boolean;
  onToggle(optionId: string, next: boolean): void;
  describedBy?: string;
}

/** 한국 시간 시각을 시 단위 소수로(14:30 → 14.5) */
function hourOf(value: string): number {
  const [hour, minute] = clockKey(value).split(":").map(Number);
  return hour + minute / 60;
}

/** Kokonut AI Schedule 원본 카드에 실제 후보·참여자 응답을 연결합니다. */
export function AvailabilityGrid({
  poll,
  available,
  editable,
  onToggle,
  describedBy,
}: AvailabilityGridProps) {
  const total = poll.participants.length;
  // 공동 일정이라 기기와 관계없이 한국 시간으로 보여 줘요(D24, lib/datetime).
  const slots: ScheduleSlot[] = poll.options.map((option) => {
    const at: [number, number] = [hourOf(option.start), hourOf(option.end)];
    const count = poll.participants.filter((person) =>
      person.available.includes(option.id),
    ).length;
    return {
      id: option.id,
      weekday: formatInstant(option.start, { weekday: "short" }),
      month: formatInstant(option.start, { month: "short" }),
      day: Number(dateKey(option.start).slice(8, 10)),
      time: `${formatTime(option.start)} – ${formatTime(option.end)}`,
      at,
      you: available.includes(option.id) ? [] : [at],
      them: count === total ? [] : [at],
      note: t("{count}/{total}명 가능", { count, total }),
    };
  });
  if (!slots.length) return null;
  return (
    <div aria-describedby={describedBy}>
      <AISchedule
        key={`${poll.id}:${poll.selectedOptionId ?? ""}`}
        slots={slots}
        title={poll.title}
        duration={t("시간 조율")}
        timezone={t("한국 시간")}
        with={{
          name: t("참여자 {count}명", { count: total }),
          initials: String(total),
        }}
        me={{ name: t("내 선택"), initials: t("나") }}
        confirmedSlotId={poll.selectedOptionId ?? undefined}
        availability={{ ids: available, disabled: !editable, onToggle }}
      />
    </div>
  );
}
