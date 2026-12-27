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

function tally(
  option: PollOption,
  participants: readonly PollParticipant[],
): PollRecommendation {
  const total = participants.length;
  const count = participants.filter((p) => p.available.includes(option.id)).length;
  return {
    option,
    count,
    total,
    everyone: total > 0 && count === total,
    missing: participants
      .filter((p) => !p.available.includes(option.id))
      .map((p) => p.name),
  };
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
  return options
    .map((option) => tally(option, participants))
    .filter(
      (item) =>
        item.count > 0 && new Date(item.option.start).getTime() >= now.getTime(),
    )
    .sort(
      (a, b) =>
        b.count - a.count ||
        new Date(a.option.start).getTime() - new Date(b.option.start).getTime(),
    )
    .slice(0, Math.max(0, limit));
}

/** 화면에 그릴 후보: 추천 시간과 나머지. 한 후보는 한 번만 나와요. 조율이 끝났으면 모두 나머지로 둡니다. */
export function pollChoices(
  poll: Pick<MeetingPoll, "options" | "participants" | "status">,
  now: Date = new Date(),
): { recommended: PollRecommendation[]; others: PollRecommendation[] } {
  const recommended =
    poll.status === "open"
      ? recommendPollOptions(poll.options, poll.participants, now)
      : [];
  const shown = new Set(recommended.map((item) => item.option.id));
  return {
    recommended,
    others: poll.options
      .filter((option) => !shown.has(option.id))
      .map((option) => tally(option, poll.participants)),
  };
}
