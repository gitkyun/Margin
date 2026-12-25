// @vitest-environment jsdom
import { beforeAll, afterEach, describe, it, expect, vi } from "vitest";
import React from "react";
import {
  render,
  cleanup,
  screen,
  waitFor,
  fireEvent,
  within,
} from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { emptyWorkspace } from "../src/lib/domain";
import { NavigationGuardProvider } from "../src/lib/navigation-guard";
const state = vi.hoisted(() => ({ workspace: null as any }));
vi.mock("../src/lib/workspace", () => ({
  useWorkspace: () => state.workspace,
  useOptionalWorkspace: () => state.workspace,
}));
beforeAll(() => {
  Object.defineProperty(window, "matchMedia", {
    value: () => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
    }),
  });
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  HTMLCanvasElement.prototype.getContext = (() => null) as any;
  Element.prototype.scrollIntoView = () => {};
  state.workspace = {
    data: {
      ...emptyWorkspace(),
      researches: [
        {
          id: "r1",
          name: "테스트 연구",
          ownerId: "u1",
          description: "흐름 검증",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
    },
    user: { id: "u1", name: "연구자", email: "u@example.test" },
    mode: "preview",
    loading: false,
    save: vi.fn(),
    refresh: vi.fn(),
    saveResearch: vi.fn(),
    upload: vi.fn(),
    runAI: vi.fn(),
  };
});
afterEach(cleanup);
async function page(
  Component: React.ComponentType,
  path = "/r/r1",
  route = "/r/:researchId/*",
) {
  const router = createMemoryRouter(
    [
      {
        path: route,
        element: React.createElement(
          NavigationGuardProvider,
          null,
          React.createElement(Component),
        ),
      },
    ],
    { initialEntries: [path] },
  );
  render(
    React.createElement(
      QueryClientProvider,
      {
        client: new QueryClient({
          defaultOptions: { queries: { retry: false } },
        }),
      },
      React.createElement(RouterProvider, { router }),
    ),
  );
}
describe("experience pages render with an empty research", () => {
  it("home shows actual empty states without invented totals", async () => {
    const { HomePage } = await import("../src/pages/HomePage");
    await page(HomePage);
    // 피그마 프레임 993:285: 머리는 오늘 날짜와 다음 미팅까지 남은 날. 연구 이름 머리·시작 체크리스트는 없어요.
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "다음 미팅이 아직 없어요",
      }),
    ).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "테스트 연구" })).toBeNull();
    expect(screen.queryByRole("heading", { name: /시작하기/ })).toBeNull();
    // 기록이 하나도 없는 연구(IA v2 03 §9): 주 행동은 다음 미팅 잡기 하나입니다.
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "미팅을 잡으면 준비할 것을 모아 드려요",
      }),
    ).toBeTruthy();
    // 시작하는 길 셋은 그림 카드로 두고, 비어 있는 할 일·보낸 것 카드는 아직 그리지 않습니다.
    for (const name of [/녹음 시작/, /서면 피드백 붙여넣기/, /첫 원고 검토 요청하기/])
      expect(screen.getByRole("link", { name })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "교수님께 보낸 것" })).toBeNull();
    expect(
      screen
        .getAllByRole("link", { name: /다음 미팅 잡기/ })
        .some((link) => link.getAttribute("data-action") === "create_meeting"),
    ).toBe(true);
  });
  it("a missing document points back to the docs list", async () => {
    const { WritingPage } = await import("../src/pages/WritingPage");
    // 글 목록과 새 글 만들기는 원고 화면에 있고, 글 한 편 화면은 그 글만 엽니다(5단계, QA-12 이름 '원고').
    await page(
      WritingPage,
      "/r/r1/docs/w/missing",
      "/r/:researchId/docs/w/:documentId",
    );
    expect(screen.getByText("글을 열 수 없어요")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /원고/ }).getAttribute("href"),
    ).toBe("/r/r1/docs");
  });
  it("an open document has a page heading even though its title is an editable box", async () => {
    const { WritingPage } = await import("../src/pages/WritingPage");
    // 제목 칸은 textarea라 제목 이동(h1)으로 찾을 수 없었어요(2026-12-05 배포본 확인).
    const now = new Date().toISOString();
    const before = state.workspace.data.documents;
    state.workspace.data.documents = [
      {
        id: "d1",
        researchId: "r1",
        createdAt: now,
        updatedAt: now,
        title: "서론 초안",
        type: "manuscript",
        content: { type: "doc", content: [{ type: "paragraph" }] },
        text: "",
        revision: 1,
      },
    ];
    try {
      await page(
        WritingPage,
        "/r/r1/docs/w/d1",
        "/r/:researchId/docs/w/:documentId",
      );
      const heading = await screen.findByRole("heading", { level: 1 });
      expect(heading.textContent).toBe("서론 초안");
      expect(heading.className).toContain("sr-only");
      fireEvent.change(screen.getByRole("textbox", { name: "문서 제목" }), {
        target: { value: "   " },
      });
      expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
        "제목 없음",
      );
    } finally {
      state.workspace.data.documents = before;
    }
  });
  it("assistant panel has no view tabs; history is an icon and suggestions open from a strip", async () => {
    const { ResearchAssistant } =
      await import("../src/pages/ResearchAssistant");
    // 12-02: 대화 | 제안 | 실행 내역 탭을 없앴어요. 기록은 머리의 아이콘, 제안은 있을 때만 입력창 위 한 줄.
    await page(ResearchAssistant, "/r/r1");
    expect(
      screen.queryByRole("tablist", { name: "연구 도우미 보기" }),
    ).toBeNull();
    expect(screen.queryByRole("tab", { name: /근거/ })).toBeNull();
    // 아직 나눈 대화가 없으면 지금이 새 대화라 '새 대화' 단추를 두지 않아요(대화가 생기면 창 이름 옆에 나와요).
    expect(screen.queryByRole("button", { name: "새 대화" })).toBeNull();
    // 빈 연구에는 확인할 제안이 없으므로 알림 줄도 없어요.
    expect(screen.queryByText(/확인할 제안/)).toBeNull();
  });
  it("assistant panel opens the view it is asked for", async () => {
    const { ResearchAssistant } =
      await import("../src/pages/ResearchAssistant");
    await page(
      () =>
        React.createElement(ResearchAssistant, {
          openView: { view: "suggestions", at: 1 },
        }),
      "/r/r1",
    );
    expect(screen.getByText("AI 제안이 나오면 여기에 표시돼요.")).toBeTruthy();
  });
  it("calendar and planning initialize without premium plugins", async () => {
    const { PlanningPage } = await import("../src/pages/PlanningPage");
    await page(PlanningPage, "/r/r1/flow");
    expect(screen.getByRole("heading", { name: "연구 흐름" })).toBeTruthy();
    // 시간 조율 탭은 미팅 목록으로 옮겼습니다(07 §4).
    expect(screen.queryByRole("tab", { name: /시간 조율/ })).toBeNull();
    fireEvent.click(screen.getByRole("tab", { name: "달력" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "오늘" })).toBeTruthy(),
    );
  });
});
