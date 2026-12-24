// @vitest-environment jsdom
// D-PRD-30: 마진이가 나오는 순간들. 빈 화면의 쉼·궁금, 사용량 80%의 확인 표정.
// 캐릭터는 꾸밈이라 화면 읽기 프로그램에는 숨기고, 상태는 언제나 글자가 먼저 알린다.
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import type { ReactNode } from "react";
import { useAIUsage, type AICredits } from "@/lib/ai-usage";
import { useWorkspace } from "@/lib/workspace";
import { AIComposerUsage } from "@/components/ai/AIComposerUsage";
import { EmptyState } from "@/components/common";

vi.mock("@/lib/workspace", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/workspace")>()),
  useWorkspace: vi.fn(),
}));

vi.mock("@/lib/ai-usage", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/ai-usage")>();
  return { ...actual, useAIUsage: vi.fn() };
});

afterEach(cleanup);

const base: AICredits = {
  balance: 13200,
  allowance: 20000,
  reserved: 800,
  monthlyReserved: 800,
  used: 6000,
  grant: 0,
  resetsAt: "2027-01-01T00:00:00Z",
  weekUsed: 1000,
  weekStart: "2026-12-21T00:00:00Z",
  weekResetsAt: "2026-12-28T00:00:00Z",
  ledger: [],
};

function wrap(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

function footer(credits: AICredits) {
  vi.mocked(useWorkspace).mockReturnValue({
    mode: "connected",
    user: { id: "me" },
    data: { aiRuns: [] },
  } as unknown as ReturnType<typeof useWorkspace>);
  vi.mocked(useAIUsage).mockReturnValue({
    data: { credits },
    isError: false,
    isPending: false,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useAIUsage>);
  const { container } = wrap(<AIComposerUsage />);
  return {
    mascot: container.querySelector(".composer-usage-mascot"),
    /** 입력창 아래 한 줄 안내. 평소에는 비어 있습니다. */
    note: container.querySelector(".composer-usage-note")!.textContent,
    percent: container.querySelector(".composer-usage-percent")!.textContent,
  };
}

describe("입력창 아래 사용량 줄의 마진이", () => {
  it("평소에는 나오지 않고, 안내 없이 쓴 비율만 남는다", () => {
    const { mascot, note, percent } = footer(base);
    expect(mascot).toBeNull();
    expect(note).toBe("");
    expect(percent).toBe("30%");
  });

  it("이번 달을 80% 넘게 쓰면 '확인' 표정으로 글자 앞에 서고, 읽어 주는 대상에서는 빠진다", () => {
    const { mascot, note } = footer({ ...base, used: 16500, monthlyReserved: 500, reserved: 500, balance: 3000 });
    expect(mascot).not.toBeNull();
    expect(mascot!.getAttribute("data-mood")).toBe("attention");
    expect(mascot!.getAttribute("aria-hidden")).toBe("true");
    expect(note).toBe("이번 달 82% 사용 · 한도에 가까워요");
  });

  it("이번 달은 괜찮아도 이번 주를 80% 넘게 쓰면 이번 주 안내와 함께 선다", () => {
    // 주간 기준 = 월 한도 ÷ 4 = 5000. 4500이면 90%.
    const { mascot, note } = footer({ ...base, weekUsed: 4500 });
    expect(mascot).not.toBeNull();
    expect(note).toBe("이번 달 30% 사용 · 이번 주 기준에 가까워요");
  });

  it("이번 주 기준을 다 쓰면 '넘었어요'로 적고, 캐릭터는 움직이지 않는 한 장이다", () => {
    const { mascot, note } = footer({ ...base, weekUsed: 5200 });
    expect(note).toBe("이번 달 30% 사용 · 이번 주 기준을 넘었어요");
    expect(mascot!.closest(".composer-usage-note")).not.toBeNull();
  });

  it("진행 중인 요청이 남은 한도를 잡아 막히면 그 안내와 함께 서고, 이번 주 안내는 덧붙이지 않는다", () => {
    const { mascot, note } = footer({
      ...base,
      used: 15000,
      monthlyReserved: 5000,
      reserved: 5000,
      balance: 0,
      weekUsed: 4500,
    });
    expect(mascot).not.toBeNull();
    expect(note).toBe("남은 한도가 진행 중인 요청에 잡혀 있어요");
  });
});

describe("빈 화면의 마진이", () => {
  it("character를 주면 아이콘 대신 마진이를 그리고, 화면 읽기 프로그램에는 글자만 남긴다", () => {
    const { container, getByText } = render(
      <EmptyState icon="tasks" character="sleep" title="남은 할 일이 없어요." />,
    );
    const slot = container.querySelector(".empty-state-character");
    expect(slot).not.toBeNull();
    expect(slot!.getAttribute("aria-hidden")).toBe("true");
    expect(slot!.querySelector(".majini")!.getAttribute("data-mood")).toBe("sleep");
    expect(container.querySelector(".empty-state-icon")).toBeNull();
    expect(getByText("남은 할 일이 없어요.")).toBeTruthy();
  });

  it("character가 없으면 예전처럼 아이콘을 쓴다", () => {
    const { container } = render(<EmptyState icon="tasks" title="조건에 맞는 할 일이 없어요." />);
    expect(container.querySelector(".empty-state-icon")).not.toBeNull();
    expect(container.querySelector(".empty-state-character")).toBeNull();
  });
});
