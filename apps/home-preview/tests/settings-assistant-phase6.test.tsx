// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi, beforeEach } from "vitest";
import { cleanup, render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import type { ReactNode } from "react";
import { monthUsageLabel, useAIUsage, type AICredits } from "@/lib/ai-usage";
import { researchModelLabel } from "@/lib/assistant-presentation";
import {
  AssistantRuns,
  AssistantSuggestions,
} from "@/pages/assistant/AssistantPanel";
import AIPrompt from "@/components/kokonut/ai-prompt";
import { emptyWorkspace, type SavedAICandidate } from "@/lib/domain";
import { ResearchAssistant } from "@/pages/ResearchAssistant";
import { useWorkspace } from "@/lib/workspace";

vi.mock("@/lib/workspace", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/workspace")>(),
  useWorkspace: vi.fn(),
}));

vi.mock("@/lib/navigation-guard", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/navigation-guard")>(),
  useNavigationGuard: vi.fn(),
}));

vi.mock("@/lib/ai-usage", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/ai-usage")>();
  return {
    ...actual,
    useAIUsage: vi.fn(() => ({
      data: undefined,
      isError: false,
      isPending: false,
      fetchStatus: "idle",
      refetch: vi.fn(),
    })),
  };
});

vi.mock("@/lib/ai-capabilities", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/ai-capabilities")>();
  return {
    ...actual,
    useAICapabilities: vi.fn(() => ({
      data: {
        models: [
          {
            id: "gemini-4-neon",
            label: "Gemini 4 Neon",
            thinking: ["low", "medium", "high", "xhigh"],
            recommended: true,
          },
        ],
      },
      isError: false,
      isPending: false,
      refetch: vi.fn(),
    })),
  };
});

function wrap(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

afterEach(cleanup);

describe("SET-04 / AST-07: monthUsageLabel (D-PRD-29)", () => {
  const base: AICredits = {
    balance: 15000,
    allowance: 20000,
    reserved: 100,
    used: 5000,
    resetsAt: "2026-12-01T00:00:00Z",
    ledger: [],
  };

  it("이번 달에 쓴 비율을 퍼센트로 표시하고, 정산 전 예약은 세지 않는다", () => {
    expect(monthUsageLabel({ ...base, reserved: 0 })).toBe("이번 달 25% 사용");
    // 5000 정산 = 25% 사용. 진행 중 예약(100)은 정산되면 반영돼요(AGENTS.md).
    expect(monthUsageLabel(base)).toBe("이번 달 25% 사용");
  });

  it("서버가 월 기본분 예약을 따로 주면 추가 지급분 예약은 월 비율에 넣지 않는다", () => {
    expect(
      monthUsageLabel({ ...base, reserved: 600, monthlyReserved: 0, grant: 10000 }),
    ).toBe("이번 달 25% 사용");
  });

  it("다 쓰면 비율 대신 다 썼다고 알리고, 추가 지급분이 있으면 그것을 쓰는 중이라고 알린다", () => {
    expect(
      monthUsageLabel({ ...base, balance: 0, used: 20000, reserved: 0 }),
    ).toBe("이번 달 한도를 다 썼어요");
    expect(
      monthUsageLabel({ ...base, balance: 9900, grant: 10000, used: 20000, reserved: 0 }),
    ).toBe("이번 달 한도를 다 써서 추가 사용량을 쓰는 중");
    expect(
      monthUsageLabel({ ...base, used: 19990, reserved: 0 }),
    ).toBe("이번 달 99% 사용");
  });

  it("지급량이 0이면 비율을 계산하지 않고 한도가 없다고 알린다", () => {
    expect(monthUsageLabel({ ...base, allowance: 0, balance: 0 })).toBe(
      "이번 달 AI 한도가 없어요.",
    );
  });

  it("숫자가 유효하지 않으면 조회 실패 안내를 반환한다", () => {
    expect(
      monthUsageLabel({ ...base, allowance: Number.NaN }),
    ).toBe("사용량을 불러오지 못했어요.");
  });
});

describe("AST-03: 사용자용 모델 이름 표시", () => {
  it("내부 모델 식별자를 사용자용 이름으로 변환한다", () => {
    expect(
      researchModelLabel({ id: "gemini-4-neon", label: "gemini-4-neon" }),
    ).toBe("Gemini 4 Neon");
    expect(
      researchModelLabel({
        id: "gemini-4-hydrogen",
        label: "gemini-4-hydrogen",
      }),
    ).toBe("Gemini 4 Hydrogen");
    expect(
      researchModelLabel({ id: "gemini-4-carbon", label: "gemini-4-carbon" }),
    ).toBe("Gemini 4 Carbon");
  });

  it("실행 내역에서 내부 ID 대신 사용자용 모델 이름을 표시한다", () => {
    wrap(
      <AssistantRuns
        runs={[
          {
            id: "run-1",
            mode: "ask_research",
            status: "complete",
            createdAt: "2026-12-01T10:00:00Z",
            model: "gemini-4-neon",
          },
          {
            id: "run-2",
            mode: "review_writing",
            status: "cancelled",
            createdAt: "2026-12-01T11:00:00Z",
            model: "gemini-4-carbon",
          },
        ]}
        onCancelRun={vi.fn()}
      />,
    );
    expect(screen.getByText(/Gemini 4 Neon/)).toBeTruthy();
    expect(screen.getByText(/Gemini 4 Carbon/)).toBeTruthy();
    expect(screen.queryByText(/gemini-4-neon/)).toBeNull();
    expect(screen.queryByText(/gemini-4-carbon/)).toBeNull();
  });
});

it("새 대화는 확인을 닫으면 질문을 보존하고 버리기를 선택하면 비운다", async () => {
  const now = "2026-12-01T00:00:00Z";
  const data = emptyWorkspace();
  data.conversations = [
    {
      id: "c-1",
      researchId: "",
      createdAt: now,
      updatedAt: now,
      title: "지난 대화",
      contexts: [],
      messages: [
        { role: "user", text: "무엇부터 볼까요?", createdAt: now },
        { role: "assistant", text: "비교표부터 봐요.", createdAt: now },
      ],
    },
  ];
  vi.mocked(useWorkspace).mockReturnValue({
    data,
    user: { preferences: {} },
    mode: "connected",
  } as ReturnType<typeof useWorkspace>);
  wrap(<ResearchAssistant />);
  // jsdom에는 화면을 옮기는 기능이 없습니다(대화를 열면 마지막 답으로 옮깁니다).
  HTMLElement.prototype.scrollIntoView = vi.fn();
  // 대화를 시작하기 전에는 이미 새 대화라 단추가 없고, 지난 대화를 열면 생깁니다.
  expect(screen.queryByRole("button", { name: "새 대화" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "대화 기록" }));
  fireEvent.click(await screen.findByText("지난 대화"));
  const question = screen.getByRole("textbox", { name: "연구 도우미에게 질문" });
  const newConversation = await screen.findByRole("button", { name: "새 대화" });
  fireEvent.change(question, { target: { value: "아직 보내지 않은 질문" } });
  fireEvent.click(newConversation);
  const confirmation = () => screen.getByRole("alertdialog", { name: "작성 중인 질문을 버릴까요?" });
  fireEvent.click(within(confirmation()).getByRole("button", { name: "취소" }));
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  expect((question as HTMLTextAreaElement).value).toBe("아직 보내지 않은 질문");

  fireEvent.click(newConversation);
  fireEvent.click(within(confirmation()).getByRole("button", { name: "질문 버리기" }));
  await waitFor(() => expect((question as HTMLTextAreaElement).value).toBe(""));
});

describe("AST-02: 제안 탭 일괄 정리 및 부분 실패 재시도", () => {
  const mkCandidate = (id: string, title: string): SavedAICandidate => ({
    id,
    researchId: "r-1",
    createdAt: "2026-12-01T00:00:00Z",
    updatedAt: "2026-12-01T00:00:00Z",
    title,
    mode: "plan_research",
    status: "pending",
    candidate: { title, body: `${title} 본문` },
    contexts: [{ kind: "meetings", id: "m-1", title: "11월 30일 미팅" }],
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("실행 내역에서 열면 해당 실행의 제안만 보여 준다", () => {
    const onShowAll = vi.fn();
    wrap(
      <AssistantSuggestions
        pending={[
          { ...mkCandidate("c-1", "이 실행의 제안"), runId: "run-1" },
          { ...mkCandidate("c-2", "다른 실행의 제안"), runId: "run-2" },
        ]}
        runId="run-1"
        onShowAll={onShowAll}
        onAdopt={vi.fn()}
        onDismiss={vi.fn()}
      />,
    );
    expect(screen.getByText("이 실행의 제안")).toBeTruthy();
    expect(screen.queryByText("다른 실행의 제안")).toBeNull();
    fireEvent.click(screen.getByText("전체 제안 보기"));
    expect(onShowAll).toHaveBeenCalledOnce();
  });

  it("출처를 표시하고, 선택한 항목만 확인 후 일괄 채택하며 실패 항목만 재시도한다", async () => {
    const c1 = mkCandidate("c-1", "첫 번째 제안");
    const c2 = mkCandidate("c-2", "두 번째 제안");
    const onBatchAdopt = vi
      .fn()
      .mockResolvedValueOnce({
        succeededIds: ["c-1"],
        failed: [{ id: "c-2", title: "두 번째 제안", error: "일시적 오류" }],
      })
      .mockResolvedValueOnce({
        succeededIds: ["c-2"],
        failed: [],
      });

    wrap(
      <AssistantSuggestions
        pending={[c1, c2]}
        onAdopt={vi.fn()}
        onDismiss={vi.fn()}
        onBatchAdopt={onBatchAdopt}
        onBatchDismiss={vi.fn()}
      />,
    );

    // 이 목록은 모두 아직 고르지 않은 제안이라, 줄마다 상태를 되풀이하지 않는다
    expect(screen.queryByText("대기 중")).toBeNull();
    expect(screen.getAllByText(/선택한 제안만 기록에 남아요/).length).toBe(1);
    expect(screen.getAllByText(/출처 · 11월 30일 미팅/).length).toBe(2);

    fireEvent.click(screen.getByLabelText("첫 번째 제안 선택"));
    fireEvent.click(screen.getByLabelText("두 번째 제안 선택"));
    fireEvent.click(screen.getByText("선택한 제안 저장 (2)"));

    // 채택 전 확인 영역에 추가될 항목과 공개 범위가 표시된다
    expect(
      screen.getByText("선택한 2개 항목을 나만 볼 수 있는 기록으로 추가해요."),
    ).toBeTruthy();

    fireEvent.click(screen.getByText("선택하고 저장"));

    await waitFor(() => {
      expect(onBatchAdopt).toHaveBeenCalledTimes(1);
    });
    expect(onBatchAdopt.mock.calls[0][0].map((c: SavedAICandidate) => c.id)).toEqual([
      "c-1",
      "c-2",
    ]);

    // 실패 항목 안내와 실패 항목만 재시도 버튼이 나타난다
    expect(await screen.findByText(/두 번째 제안: 일시적 오류/)).toBeTruthy();
    fireEvent.click(screen.getByText("실패한 항목 다시 시도"));

    await waitFor(() => {
      expect(onBatchAdopt).toHaveBeenCalledTimes(2);
    });
    expect(onBatchAdopt.mock.calls[1][0].map((c: SavedAICandidate) => c.id)).toEqual([
      "c-2",
    ]);
  });
});

describe("AST-05: 슬래시 명령 메뉴 IME 및 키보드 선택", () => {
  it("한글 조합 중(keyCode 229) Enter는 명령을 선택하거나 전송하지 않는다", () => {
    const onSubmit = vi.fn();
    const onCommandChange = vi.fn();
    wrap(
      <AIPrompt
        commands={[
          {
            id: "translate_paper",
            label: "논문 번역·요약",
            description: "첨부한 논문을 한국어로 번역하고 요약해요",
          },
        ]}
        onSubmit={onSubmit}
        onCommandChange={onCommandChange}
      />,
    );
    const textarea = screen.getByLabelText("연구 도우미에게 질문");
    fireEvent.change(textarea, { target: { value: "/논문" } });
    expect(screen.getByRole("listbox")).toBeTruthy();
    expect(
      screen.getByText("첨부한 논문을 한국어로 번역하고 요약해요"),
    ).toBeTruthy();

    // IME 조합 중 Enter (keyCode 229) -> 무시
    fireEvent.keyDown(textarea, { key: "Enter", keyCode: 229 });
    expect(onCommandChange).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();

    // 조합 완료 후 Enter -> 명령 선택
    fireEvent.keyDown(textarea, { key: "Enter", keyCode: 13 });
    expect(onCommandChange).toHaveBeenCalledWith(
      expect.objectContaining({ id: "translate_paper" }),
    );
  });
});
