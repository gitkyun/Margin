import { describe, expect, it } from "vitest";
import { pollChoices, recommendPollOptions } from "./poll-recommend";

const now = new Date("2026-12-20T00:00:00+09:00");
const options = [
  { id: "a", start: "2026-12-22T10:00:00+09:00", end: "2026-12-22T11:00:00+09:00" },
  { id: "b", start: "2026-12-23T14:00:00+09:00", end: "2026-12-23T15:00:00+09:00" },
  { id: "c", start: "2026-12-21T14:00:00+09:00", end: "2026-12-21T15:00:00+09:00" },
  { id: "d", start: "2026-12-24T09:00:00+09:00", end: "2026-12-24T10:00:00+09:00" },
  { id: "past", start: "2026-12-19T10:00:00+09:00", end: "2026-12-19T11:00:00+09:00" },
];
const people = [
  { userId: "1", name: "김민지", email: "1@example.invalid", available: ["a", "b", "c", "past"] },
  { userId: "2", name: "이서준", email: "2@example.invalid", available: ["b", "c", "past"] },
  { userId: "3", name: "박교수", email: "3@example.invalid", available: ["b", "past"] },
];

describe("시간 조율 추천 시간", () => {
  it("가능한 사람이 많은 순서, 같으면 이른 시간 순서로 세 개까지 고른다", () => {
    const picks = recommendPollOptions(options, people, now);
    expect(picks.map((p) => p.option.id)).toEqual(["b", "c", "a"]);
    expect(picks[0]).toMatchObject({ count: 3, total: 3, everyone: true, missing: [] });
    expect(picks[1]).toMatchObject({ count: 2, everyone: false, missing: ["박교수"] });
    expect(picks[2].missing).toEqual(["이서준", "박교수"]);
  });

  it("아무도 고르지 않은 시간과 지난 시간은 빼고, 개수 제한을 지킨다", () => {
    expect(recommendPollOptions(options, people, now, 10).map((p) => p.option.id)).toEqual([
      "b",
      "c",
      "a",
    ]);
    expect(recommendPollOptions(options, people, now, 1)).toHaveLength(1);
  });

  it("아무도 답하지 않았으면 추천이 없다", () => {
    const blank = people.map((p) => ({ ...p, available: [] }));
    expect(recommendPollOptions(options, blank, now)).toEqual([]);
    expect(recommendPollOptions(options, [], now)).toEqual([]);
  });
});

describe("시간 조율 화면의 후보 목록", () => {
  it("추천한 시간은 나머지 목록에 다시 나오지 않고, 모든 후보가 한 번씩 나온다", () => {
    const { recommended, others } = pollChoices(
      { options, participants: people, status: "open" },
      now,
    );
    expect(recommended.map((item) => item.option.id)).toEqual(["b", "c", "a"]);
    expect(others.map((item) => item.option.id)).toEqual(["d", "past"]);
  });

  it("조율이 끝나면 추천 없이 후보를 원래 순서로 둔다", () => {
    const { recommended, others } = pollChoices(
      { options, participants: people, status: "confirmed" },
      now,
    );
    expect(recommended).toEqual([]);
    expect(others.map((item) => item.option.id)).toEqual(options.map((o) => o.id));
  });
});
