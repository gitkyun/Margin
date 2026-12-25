// @vitest-environment jsdom
import React from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ThemeProvider } from "@montage-ui/core";
import { emptyWorkspace, type WorkspaceData } from "../src/lib/domain";
import { reviewPermissions } from "../src/lib/review-permissions";
import { ReviewDetailPage } from "../src/pages/reviews/ReviewDetailPage";

const workspaceState = vi.hoisted(() => ({
  value: null as unknown,
}));

vi.mock("@/lib/workspace", () => ({
  useWorkspace: () => workspaceState.value,
}));

vi.mock("@/components/settings/SettingsDialog", () => ({
  SettingsDialog: () => null,
  useOpenSettings: () => vi.fn(),
}));

vi.mock("@/components/PdfViewer", () => ({
  PdfViewer: () => null,
}));


vi.mock("@/lib/use-media-query", () => ({
  useMediaQuery: () => false,
}));

vi.mock("@/lib/navigation-guard", () => ({
  useNavigationGuard: () => {},
  usePrepareLeave: () => undefined,
}));

afterEach(cleanup);

function buildWorkspace({
  includeResearch,
  includeProfessorMember,
}: {
  includeResearch: boolean;
  includeProfessorMember: boolean;
}): WorkspaceData {
  const data = emptyWorkspace();
  const stamp = "2026-11-22T05:00:00Z";
  if (includeResearch) {
    data.researches.push({
      id: "res-1",
      ownerId: "student-1",
      name: "대학원생 연구 도구 사용 경험",
      description: "",
      createdAt: stamp,
      updatedAt: stamp,
    });
  }
  if (includeProfessorMember) {
    data.members.push({
      researchId: "res-1",
      userId: "prof-1",
      role: "editor",
      name: "신정훈",
      email: "prof@example.com",
      status: "active",
    });
  }
  data.reviews.push({
    id: "req-1",
    researchId: "res-1",
    title: "2장 수정 내용 검토 요청",
    professorEmail: "prof@example.com",
    professorId: "prof-1",
    status: "shared",
    createdAt: stamp,
    updatedAt: stamp,
  });
  data.reviewItems.push({
    id: "item-1",
    requestId: "req-1",
    resultId: "result-1",
    title: "연구 질문 범위 조정",
  });
  data.rounds.push({
    id: "round-1",
    requestId: "req-1",
    itemId: "item-1",
    number: 1,
    title: "연구 질문 범위 조정",
    description: "연구 질문을 두 개로 좁혔습니다.",
    feedbackExcerpt: "",
    location: "",
    createdAt: stamp,
  });
  return data;
}

function renderReviewPage({
  userId,
  email,
  name,
  data,
  embedded = false,
}: {
  userId: string;
  email: string;
  name: string;
  data: WorkspaceData;
  embedded?: boolean;
}) {
  workspaceState.value = {
    data,
    user: { id: userId, email, name },
    mode: "connected",
    loading: false,
    error: null,
    refresh: vi.fn().mockResolvedValue(undefined),
    respond: vi.fn().mockResolvedValue(undefined),
    comment: vi.fn().mockResolvedValue(undefined),
    resolveComment: vi.fn().mockResolvedValue(undefined),
    updateComment: vi.fn().mockResolvedValue(undefined),
    deleteComment: vi.fn().mockResolvedValue(undefined),
    recheck: vi.fn().mockResolvedValue(undefined),
    setSharing: vi.fn().mockResolvedValue(undefined),
    markRead: vi.fn().mockResolvedValue(undefined),
    signOut: vi.fn().mockResolvedValue(undefined),
  };
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={["/reviews/req-1?item=item-1&round=round-1"]}>
        <Routes>
          <Route
            path="/reviews/:requestId"
            element={<ReviewDetailPage embedded={embedded} />}
          />
        </Routes>
      </MemoryRouter>
    </ThemeProvider>,
  );
}

describe("교수 검토 행동별 권한 판정 (U10-01)", () => {
  it("편집자 멤버인 교수도 이 검토의 지정 교수이면 응답 폼(라디오·저장 버튼)이 보인다", () => {
    const data = buildWorkspace({
      includeResearch: true,
      includeProfessorMember: true,
    });
    const perms = reviewPermissions(data.reviews[0], "prof-1", data);
    expect(perms.canManageResearch).toBe(true);
    expect(perms.isAssignedProfessor).toBe(true);
    expect(perms.canRespondLatest).toBe(true);

    renderReviewPage({
      userId: "prof-1",
      email: "prof@example.com",
      name: "신정훈",
      data,
      embedded: true,
    });

    expect(
      screen.getByRole("radio", { name: "수정 내용 확인" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("radio", { name: "추가 수정 필요" }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "검토 의견 저장" })).toBeTruthy();
  });

  it("멤버가 아닌 지정 교수도 기존처럼 응답 폼이 보인다", () => {
    const data = buildWorkspace({
      includeResearch: false,
      includeProfessorMember: false,
    });
    const perms = reviewPermissions(data.reviews[0], "prof-1", data);
    expect(perms.canManageResearch).toBe(false);
    expect(perms.isAssignedProfessor).toBe(true);
    expect(perms.canRespondLatest).toBe(true);

    renderReviewPage({
      userId: "prof-1",
      email: "prof@example.com",
      name: "신정훈",
      data,
      embedded: false,
    });

    expect(
      screen.getByRole("radio", { name: "수정 내용 확인" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("radio", { name: "추가 수정 필요" }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "검토 의견 저장" })).toBeTruthy();
  });

  it("학생 소유자는 응답 폼 없이 기존 안내 문구만 보인다", () => {
    const data = buildWorkspace({
      includeResearch: true,
      includeProfessorMember: true,
    });
    const perms = reviewPermissions(data.reviews[0], "student-1", data);
    expect(perms.canManageResearch).toBe(true);
    expect(perms.isAssignedProfessor).toBe(false);
    expect(perms.canRespondLatest).toBe(false);

    renderReviewPage({
      userId: "student-1",
      email: "student@example.com",
      name: "김학생",
      data,
      embedded: true,
    });

    expect(screen.queryByRole("radio", { name: "수정 내용 확인" })).toBeNull();
    expect(screen.getByText("교수님 의견은 여기에 보여요.")).toBeTruthy();
  });
});

function addSuggestion(data: WorkspaceData, statusAuthor?: string) {
  const at = (m: number) => `2026-11-22T06:0${m}:00Z`;
  data.comments.push({
    id: "c-suggest",
    roundId: "round-1",
    userId: "prof-1",
    authorName: "신정훈",
    body: '[p.1 @ 10%,10%][suggest]\n수정 제안: 참여자들은 → 연구 참여자는\n{"quote":"참여자들은","replacement":"연구 참여자는"}',
    resolved: false,
    createdAt: at(1),
  });
  if (statusAuthor)
    data.comments.push({
      id: "c-status",
      roundId: "round-1",
      userId: statusAuthor,
      authorName: statusAuthor === "prof-1" ? "신정훈" : "김학생",
      body: "[suggest-status:applied]",
      parentId: "c-suggest",
      resolved: false,
      createdAt: at(2),
    });
}

function firstRoundAction(container: HTMLElement) {
  return container.querySelector(".review-round-actions")?.firstElementChild;
}

describe("교수 수정 제안 처리와 공유 중지 댓글 (QA-66·QA-67)", () => {
  it("교수님이 처리 꼬리표를 답글로 적어도 제안 상태는 바뀌지 않는다", () => {
    const data = buildWorkspace({ includeResearch: true, includeProfessorMember: false });
    addSuggestion(data, "prof-1");
    const { container } = renderReviewPage({
      userId: "student-1",
      email: "student@example.com",
      name: "김학생",
      data,
      embedded: true,
    });
    expect(screen.getByRole("button", { name: "반영했어요" })).toBeTruthy();
    expect(screen.queryByText("반영함")).toBeNull();
    // 처리하지 않은 제안이 있으면 [다시 확인 요청]은 차수 선택 뒤에 있어요.
    expect(firstRoundAction(container)?.textContent).not.toContain("다시 확인 요청");
  });

  it("학생이 제안을 모두 처리하면 [다시 확인 요청]이 맨 앞에 온다", () => {
    const data = buildWorkspace({ includeResearch: true, includeProfessorMember: false });
    addSuggestion(data, "student-1");
    const { container } = renderReviewPage({
      userId: "student-1",
      email: "student@example.com",
      name: "김학생",
      data,
      embedded: true,
    });
    expect(screen.getByText("반영함")).toBeTruthy();
    expect(firstRoundAction(container)?.textContent).toContain("다시 확인 요청");
  });

  it("이전 차수를 보는 동안에는 댓글 칸을 두지 않고, 어디에 남기는지 알려 준다", () => {
    const data = buildWorkspace({
      includeResearch: true,
      includeProfessorMember: false,
    });
    data.rounds.push({
      ...data.rounds[0],
      id: "round-2",
      number: 2,
      createdAt: "2026-11-25T05:00:00Z",
    });
    renderReviewPage({
      userId: "student-1",
      email: "student@example.com",
      name: "김학생",
      data,
    });
    expect(screen.queryByRole("button", { name: "댓글 남기기" })).toBeNull();
    expect(screen.getByText("새 댓글은 최신 검토에서 남겨요.")).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", { name: "최신 2차 검토 열기" }),
    );
    expect(screen.getByRole("button", { name: "댓글 남기기" })).toBeTruthy();
  });

  it("공유를 중지해도 보낸 쪽은 서버 규칙대로 댓글을 남길 수 있고, 교수는 열 수 없다", () => {
    const data = buildWorkspace({ includeResearch: true, includeProfessorMember: false });
    data.reviews[0].status = "stopped";
    const sender = reviewPermissions(data.reviews[0], "student-1", data);
    expect(sender.canWrite).toBe(false);
    expect(sender.canComment).toBe(true);
    const professor = reviewPermissions(data.reviews[0], "prof-1", data);
    expect(professor.canRead).toBe(false);
    expect(professor.canComment).toBe(false);

    renderReviewPage({
      userId: "student-1",
      email: "student@example.com",
      name: "김학생",
      data,
      embedded: true,
    });
    expect(screen.getByLabelText("검토 댓글")).toBeTruthy();
    expect(
      screen.getByText(
        "공유를 중지한 동안 남긴 댓글은 다시 공유하면 교수님도 볼 수 있어요.",
      ),
    ).toBeTruthy();
  });
});
