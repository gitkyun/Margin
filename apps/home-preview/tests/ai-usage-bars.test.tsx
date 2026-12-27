// @vitest-environment jsdom
// D-PRD-29: AI 사용량을 크레딧 숫자 대신 이번 주·이번 달 % 막대로 보여 준다.
// 이번 달은 서버가 정산한 값(월 기본분 정산 ÷ 월 한도), 이번 주는 서버가 정산한 이번 주 사용량 ÷ (월 한도 ÷ 4)이다.
// 진행 중 예약은 막대에 넣지 않고(AGENTS.md: 정산한 값만) 끝나면 반영된다고만 적는다. 주간은 안내 기준이라 넘어도 '다 씀'이 아니다.
// 막대는 늘 브랜드 색이고 주의·다 씀은 진한 글자 문장으로 알린다(D-DS-20).
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import type { ReactNode } from "react";
import {
  monthUsage,
  recordShareText,
  requestShareLabel,
  shareText,
  usagePercentText,
  usageResetText,
  usageTone,
  useAIUsage,
  weekUsage,
  USAGE_CAUTION_PERCENT,
  USAGE_FULL_PERCENT,
  WEEKS_PER_MONTH_GUIDE,
  type AICredits,
} from "@/lib/ai-usage";
import { UsageDetails } from "@/pages/settings/UsageSection";
import { useWorkspace } from "@/lib/workspace";
import { AIComposerUsage } from "@/components/ai/AIComposerUsage";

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

describe("사용량 막대 기준값", () => {
  it("주의는 80%, 다 씀은 100%, 주간 기준은 월 한도 ÷ 4", () => {
    expect(USAGE_CAUTION_PERCENT).toBe(80);
    expect(USAGE_FULL_PERCENT).toBe(100);
    expect(WEEKS_PER_MONTH_GUIDE).toBe(4);
    expect(usageTone(0)).toBe("normal");
    expect(usageTone(79.99)).toBe("normal");
    expect(usageTone(80)).toBe("caution");
    expect(usageTone(99.99)).toBe("caution");
    expect(usageTone(100)).toBe("full");
    expect(usageTone(130)).toBe("full");
  });

  it("이번 달은 월 기본분 정산만 월 한도로 나누고, 진행 중 예약은 pending으로만 알린다", () => {
    expect(monthUsage(base)?.percent).toBe(30);
    expect(monthUsage(base)?.pending).toBe(true);
    expect(monthUsage({ ...base, monthlyReserved: 0, reserved: 0 })?.pending).toBe(false);
    // monthlyReserved가 없는 예전 서버는 전체 예약으로 진행 중 여부를 본다.
    expect(monthUsage({ ...base, monthlyReserved: undefined })?.pending).toBe(true);
    // 예약이 얼마든 막대 값은 정산한 값 그대로다.
    expect(monthUsage({ ...base, reserved: 5800 })?.percent).toBe(30);
    expect(monthUsage({ ...base, allowance: 0 })).toBeUndefined();
    expect(monthUsage({ ...base, used: Number.NaN })).toBeUndefined();
    expect(monthUsage(base)?.resetsAt).toBe(base.resetsAt);
  });

  it("이번 주는 서버의 이번 주 사용량을 주간 기준(월 한도 ÷ 4)으로 나누고 100%를 넘을 수 있다", () => {
    expect(weekUsage(base)).toEqual({
      percent: 20,
      tone: "normal",
      resetsAt: base.weekResetsAt,
      pending: false,
    });
    expect(weekUsage({ ...base, weekReserved: 300 })).toMatchObject({ percent: 20, pending: true });
    expect(weekUsage({ ...base, weekUsed: 6500 })?.percent).toBe(130);
    expect(weekUsage({ ...base, weekUsed: undefined })).toBeUndefined();
    expect(weekUsage({ ...base, weekResetsAt: undefined })).toBeUndefined();
  });

  it("비율 글자: 0%, 1% 미만, 내림(다 쓰기 전에는 100%가 아님), 넘은 값은 그대로", () => {
    expect(usagePercentText(0)).toBe("0%");
    expect(usagePercentText(0.4)).toBe("1% 미만");
    expect(usagePercentText(34.9)).toBe("34%");
    expect(usagePercentText(99.9)).toBe("99%");
    expect(usagePercentText(100)).toBe("100%");
    expect(usagePercentText(130.4)).toBe("130%");
  });

  it("AI 동작 곁은 1% 미만·약 N%, 예상 상한은 최대 N%(올림), 기록은 소수 한 자리", () => {
    expect(shareText(0)).toBe("0%");
    expect(shareText(0.07)).toBe("1% 미만");
    expect(shareText(2.4)).toBe("약 2%");
    expect(shareText(1.2, { max: true })).toBe("최대 2%");
    expect(requestShareLabel(14, 20000)).toBe("이번 요청 1% 미만");
    // 서버 한도를 모르면 앱에 적어 둔 값으로 나누지 않는다.
    expect(requestShareLabel(14, undefined)).toBeUndefined();
    expect(requestShareLabel(600, 20000)).toBe("이번 요청 약 3%");
    expect(requestShareLabel(600, 0)).toBeUndefined();
    expect(recordShareText(0)).toBe("0%");
    expect(recordShareText(0.05)).toBe("0.1% 미만");
    expect(recordShareText(0.3)).toBe("0.3%");
    expect(recordShareText(2)).toBe("2%");
    expect(recordShareText(12.4)).toBe("12%");
  });

  it("초기화 시각은 한국 시간으로 적는다", () => {
    expect(usageResetText(base.weekResetsAt)).toMatch(/12월 28일 \(월\) 09:00에 초기화$/);
    expect(usageResetText(base.resetsAt)).toMatch(/1월 1일 \(금\) 09:00에 초기화$/);
    expect(usageResetText("잘못된 값")).toBeUndefined();
  });
});

function wrap(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

function mockUsage(
  credits: AICredits | undefined,
  {
    mode = "connected",
    isError = false,
    isPending = false,
    refetch = vi.fn(),
  }: { mode?: string; isError?: boolean; isPending?: boolean; refetch?: () => void } = {},
) {
  vi.mocked(useWorkspace).mockReturnValue({
    mode,
    user: { id: "me" },
    data: {
      aiRuns: [
        { id: "a", userId: "me", status: "complete", createdAt: new Date().toISOString() },
        { id: "b", userId: "me", status: "failed", createdAt: new Date().toISOString() },
      ],
    },
  } as unknown as ReturnType<typeof useWorkspace>);
  vi.mocked(useAIUsage).mockReturnValue({
    data: credits ? { credits } : undefined,
    isError,
    isPending,
    refetch,
  } as unknown as ReturnType<typeof useAIUsage>);
}

function show(...args: Parameters<typeof mockUsage>) {
  mockUsage(...args);
  return wrap(<UsageDetails />);
}

const bar = (name: string) => screen.getByRole("meter", { name });

describe("설정 › 사용량: 이번 주·이번 달 막대", () => {
  it("평소: 두 막대에 'N% 사용'과 초기화 시각, 주간 기준 안내가 보이고 크레딧 숫자는 없다", () => {
    const { container } = show(base);
    const week = bar("이번 주 AI 사용량(주간 기준 대비)");
    const month = bar("이번 달 AI 사용량");
    expect(week.getAttribute("aria-valuenow")).toBe("20");
    expect(week.getAttribute("aria-valuetext")).toBe("20% 사용");
    expect(month.getAttribute("aria-valuenow")).toBe("30");
    expect(screen.getByText("20% 사용")).toBeTruthy();
    expect(screen.getByText("30% 사용")).toBeTruthy();
    expect(screen.getByText(/12월 28일 \(월\) 09:00에 초기화$/)).toBeTruthy();
    // 월 기본분 예약(800)이 진행 중이라 막대에는 넣지 않고 끝나면 반영된다고 적는다.
    expect(
      screen.getByText(/1월 1일 \(금\) 09:00에 초기화 · 진행 중인 요청은 끝나면 반영돼요$/),
    ).toBeTruthy();
    expect(
      screen.getByText("주간 막대는 월 한도를 4주로 나눈 기준이에요. 실제 제한은 월 한도예요."),
    ).toBeTruthy();
    expect(screen.getByText(/이번 달 AI 요청 2번 · 성공 1번 · 실패 1번/)).toBeTruthy();
    expect(container.querySelectorAll('.ds-usage-meter[data-tone="normal"]')).toHaveLength(2);
    expect(container.textContent).not.toMatch(/크레딧|13,200|20,000/);
  });

  it("80% 이상: 진한 글자의 짧은 안내", () => {
    const { container } = show({ ...base, used: 16500, monthlyReserved: 500, reserved: 500 });
    expect(screen.getByText("82% 사용")).toBeTruthy();
    expect(screen.getByText("한도에 가까워요. 답변 깊이를 낮추면 사용량이 줄어요.")).toBeTruthy();
    expect(container.querySelector('.ds-usage-meter[data-tone="caution"]')).toBeTruthy();
  });

  it("100%: 다 썼다고 알리고 초기화 시각을 함께 둔다. 추가 지급분이 있으면 그것을 쓰는 중이라고 알린다", () => {
    const { container, unmount } = show({
      ...base,
      used: 20000,
      monthlyReserved: 0,
      reserved: 0,
      balance: 0,
    });
    expect(screen.getByText("100% 사용")).toBeTruthy();
    expect(screen.getByText("이번 달 한도를 다 썼어요. 초기화되면 다시 쓸 수 있어요.")).toBeTruthy();
    expect(screen.getByText(/1월 1일 \(금\) 09:00에 초기화$/)).toBeTruthy();
    expect(container.querySelector('.ds-usage-meter[data-tone="full"]')).toBeTruthy();
    unmount();
    const extra = show({ ...base, used: 20000, monthlyReserved: 0, reserved: 0, balance: 5000, grant: 5000 });
    // 추가로 받은 사용량으로 계속 쓰는 중이면 막힌 것(빨강)이 아니라 주의 색
    expect(extra.container.querySelector('.ds-usage-meter[data-tone="full"]')).toBeNull();
    expect(
      screen.getByText("이번 달 한도를 다 써서 추가로 받은 사용량을 쓰고 있어요."),
    ).toBeTruthy();
    expect(
      screen.getByText(/추가로 받은 사용량이 월 한도의 25%만큼 있어요\.$/),
    ).toBeTruthy();
  });

  it("주간 기준을 넘어도 막힌 것(빨강)으로 보이지 않고, 막대는 100에서 멈추되 값은 그대로 읽어 준다", () => {
    const { container } = show({ ...base, weekUsed: 6500 });
    const week = bar("이번 주 AI 사용량(주간 기준 대비)");
    expect(week.getAttribute("aria-valuenow")).toBe("100");
    expect(week.getAttribute("aria-valuetext")).toBe("130% 사용");
    expect(screen.getByText("130% 사용")).toBeTruthy();
    expect(
      screen.getByText("이번 주 기준을 넘었어요. 이번 달 한도 안에서는 계속 쓸 수 있어요."),
    ).toBeTruthy();
    expect(container.querySelector('.ds-usage-meter[data-tone="full"]')).toBeNull();
    expect(container.querySelector('.ds-usage-meter[data-tone="caution"]')).toBeTruthy();
  });

  it("이번 달 한도를 다 썼으면 주간 안내에 '이번 달 한도 안에서는 계속 쓸 수 있어요'를 붙이지 않는다", () => {
    show({ ...base, used: 20000, monthlyReserved: 0, reserved: 0, balance: 0, weekUsed: 6500 });
    expect(screen.getByText("이번 주 기준을 넘었어요.")).toBeTruthy();
    expect(screen.queryByText(/이번 달 한도 안에서는 계속 쓸 수 있어요/)).toBeNull();
    expect(screen.getByText("이번 달 한도를 다 썼어요. 초기화되면 다시 쓸 수 있어요.")).toBeTruthy();
  });

  it("서버가 이번 주 값을 주지 않으면(마이그레이션 전) 주간 막대를 지어내지 않는다", () => {
    show({ ...base, weekUsed: undefined, weekStart: undefined, weekResetsAt: undefined });
    expect(screen.queryByRole("meter", { name: "이번 주 AI 사용량(주간 기준 대비)" })).toBeNull();
    expect(bar("이번 달 AI 사용량")).toBeTruthy();
    expect(screen.queryByText(/주간 막대는/)).toBeNull();
  });

  it("사용 기록은 접어 두고, 펼치면 줄마다 월 한도 대비 %로 보인다", () => {
    show({
      ...base,
      ledger: [
        { id: "c", createdAt: "2026-12-18T05:00:00Z", amount: -60, kind: "charge", model: "gemini-3-flash" },
        { id: "r", createdAt: "2026-12-18T04:00:00Z", amount: 0, kind: "refund" },
        { id: "g", createdAt: "2026-12-01T00:00:00Z", amount: 5000, kind: "grant" },
      ],
    });
    const toggle = screen.getByRole("button", { name: "사용 기록" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(toggle);
    // 표 대신 설정의 다른 칸과 같은 줄로 보여 줍니다(D-DS-28).
    const history = toggle.closest<HTMLElement>(".usage-history")!;
    const rows = [...history.querySelectorAll(".set-row")];
    expect(within(history).getByText(/월 한도에서 차지한 비율/)).toBeTruthy();
    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringMatching(/^AI 사용.*gemini-3-flash0\.3%$/),
      expect.stringMatching(/^차감 안 함.*0%$/),
      expect.stringMatching(/^추가 사용량 받음.*\+25%$/),
    ]);
    expect(history.textContent).not.toContain("크레딧");
  });

  it("미리보기·불러오지 못함·불러오는 중에는 값을 지어내지 않고 빈 막대와 안내를 둔다", () => {
    const { container, unmount } = show(undefined, { mode: "preview" });
    expect(screen.queryAllByRole("meter")).toHaveLength(0);
    expect(screen.getByText("미리보기에서는 AI를 실행할 수 없어 사용량을 세지 않아요.")).toBeTruthy();
    expect(container.querySelector(".ds-usage-card")?.getAttribute("aria-hidden")).toBe("true");
    unmount();

    const refetch = vi.fn();
    const failed = show(undefined, { isError: true, refetch });
    expect(screen.getByRole("alert").textContent).toContain("사용량을 불러오지 못했어요.");
    fireEvent.click(screen.getByRole("button", { name: "다시 불러오기" }));
    expect(refetch).toHaveBeenCalled();
    failed.unmount();

    show(undefined, { isPending: true });
    expect(screen.getByRole("status").textContent).toBe("사용량을 불러오는 중");
    expect(screen.queryAllByRole("meter")).toHaveLength(0);
  });
});

describe("입력창 아래: 이번 달에 쓴 비율과 안내 한 줄", () => {
  const line = (credits: AICredits, props: { runId?: string; usedCredits?: number } = {}) => {
    mockUsage(credits);
    const { container } = wrap(<AIComposerUsage {...props} />);
    return container.querySelector(".composer-usage-note")!;
  };

  it("평소에는 고리와 'N%'만 보이고 이름이 뜻을 말하며, 80% 이상이면 '한도에 가까워요'를 알린다", () => {
    const normal = line(base);
    const link = screen.getByRole("link", { name: "이번 달 30% 사용, 사용량 보기" });
    expect(link.textContent).toBe("30%");
    expect(link.getAttribute("href")).toContain("settings=usage");
    expect(normal.textContent).toBe("");
    expect(normal.getAttribute("data-tone")).toBe("normal");
    cleanup();
    const caution = line({ ...base, used: 16500, monthlyReserved: 500, reserved: 500 });
    expect(caution.textContent).toBe("이번 달 82% 사용 · 한도에 가까워요");
    expect(caution.getAttribute("data-tone")).toBe("caution");
  });

  it("정산 기준으로는 남았어도 진행 중인 요청이 남은 한도를 잡아 서버가 막으면 비율 대신 그렇게 알린다", () => {
    // 정산 19000(95%) + 진행 중 예약 1000 → 잔액 0. 서버는 새 요청을 거절한다.
    const held = line({ ...base, used: 19000, monthlyReserved: 1000, reserved: 1000, balance: 0 });
    expect(held.textContent).toBe("남은 한도가 진행 중인 요청에 잡혀 있어요");
    expect(held.getAttribute("data-tone")).toBe("caution");
    cleanup();
    show({ ...base, used: 19000, monthlyReserved: 1000, reserved: 1000, balance: 0 });
    expect(screen.getByText("95% 사용")).toBeTruthy();
    expect(
      screen.getByText("남은 한도가 진행 중인 요청에 잡혀 있어요. 요청이 정리되면 다시 쓸 수 있어요."),
    ).toBeTruthy();
  });

  it("다 쓰면 좁은 자리에 맞게 짧게, 초기화 시각(요일 없이)과 함께 알린다", () => {
    const full = line({ ...base, used: 20000, monthlyReserved: 0, reserved: 0, balance: 0 });
    expect(full.textContent).toMatch(/^한도를 다 썼어요 · 1월 1일 09:00에 초기화$/);
    expect(full.getAttribute("data-tone")).toBe("full");
    cleanup();
    const extra = line({ ...base, used: 20000, monthlyReserved: 0, reserved: 0, balance: 4000, grant: 4000 });
    expect(extra.textContent).toBe("이번 달 한도를 다 써서 추가 사용량을 쓰는 중");
    expect(extra.getAttribute("data-tone")).toBe("caution");
  });

  it("방금 요청이 쓴 양은 월 한도 대비로, 비율에 마우스를 올리면 함께 보인다", async () => {
    mockUsage(base);
    wrap(<AIComposerUsage runId="run-x" usedCredits={0.831} />);
    fireEvent.mouseEnter(screen.getByRole("link").parentElement!);
    expect(await screen.findByText("이번 달 30% 사용 · 이번 요청 1% 미만")).toBeTruthy();
    expect(document.body.textContent).not.toContain("크레딧");
  });
});
