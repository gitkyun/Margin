/**
 * 시간 조율 추천 시간(2026-12-20, D-DS-22).
 * 토스 프로덕트 디자이너 챌린지 2026의 합격작처럼, 정하는 사람이 모든 사람의 표를 훑지 않아도
 * '가장 많은 사람이 되는 시간'을 먼저 보여 줘요. 데이터 계약(MeetingPoll)은 그대로예요.
 */
import type { MeetingPoll } from "./domain";

type PollOption = MeetingPoll["options"][number];
type PollParticipant = MeetingPoll["participants"][number];

export interface PollRecommendation {
  option: PollOption;
  /** 가능하다고 고른 사람 수 */
  count: number;
  /** 초대된 사람 수 */
  total: number;
  /** 초대된 사람이 모두 가능 */
  everyone: boolean;
  /** 이 시간을 고르지 않은 사람 이름(초대 순서) */
  missing: string[];
}

/**
 * 가능한 사람이 많은 순서, 같으면 이른 시간 순서로 최대 limit개를 골라요.
 * 아무도 고르지 않은 시간과 이미 지난 시간은 빼요.
 */
export function recommendPollOptions(
  options: readonly PollOption[],
  participants: readonly PollParticipant[],
  now: Date = new Date(),
  limit = 3,
): PollRecommendation[] {
  const total = participants.length;
  return options
    .map((option) => {
      const start = new Date(option.start).getTime();
      const yes = participants.filter((p) => p.available.includes(option.id));
      return {
        option,
        start,
        count: yes.length,
        total,
        everyone: total > 0 && yes.length === total,
        missing: participants
          .filter((p) => !p.available.includes(option.id))
          .map((p) => p.name),
      };
    })
    .filter(
      (item) =>
        item.count > 0 &&
        !Number.isNaN(item.start) &&
        item.start >= now.getTime(),
    )
    .sort((a, b) => b.count - a.count || a.start - b.start)
    .slice(0, Math.max(0, limit))
    .map(({ start: _start, ...rest }) => rest);
}
