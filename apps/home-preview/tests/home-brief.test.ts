import { describe, expect, it } from "vitest";
import {
  carryItems,
  daysUntil,
  lastSaid,
  meetingOrdinal,
  previousMeeting,
} from "@/lib/home-brief";

const meeting = (id: string, date: string, extra: object = {}) =>
  ({
    id,
    researchId: "r",
    title: `${id} 미팅`,
    date,
    status: "recorded",
    taskIds: [],
    questionIds: [],
    ...extra,
  }) as never;

describe("홈 한 장 요약(피그마 프레임 993:285)", () => {
  it("다음 미팅까지 남은 날을 센다", () => {
    expect(daysUntil("2026-12-08", "2026-12-05")).toBe(3);
    expect(daysUntil("2026-12-05", "2026-12-05")).toBe(0);
    expect(daysUntil(null, "2026-12-05")).toBeNull();
  });

  it("지난 기록은 다음 미팅 날 이전에 끝난 가장 최근 기록이다", () => {
    const next = meeting("n", "2026-12-08", { status: "preparing" });
    const meetings = [
      meeting("a", "2026-11-20"),
      meeting("b", "2026-12-01"),
      meeting("c", "2026-12-10"),
      meeting("x", "2026-12-03", { archivedAt: "2026-12-04" }),
      next,
    ];
    expect((previousMeeting(meetings, next) as { id: string }).id).toBe("b");
  });

  it("말씀 번호는 제목의 '제N차'를 먼저 쓰고, 없으면 날짜 순서를 쓴다", () => {
    const meetings = [meeting("a", "2026-11-01"), meeting("b", "2026-11-15")];
    expect(
      meetingOrdinal(
        meeting("t", "2026-11-01", { title: "제6차 논문 지도" }),
        meetings,
      ),
    ).toBe(6);
    expect(meetingOrdinal(meetings[1], meetings)).toBe(2);
  });

  it("가져갈 것은 이어 둔 할 일과 질문이고, 보관한 것은 뺀다", () => {
    const next = meeting("n", "2026-12-08", {
      status: "preparing",
      taskIds: ["t1", "t2"],
      questionIds: ["q1"],
    });
    const items = carryItems(
      next,
      [
        { id: "t1", title: "표 정리", status: "done" },
        { id: "t2", title: "보관", status: "todo", archivedAt: "x" },
      ] as never,
      [{ id: "q1", text: "범위를 줄여도 될까요?", status: "open" }] as never,
    );
    expect(items.map(({ kind, title, done }) => [kind, title, done])).toEqual([
      ["task", "표 정리", true],
      ["question", "범위를 줄여도 될까요?", false],
    ]);
  });

  it("지난번 말씀은 지난 기록의 피드백을 순서대로 번호 매기고 처리 상태를 붙인다", () => {
    const previous = meeting("p", "2026-12-01", { title: "제5차 지도" });
    const said = lastSaid(
      previous,
      [
        {
          id: "f2",
          meetingId: "p",
          status: "unprocessed",
          createdAt: "2026-12-01T02",
        },
        {
          id: "f1",
          meetingId: "p",
          status: "held",
          createdAt: "2026-12-01T01",
        },
        {
          id: "f3",
          meetingId: "other",
          status: "unprocessed",
          createdAt: "2026-12-01T03",
        },
      ] as never,
      [previous],
    );
    expect(said.map(({ label, state }) => [label, state])).toEqual([
      ["5-1", "held"],
      ["5-2", "left"],
    ]);
    expect(lastSaid(undefined, [], [])).toEqual([]);
  });
});
