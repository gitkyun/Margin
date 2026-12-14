import { describe, expect, it } from "vitest";
import {
  carryItems,
  togglePrepared,
  daysUntil,
  homeReply,
  homeTasks,
  lastSaid,
  meetingOrdinal,
  previousMeeting,
  sentReviews,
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
    expect(
      meetingOrdinal(
        meeting("j", "2026-11-01", { title: "第5回 論文指導" }),
        meetings,
      ),
    ).toBe(5);
    expect(
      meetingOrdinal(
        meeting("w", "2026-11-01", { title: "第５回 論文指導" }),
        meetings,
      ),
    ).toBe(5);
    // 회차가 아닌 '第2章'은 날짜 순서로 셉니다.
    expect(
      meetingOrdinal(
        { ...meetings[1]!, title: "第2章の検討" },
        meetings,
      ),
    ).toBe(2);
    expect(meetingOrdinal(meetings[1], meetings)).toBe(2);
  });

  it("가져갈 것은 이어 둔 할 일과 질문이고, 보관한 것은 뺀다", () => {
    const next = meeting("n", "2026-12-08", {
      status: "preparing",
      taskIds: ["t1", "t2"],
      questionIds: ["q1"],
      preparedIds: ["q1"],
    });
    const items = carryItems(
      next,
      [
        { id: "t1", title: "표 정리", status: "done" },
        { id: "t2", title: "보관", status: "todo", archivedAt: "x" },
      ] as never,
      [{ id: "q1", text: "범위를 줄여도 될까요?", status: "open" }] as never,
    );
    // 준비함은 미팅의 preparedIds로만 정해요. 끝낸 할 일이라고 준비한 것으로 치지 않아요.
    expect(items.map(({ kind, title, ready }) => [kind, title, ready])).toEqual(
      [
        ["task", "표 정리", false],
        ["question", "범위를 줄여도 될까요?", true],
      ],
    );
  });

  it("준비함 표시는 할 일 상태를 건드리지 않고 미팅에만 남는다", () => {
    const next = meeting("n", "2026-12-08", {
      taskIds: ["t1"],
      questionIds: [],
      preparedIds: ["gone"],
    });
    const on = togglePrepared(next, "t1");
    expect(on.preparedIds).toEqual(["t1"]);
    expect(togglePrepared(on, "t1").preparedIds).toEqual([]);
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

  it("할 일 카드는 가져갈 것에 든 할 일을 빼고 기한 가까운 순(기한 없는 것은 뒤)", () => {
    const tasks = [
      { id: "a", dueDate: null, createdAt: "1" },
      { id: "b", dueDate: "2026-12-09", createdAt: "2" },
      { id: "c", dueDate: "2026-12-06", createdAt: "3" },
      { id: "d", dueDate: "2026-12-01", createdAt: "4" },
    ] as never;
    expect(homeTasks(tasks, ["d"]).map((task) => task.id)).toEqual([
      "c",
      "b",
      "a",
    ]);
  });

  it("교수님께 보낸 것은 초안을 빼고 최근에 보낸 순, 읽음은 응답 전으로 두고 답장과 확인을 구분한다", () => {
    const data = {
      reviews: [
        {
          id: "r1",
          researchId: "r",
          status: "shared",
          createdAt: "2026-11-10",
        },
        {
          id: "r2",
          researchId: "r",
          status: "shared",
          createdAt: "2026-11-12",
        },
        {
          id: "r3",
          researchId: "r",
          status: "shared",
          createdAt: "2026-11-20",
        },
        {
          id: "r4",
          researchId: "r",
          status: "shared",
          createdAt: "2026-11-24",
        },
        { id: "r5", researchId: "r", status: "draft", createdAt: "2026-11-30" },
        {
          id: "x",
          researchId: "other",
          status: "shared",
          createdAt: "2026-11-30",
        },
      ],
      reviewItems: [
        { id: "i2", requestId: "r2" },
        { id: "i3", requestId: "r3" },
      ],
      rounds: [
        {
          id: "o2",
          requestId: "r2",
          itemId: "i2",
          number: 1,
          createdAt: "2026-11-12",
        },
        {
          id: "o3",
          requestId: "r3",
          itemId: "i3",
          number: 1,
          createdAt: "2026-11-20",
        },
      ],
      responses: [
        {
          id: "p2",
          roundId: "o2",
          result: "confirmed",
          updatedAt: "2026-11-13",
        },
      ],
      reads: [{ roundId: "o3", userId: "prof", lastSeenAt: "2026-11-21" }],
    } as never;
    const sent = sentReviews(data, "r", "me", [{ requestId: "r4" }]);
    expect(
      sent.map(({ request, state, replies }) => [request.id, state, replies]),
    ).toEqual([
      ["r4", "reply", 1],
      ["r3", "waiting", 0],
      ["r2", "confirmed", 0],
      ["r1", "waiting", 0],
    ]);
  });
});

describe("topRows", () => {
  it("남은 것을 먼저 3줄까지 고르고 원래 순서를 지킨다", async () => {
    const { topRows } = await import("@/lib/home-brief");
    const rows = [
      { id: 1, open: false },
      { id: 2, open: true },
      { id: 3, open: false },
      { id: 4, open: true },
      { id: 5, open: false },
    ];
    expect(topRows(rows, 3, (row) => row.open).map((row) => row.id)).toEqual([
      1, 2, 4,
    ]);
    expect(topRows(rows.slice(0, 2), 3, (row) => row.open)).toHaveLength(2);
  });
});

describe("보낸 검토에서 의견으로 이동", () => {
  const item = { request: { id: "q" } as never, round: 2 };
  const reply = (roundNumber: number, page: number, readAt?: string) =>
    ({ requestId: "q", kind: "response", roundNumber, page, readAt }) as never;
  it("읽지 않은 이번 차수의 의견 하나가 있으면 그 쪽을 연다", () => {
    expect(homeReply(item, [reply(2, 3, "read"), reply(2, 9)])?.page).toBe(9);
    expect(homeReply(item, [reply(2, 5, "read")])?.page).toBe(5);
  });
  it("이전 차수나 서로 다른 두 의견을 임의로 고르지 않는다", () => {
    expect(homeReply(item, [reply(1, 5)])).toBeUndefined();
    expect(homeReply(item, [reply(2, 3), reply(2, 6)])).toBeUndefined();
    expect(homeReply(item, [])).toBeUndefined();
  });
});
