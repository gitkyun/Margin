// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ActivityEvent } from "@/lib/domain";
import type { ReviewNotification } from "@/lib/notifications";

const markEvent = vi.fn(async () => {}),
  markEvents = vi.fn(async () => {});
vi.mock("@/lib/experience", () => ({ useExperience: () => ({ markEvent, markEvents }) }));
import { NotificationsSheet, buildNotices } from "./NotificationsSheet";

const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();
const event = (id: string, hours: number, more: Partial<ActivityEvent> = {}): ActivityEvent => ({
  id,
  researchId: "r1",
  actorId: "u2",
  actorName: "박연구",
  title: "새 기록이 추가되었습니다",
  message: `기록 ${id}`,
  href: `/r/r1/tasks/${id}`,
  createdAt: hoursAgo(hours),
  kind: "tasks",
  ...more,
});
const review = (id: string, hours: number, more: Partial<ReviewNotification> = {}): ReviewNotification => ({
  id,
  kind: "response",
  requestId: "q1",
  researchId: "r1",
  roundId: `round-${id}`,
  itemId: "i1",
  roundNumber: 1,
  title: "비교표 수정본",
  message: "교수님이 추가 수정을 요청했어요.",
  tone: "amber",
  createdAt: hoursAgo(hours),
  ...more,
});
const show = (events: ActivityEvent[], reviews: ReviewNotification[]) =>
  render(
    <MemoryRouter>
      <NotificationsSheet open onOpenChange={() => {}} events={events} reviews={reviews} />
    </MemoryRouter>,
  );

describe("알림 창", () => {
  beforeEach(() => {
    markEvent.mockClear();
    markEvents.mockClear();
  });
  afterEach(cleanup);

  it("활동 알림과 검토 알림을 섞어 새것부터 놓는다", () => {
    const order = buildNotices([event("a", 200), event("b", 1)], [review("c", 50)], markEvent);
    expect(order.map((notice) => notice.id)).toEqual(["b", "c", "a"]);
    expect(order[1].title).toBe("교수님이 추가 수정을 요청했어요");
  });

  it("모두 읽음은 창에 보이는 안 읽은 활동 알림만 넘기고 교수님 답장은 남긴다", async () => {
    show([event("a", 1), event("b", 2, { readAt: hoursAgo(1) })], [review("c", 3)]);
    fireEvent.click(screen.getByRole("button", { name: "모두 읽음" }));
    await waitFor(() => expect(markEvents).toHaveBeenCalledWith(["a"]));
  });

  it("남은 것이 교수님 답장뿐이면 모두 읽음을 보이지 않는다", () => {
    show([], [review("c", 3)]);
    expect(screen.queryByRole("button", { name: "모두 읽음" })).toBeNull();
    expect(screen.getByRole("link", { name: /추가 수정을 요청했어요/ })).toBeTruthy();
  });

  it("안 읽은 것이 없으면 전체를 열고 모두 읽음을 숨긴다", () => {
    show([event("a", 1, { readAt: hoursAgo(0) })], []);
    expect(screen.queryByRole("button", { name: "모두 읽음" })).toBeNull();
    expect(screen.getByRole("link", { name: /새 기록을 추가했어요/ })).toBeTruthy();
  });

  it("줄을 누르면 그 알림만 읽은 것으로 둔다", () => {
    show([event("a", 1)], []);
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("link"));
    expect(markEvent).toHaveBeenCalledWith("a");
  });
});
