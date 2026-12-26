// @vitest-environment jsdom
import React from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { ThemeProvider } from "@montage-ui/core";
import { emptyWorkspace, type WorkspaceData } from "../src/lib/domain";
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
  PdfViewer: ({ pinMode }: { pinMode?: boolean }) => (
    <div data-testid="pdf-viewer" data-pin-mode={String(!!pinMode)} />
  ),
}));


vi.mock("@/lib/use-media-query", () => ({
  useMediaQuery: () => false,
}));

vi.mock("@/lib/navigation-guard", () => ({
  useNavigationGuard: () => {},
  usePrepareLeave: () => undefined,
}));

afterEach(cleanup);

function makeData(): WorkspaceData {
  const data = emptyWorkspace();
  const stamp = "2026-11-22T05:00:00Z";
  data.researches.push({
    id: "res-1",
    ownerId: "student-1",
    name: "연구 A",
    description: "",
    createdAt: stamp,
    updatedAt: stamp,
  });
  data.members.push({
    researchId: "res-1",
    userId: "prof-1",
    role: "editor",
    name: "교수님",
    email: "prof@example.com",
    status: "active",
  });
  data.versions.push({
    id: "ver-1",
    researchId: "res-1",
    materialId: "mat-1",
    number: 1,
    fileName: "draft-v1.pdf",
    storagePath: "p/draft-v1.pdf",
    size: 1000,
    mimeType: "application/pdf",
    createdAt: stamp,
    updatedAt: stamp,
  });
  data.results.push({
    id: "result-1",
    researchId: "res-1",
    title: "2장 수정",
    description: "표 2를 보완했어요.",
    kind: "document",
    versionId: "ver-1",
    location: "p.3",
    feedbackIds: [],
    createdAt: stamp,
    updatedAt: stamp,
  });
  data.reviews.push({
    id: "req-1",
    researchId: "res-1",
    title: "2장 검토 요청",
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
    title: "2장 수정",
  });
  data.rounds.push({
    id: "round-1",
    requestId: "req-1",
    itemId: "item-1",
    number: 1,
    title: "2장 수정",
    description: "표 2를 보완했어요.",
    feedbackExcerpt: "",
    location: "p.3",
    versionId: "ver-1",
    fileName: "draft-v1.pdf",
    storagePath: "p/draft-v1.pdf",
    createdAt: stamp,
  });
  data.responses.push({
    id: "resp-1",
    roundId: "round-1",
    userId: "prof-1",
    result: "changes_requested",
    comment: "범례를 보완해 주세요.",
    createdAt: stamp,
    updatedAt: "2026-11-22T06:00:00Z",
  });
  return data;
}

function renderDetail({
  data,
  userId = "student-1",
  embedded = true,
  setSharing = vi.fn().mockResolvedValue(undefined),
  recheck = vi.fn().mockResolvedValue(undefined),
  responseHistory = vi.fn().mockResolvedValue([]),
}: {
  data: WorkspaceData;
  userId?: string;
  embedded?: boolean;
  setSharing?: ReturnType<typeof vi.fn>;
  recheck?: ReturnType<typeof vi.fn>;
  responseHistory?: ReturnType<typeof vi.fn>;
}) {
  workspaceState.value = {
    data,
    user: { id: userId, email: `${userId}@example.com`, name: "사용자" },
    mode: "connected",
    loading: false,
    error: null,
    refresh: vi.fn().mockResolvedValue(undefined),
    respond: vi.fn().mockResolvedValue(undefined),
    comment: vi.fn().mockResolvedValue(undefined),
    resolveComment: vi.fn().mockResolvedValue(undefined),
    updateComment: vi.fn().mockResolvedValue(undefined),
    deleteComment: vi.fn().mockResolvedValue(undefined),
    recheck,
    setSharing,
    markRead: vi.fn().mockResolvedValue(undefined),
    responseHistory,
    signOut: vi.fn().mockResolvedValue(undefined),
  };
  return {
    setSharing,
    recheck,
    responseHistory,
    ...render(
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
    ),
  };
}

describe("REV Phase 6: 공유 설정·중지·재확인·이력·핀·댓글", () => {
  it("파일 머리에서 쪽을 열고 의견 옆에는 결과를 한 번만 적는다", () => {
    const data = makeData();
    data.rounds[0].feedbackExcerpt = "표 2의 범례를 확인해 주세요.";
    const { container } = renderDetail({ data });
    const file = container.querySelector<HTMLElement>(".review-file-heading")!;
    expect(within(file).getByRole("button", { name: "p.3, PDF 3쪽으로 이동" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "받은 피드백" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "이렇게 고쳤어요" })).toBeTruthy();
    const reply = container.querySelector<HTMLElement>(".review-response-card")!;
    expect(within(reply).getAllByText("추가 수정 필요")).toHaveLength(1);
    expect(within(reply).getByText("교수님")).toBeTruthy();
    expect(within(reply).getByText(data.responses[0].comment)).toBeTruthy();
  });

  it("첨부가 없으면 위치를 일반 글자로 남긴다", () => {
    const data = makeData();
    delete data.rounds[0].versionId;
    renderDetail({ data });
    expect(screen.getByText("먼저 볼 위치")).toBeTruthy();
    expect(screen.getByText("p.3").closest("button")).toBeNull();
    expect(screen.queryByTestId("pdf-viewer")).toBeNull();
  });

  it("REV-04/REV-05: 공유 설정은 보낸 자료 범위를 보여 주고, 공유 중지는 대상 이메일을 알린 일반 확인 버튼으로 중지한다", async () => {
    const data = makeData();
    const { setSharing } = renderDetail({ data, userId: "student-1" });

    fireEvent.click(screen.getByRole("button", { name: "공유 설정" }));
    expect(screen.getByText("공유 범위")).toBeTruthy();
    expect(screen.getByText(/검토 항목 1개/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "공유 중지" }));
    expect(
      screen.getByText("prof@example.com 계정에서는 더 이상 검토를 열 수 없어요. 보낸 내용과 검토 의견은 남아요."),
    ).toBeTruthy();

    const confirmButtons = screen.getAllByRole("button", { name: "공유 중지" });
    fireEvent.click(confirmButtons[confirmButtons.length - 1]);
    await waitFor(() =>
      expect(setSharing).toHaveBeenCalledWith("req-1", "stopped", undefined),
    );
  });

  it("REV-04/REV-06: 지정 교수는 연구 편집자 겸임이어도 공유 설정·다시 확인 요청 버튼이 보이지 않는다", () => {
    const data = makeData();
    renderDetail({ data, userId: "prof-1" });
    expect(screen.queryByRole("button", { name: "공유 설정" })).toBeNull();
    expect(screen.queryByRole("button", { name: "다시 확인 요청" })).toBeNull();
    // 이미 남긴 의견은 한 번만 보이고, 바꿀 때만 고르는 칸이 열려요.
    expect(screen.queryByRole("radio", { name: "추가 수정 필요" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "의견 바꾸기" }));
    expect(screen.getByRole("radio", { name: "추가 수정 필요" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "취소" }));
    expect(screen.queryByRole("radio", { name: "추가 수정 필요" })).toBeNull();
  });

  it("지정 교수가 아닌 활성 편집자는 공유를 관리하고 재확인을 요청할 수 있다", () => {
    const data = makeData();
    data.members.push({ ...data.members[0], userId: "editor-1" });
    renderDetail({ data, userId: "editor-1" });

    expect(screen.getByRole("button", { name: "공유 설정" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "다시 확인 요청" })).toBeTruthy();
    expect(screen.queryByRole("radio", { name: "추가 수정 필요" })).toBeNull();
  });

  it("공유 중지 후 지정 교수 겸 편집자는 기존 검토 링크를 열 수 없다", () => {
    const data = makeData();
    data.reviews[0].status = "stopped";
    renderDetail({ data, userId: "prof-1" });

    expect(screen.getByText("이 검토를 열 수 없어요", { exact: true })).toBeTruthy();
    expect(screen.queryByText("범례를 보완해 주세요.")).toBeNull();
  });

  it("REV-06: 다시 확인 요청은 실패 후 재시도 시 같은 requestKey를 유지한다", async () => {
    const data = makeData();
    const recheck = vi
      .fn()
      .mockRejectedValueOnce(new Error("임시 오류"))
      .mockResolvedValueOnce(undefined);
    renderDetail({ data, userId: "student-1", recheck });

    fireEvent.click(screen.getByRole("button", { name: "다시 확인 요청" }));
    fireEvent.click(
      screen.getByLabelText("설명과 파일 전체를 교수님께 공유해요."),
    );
    fireEvent.click(screen.getByRole("button", { name: "2차 검토 요청" }));
    await waitFor(() => expect(recheck).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByRole("button", { name: "2차 검토 요청" }));
    await waitFor(() => expect(recheck).toHaveBeenCalledTimes(2));
    expect(recheck.mock.calls[0][0].requestKey).toBe(
      recheck.mock.calls[1][0].requestKey,
    );
  });

  it("REV-07: 응답 변경 이력은 없는 이력과 로드 실패를 다르게 표시한다", async () => {
    const data = makeData();
    const responseHistory = vi
      .fn()
      .mockRejectedValueOnce(new Error("이력 불러오기 실패"))
      .mockResolvedValueOnce([]);
    renderDetail({ data, userId: "student-1", responseHistory });

    fireEvent.click(screen.getByRole("button", { name: "의견 변경 이력 보기" }));
    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toContain(
        "이력 불러오기 실패",
      ),
    );
    expect(
      screen.queryByText("이 검토에서 의견을 바꾼 기록이 없어요."),
    ).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "이력 다시 불러오기" }));
    await waitFor(() =>
      expect(
        screen.getByText("이 검토에서 의견을 바꾼 기록이 없어요."),
      ).toBeTruthy(),
    );
  });

  it("PF-02: 응답 변경 이력은 오래된 순이고 마지막 줄이 지금 응답이다", async () => {
    const data = makeData();
    const older = {
      ...data.responses[0],
      result: "confirmed" as const,
      comment: "처음 남긴 의견",
      updatedAt: "2026-11-22T05:10:00Z",
    };
    const middle = {
      ...data.responses[0],
      result: "confirmed" as const,
      comment: "두 번째 의견",
      updatedAt: "2026-11-22T05:30:00Z",
    };
    // 서버가 순서를 섞어 줘도 화면은 시간순으로 놓습니다.
    const responseHistory = vi.fn().mockResolvedValue([middle, older]);
    renderDetail({ data, userId: "student-1", responseHistory });

    fireEvent.click(screen.getByRole("button", { name: "의견 변경 이력 보기" }));
    const list = await screen.findByRole("list", { name: "의견 변경 이력" });
    const rows = within(list).getAllByRole("listitem");
    expect(rows.map((row) => row.querySelector("p")?.textContent)).toEqual([
      "처음 남긴 의견",
      "두 번째 의견",
      "범례를 보완해 주세요.",
    ]);
    expect(rows[2].getAttribute("aria-current")).toBe("true");
    expect(rows[2].textContent).toContain("현재");
  });

  it("REV-08: PDF 핀 찍기 모드 진입 시 문서 영역 안에 안내와 취소 버튼이 보이고 취소하면 핀 모드만 해제된다", () => {
    const data = makeData();
    renderDetail({ data, userId: "prof-1" });

    fireEvent.click(screen.getByRole("button", { name: "PDF 위치 핀 찍기" }));
    expect(
      screen.getByTestId("pdf-viewer").getAttribute("data-pin-mode"),
    ).toBe("true");
    const pdfSection = screen.getByLabelText("보낸 당시 파일");
    expect(within(pdfSection).getByRole("status").textContent).toContain(
      "PDF에서 위치를 누르세요",
    );

    fireEvent.click(within(pdfSection).getByRole("button", { name: "취소" }));
    expect(
      screen.getByTestId("pdf-viewer").getAttribute("data-pin-mode"),
    ).toBe("false");
  });

  it("REV-09: 삭제한 댓글은 답글이 있을 때만 자리를 남기고 답글·해결 버튼과 활성 수에서 제외한다", () => {
    const data = makeData();
    data.comments.push(
      {
        id: "c-parent-with-reply",
        roundId: "round-1",
        userId: "prof-1",
        authorName: "교수님",
        body: "(삭제한 댓글)",
        resolved: false,
        createdAt: "2026-11-22T06:01:00Z",
        deletedAt: "2026-11-22T06:02:00Z",
      },
      {
        id: "c-active-reply",
        roundId: "round-1",
        parentId: "c-parent-with-reply",
        userId: "student-1",
        authorName: "학생",
        body: "답글은 남아 있어요.",
        resolved: false,
        createdAt: "2026-11-22T06:03:00Z",
      },
      {
        id: "c-deleted-orphan",
        roundId: "round-1",
        userId: "student-1",
        authorName: "학생",
        body: "(삭제한 댓글)",
        resolved: false,
        createdAt: "2026-11-22T06:04:00Z",
        deletedAt: "2026-11-22T06:05:00Z",
      },
    );
    renderDetail({ data, userId: "student-1" });

    // Active count = 1 (only c-active-reply)
    const commentHeading = screen.getByRole("heading", { name: "댓글" });
    expect(commentHeading.nextElementSibling?.textContent).toBe("1");
    // Only 1 deleted placeholder (for c-parent-with-reply), orphan deleted comment is omitted
    expect(screen.getAllByText("삭제한 댓글이에요.")).toHaveLength(1);
    expect(screen.getByText("답글은 남아 있어요.")).toBeTruthy();
    // Deleted parent has no 답글 or 해결로 표시 buttons
    expect(screen.queryByRole("button", { name: "답글" })).toBeNull();
    expect(screen.queryByRole("button", { name: "해결로 표시" })).toBeNull();
  });
});
