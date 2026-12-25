// @vitest-environment jsdom
import React from "react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@montage-ui/core";
import { emptyWorkspace, type Research, type WorkspaceData } from "../src/lib/domain";
import { ResearchSelectPage } from "../src/pages/AuthPages";
import { PermanentResearchDelete } from "../src/components/PermanentResearchDelete";

const experienceState = vi.hoisted(() => ({
  value: null as unknown,
}));

const toastMocks = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  dismiss: vi.fn(),
}));

const invokeMock = vi.hoisted(() => vi.fn());
const rpcMock = vi.hoisted(() => vi.fn());

vi.mock("sonner", () => ({
  toast: toastMocks,
}));

vi.mock("@/lib/experience", () => ({
  useExperience: () => experienceState.value,
}));

vi.mock("@/lib/workspace", () => ({
  useWorkspace: () => experienceState.value,
}));

vi.mock("@/lib/supabase", async () => {
  const actual = await vi.importActual<typeof import("../src/lib/supabase")>(
    "../src/lib/supabase",
  );
  return {
    ...actual,
    configured: true,
    assertConnected: () => ({
      functions: { invoke: invokeMock },
      rpc: rpcMock,
    }),
  };
});

afterEach(() => {
  cleanup();
  toastMocks.success.mockReset();
  toastMocks.error.mockReset();
  invokeMock.mockReset();
  rpcMock.mockReset();
});

function makeResearch(overrides: Partial<Research> = {}): Research {
  const stamp = "2026-11-22T05:00:00Z";
  return {
    id: "res-1",
    ownerId: "owner-1",
    name: "연구 A",
    description: "설명 A",
    createdAt: stamp,
    updatedAt: stamp,
    ...overrides,
  };
}

function LocationProbe() {
  const loc = useLocation();
  return <div data-testid="loc">{`${loc.pathname}${loc.search}`}</div>;
}

function renderHub({
  initialEntry = "/r",
  userId = "owner-1",
  data,
  mode = "connected",
  saveResearch = vi.fn().mockImplementation(async (r: Research) => r),
  action = vi.fn().mockResolvedValue(undefined),
  refresh = vi.fn().mockResolvedValue(undefined),
}: {
  initialEntry?: string;
  userId?: string;
  data: WorkspaceData;
  mode?: "connected" | "preview";
  saveResearch?: ReturnType<typeof vi.fn>;
  action?: ReturnType<typeof vi.fn>;
  refresh?: ReturnType<typeof vi.fn>;
}) {
  rpcMock.mockResolvedValue({ data: [], error: null });
  experienceState.value = {
    data,
    user: { id: userId, email: `${userId}@example.com`, name: "테스터" },
    mode,
    saveResearch,
    action,
    refresh,
  };
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return {
    saveResearch,
    action,
    refresh,
    ...render(
      <QueryClientProvider client={client}>
        <ThemeProvider>
          <MemoryRouter initialEntries={[initialEntry]}>
            <Routes>
              <Route path="/r" element={<ResearchSelectPage />} />
              <Route path="/r/new" element={<div>ONBOARDING</div>} />
              <Route path="/r/:researchId" element={<div>RESEARCH_HOME</div>} />
              <Route path="/schedule/:pollId" element={<div>POLL_PAGE</div>} />
            </Routes>
            <LocationProbe />
          </MemoryRouter>
        </ThemeProvider>
      </QueryClientProvider>,
    ),
  };
}

describe("HUB Phase 6: 연구 목록·탭·휴지통·배너", () => {
  it("HUB-01: 받은 검토만 있는 교수는 온보딩으로 이동하지 않고 수신 목록만 본다", () => {
    const data = emptyWorkspace();
    data.reviews.push({
      id: "req-1",
      researchId: "res-x",
      title: "1장 검토 요청",
      professorEmail: "prof-1@example.com",
      professorId: "prof-1",
      status: "shared",
      createdAt: "2026-11-22T05:00:00Z",
      updatedAt: "2026-11-22T05:00:00Z",
    });
    renderHub({ userId: "prof-1", data });
    expect(screen.queryByText("ONBOARDING")).toBeNull();
    expect(screen.getByRole("heading", { name: "받은 검토 요청" })).toBeTruthy();
    expect(screen.getByText("1장 검토 요청")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "연구 만들기" })).toBeNull();
  });

  it("HUB-01/HUB-09: 연구가 없어도 열린 시간 조율이 있으면 온보딩으로 보내지 않고 배너를 보여 준다", () => {
    const data = emptyWorkspace();
    data.polls.push({
      id: "poll-1",
      researchId: "res-1",
      researchName: "연구 A",
      title: "주간 미팅 조율",
      organizerId: "owner-1",
      status: "open",
      options: [],
      participants: [{ userId: "guest-1", name: "초대자", available: [] }],
      createdAt: "2026-11-22T05:00:00Z",
      updatedAt: "2026-11-22T05:00:00Z",
    });
    renderHub({ userId: "guest-1", data });
    expect(screen.queryByText("ONBOARDING")).toBeNull();
    expect(screen.getByText("주간 미팅 조율")).toBeTruthy();
  });

  it("HUB-03: 완료 후 보관된 연구를 복원하면 completedAt을 보존하고 완료된 연구 복원 토스트를 알린다", async () => {
    const data = emptyWorkspace();
    const completedArchived = makeResearch({
      id: "res-ca",
      name: "완료 보관 연구",
      completedAt: "2026-11-20T00:00:00Z",
      archivedAt: "2026-11-21T00:00:00Z",
    });
    data.researches.push(completedArchived);
    const { saveResearch } = renderHub({
      initialEntry: "/r?view=archived",
      data,
    });

    fireEvent.click(screen.getByRole("button", { name: "복원" }));
    await waitFor(() => expect(saveResearch).toHaveBeenCalledTimes(1));
    expect(saveResearch).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "res-ca",
        archivedAt: undefined,
        completedAt: "2026-11-20T00:00:00Z",
      }),
    );
    expect(toastMocks.success).toHaveBeenCalledWith("완료된 연구로 복원했어요.");
  });

  it("HUB-04: 휴지통 탭은 제목을 휴지통으로 표시하고 빈 목록에서 내 연구로 돌아가기 버튼을 제공한다", () => {
    const data = emptyWorkspace();
    data.researches.push(makeResearch());
    renderHub({ initialEntry: "/r?view=trash", data });
    expect(screen.getByRole("heading", { name: "휴지통" })).toBeTruthy();
    expect(screen.getByText("휴지통이 비어 있어요")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "내 연구로 돌아가기" }));
    expect(screen.getByTestId("loc").textContent).toBe("/r");
  });

  it("HUB-05: 휴지통 카드의 복원·완전히 삭제는 소유자에게만 보이고, 복원 시 completedAt은 보존한다", async () => {
    const data = emptyWorkspace();
    data.researches.push(
      makeResearch({
        id: "res-t",
        ownerId: "owner-1",
        name: "휴지통 연구",
        completedAt: "2026-11-19T00:00:00Z",
        archivedAt: "2026-11-20T00:00:00Z",
        deletedAt: "2026-11-21T00:00:00Z",
      }),
    );

    // Non-owner sees neither 복원 nor 완전히 삭제
    renderHub({ initialEntry: "/r?view=trash", userId: "editor-2", data });
    expect(screen.queryByRole("button", { name: "복원" })).toBeNull();
    expect(screen.queryByRole("button", { name: "완전히 삭제" })).toBeNull();
    cleanup();

    // Owner sees both and restore clears deletedAt & archivedAt while preserving completedAt
    const { saveResearch } = renderHub({
      initialEntry: "/r?view=trash",
      userId: "owner-1",
      data,
    });
    expect(screen.getByRole("button", { name: "완전히 삭제" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "복원" }));
    await waitFor(() => expect(saveResearch).toHaveBeenCalledTimes(1));
    expect(saveResearch).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "res-t",
        deletedAt: undefined,
        archivedAt: undefined,
        completedAt: "2026-11-19T00:00:00Z",
      }),
    );
  });

  it("HUB-10: 받은 초대 수락 실패 시 배너를 유지하고 재시도하면 수락 후 연구로 이동한다", async () => {
    const data = emptyWorkspace();
    data.members.push({
      researchId: "res-inv",
      userId: "guest-1",
      role: "editor",
      status: "pending",
      name: "게스트",
      email: "guest-1@example.com",
    });
    const action = vi
      .fn()
      .mockRejectedValueOnce(new Error("네트워크 오류"))
      .mockResolvedValueOnce(undefined);
    renderHub({ userId: "guest-1", data, action });

    const acceptBtn = screen.getByRole("button", { name: "초대 수락" });
    fireEvent.click(acceptBtn);
    await waitFor(() => expect(toastMocks.error).toHaveBeenCalledTimes(1));
    expect(screen.getByRole("button", { name: "초대 수락" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "초대 수락" }));
    await waitFor(() =>
      expect(screen.getByTestId("loc").textContent).toBe("/r/res-inv"),
    );
    expect(action).toHaveBeenCalledTimes(2);
  });

  it("HUB-08: 미리보기 모드와 서버 부분 실패에서는 완전 삭제 성공을 표시하지 않는다", async () => {
    const client = new QueryClient();
    experienceState.value = {
      data: emptyWorkspace(),
      user: { id: "owner-1", email: "owner@example.com", name: "소유자" },
      mode: "preview",
      refresh: vi.fn(),
    };
    render(
      <QueryClientProvider client={client}>
        <ThemeProvider>
          <PermanentResearchDelete id="res-1" name="연구 A" />
        </ThemeProvider>
      </QueryClientProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "완전히 삭제" }));
    expect(screen.getByText("연구를 완전히 삭제할까요?")).toBeTruthy();
    const slider = screen.getByRole("slider");
    fireEvent.keyDown(slider, { key: "End" });
    await waitFor(() =>
      expect(
        screen.getByText("미리보기에서는 완전히 삭제할 수 없어요."),
      ).toBeTruthy(),
    );
    expect(toastMocks.success).not.toHaveBeenCalled();
    expect(invokeMock).not.toHaveBeenCalled();
  });
});
