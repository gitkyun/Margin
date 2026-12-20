import { t } from "@/lib/i18n";
import { formatInstant } from "@/lib/datetime";
import { timeParts } from "@/lib/time-format";
import { useQuery } from "@tanstack/react-query";
import { useWorkspace } from "./workspace";
import { assertConnected, friendlyError } from "./supabase";
/** 서버 `rms_ai_credit_allowance()`와 같은 월 한도. 서버 값을 아직 받지 못한 곳(예상 사용량)에서만 씁니다. */
export const MONTHLY_AI_CREDITS = 20000;
/** 사용량 막대가 주의(진한 글자 안내)로 바뀌는 비율(%) */
export const USAGE_CAUTION_PERCENT = 80;
/** 다 쓴 것으로 보는 비율(%) */
export const USAGE_FULL_PERCENT = 100;
/** 주간 막대의 기준: 월 한도를 몇 주로 나누는가. 안내용이고 서버는 주간 제한을 두지 않아요(D-PRD-29). */
export const WEEKS_PER_MONTH_GUIDE = 4;
export interface AICreditEntry {
  id: string;
  createdAt: string;
  amount: number;
  kind: string;
  model?: string;
  runId?: string;
}
/**
 * 서버 `rms_ai_credit_summary`가 돌려주는 값. 단위는 서버 정산 단위(사용자에게는 숫자로 보이지 않고
 * 한도 대비 %로만 보여요, D-PRD-29).
 */
export interface AICredits {
  balance: number;
  allowance: number;
  /** 정산 전 예약 전체(월 기본분 + 추가 지급분) */
  reserved: number;
  /** 이번 달 월 기본분에서 정산한 사용량 */
  used: number;
  /** 추가 지급 잔액. 서버에서는 아직 정산하지 않은 예약을 포함합니다. */
  grant?: number;
  resetsAt: string;
  ledger: AICreditEntry[];
  /** 예약 중 월 기본분에서 잡은 몫(2026-12-20 마이그레이션부터) */
  monthlyReserved?: number;
  /** 이번 주(한국 시간 월요일 오전 9시 = UTC 월요일 0시부터, 월 초기화와 같은 시각) 정산한 사용량(2026-12-20 마이그레이션부터) */
  weekUsed?: number;
  /** 이번 주에 시작해 아직 정산하지 않은 예약(막대에는 넣지 않음) */
  weekReserved?: number;
  weekStart?: string;
  weekResetsAt?: string;
}

export type UsageTone = "normal" | "caution" | "full";

/** 막대 하나의 값: 한도(또는 기준) 대비 사용 비율과 초기화 시각 */
export interface UsageReading {
  /** 사용 비율(%). 주간 기준은 100을 넘을 수 있어요. */
  percent: number;
  tone: UsageTone;
  resetsAt: string;
  /** 아직 정산하지 않은 진행 중 요청이 있는지. 막대에는 넣지 않고 끝나면 반영된다고만 적어요. */
  pending: boolean;
}

export function usageTone(percent: number): UsageTone {
  if (percent >= USAGE_FULL_PERCENT) return "full";
  if (percent >= USAGE_CAUTION_PERCENT) return "caution";
  return "normal";
}

const finite = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

/**
 * 이번 달 막대: 월 기본분 정산 ÷ 월 한도. 서버 값만 쓰고, 사용량은 정산한 값만 보입니다(AGENTS.md).
 * 진행 중 예약(`monthlyReserved`, 예전 서버면 `reserved`)은 막대에 넣지 않고 `pending`으로만 알려요.
 */
export function monthUsage(credits: AICredits): UsageReading | undefined {
  if (!finite(credits.allowance) || credits.allowance <= 0) return undefined;
  if (!finite(credits.used)) return undefined;
  const reserved = finite(credits.monthlyReserved)
    ? credits.monthlyReserved
    : finite(credits.reserved)
      ? credits.reserved
      : 0;
  const percent = (100 * Math.max(0, credits.used)) / credits.allowance;
  return {
    percent,
    tone: usageTone(percent),
    resetsAt: credits.resetsAt,
    pending: reserved > 0,
  };
}

/** 이번 주 막대: 이번 주 사용량 ÷ (월 한도 ÷ 4). 서버가 이번 주 값을 주지 않으면(마이그레이션 전) 없음. */
export function weekUsage(credits: AICredits): UsageReading | undefined {
  if (!finite(credits.allowance) || credits.allowance <= 0) return undefined;
  if (!finite(credits.weekUsed) || !credits.weekResetsAt) return undefined;
  const guide = credits.allowance / WEEKS_PER_MONTH_GUIDE;
  const percent = (100 * Math.max(0, credits.weekUsed)) / guide;
  return {
    percent,
    tone: usageTone(percent),
    resetsAt: credits.weekResetsAt,
    pending: finite(credits.weekReserved) && credits.weekReserved > 0,
  };
}

/** 막대 옆 비율: 0%, 1% 미만, 34%. 다 쓰기 전에는 100%로 보이지 않게 내림합니다. */
export function usagePercentText(percent: number): string {
  if (!(percent > 0)) return "0%";
  if (percent < 1) return t("1% 미만");
  return `${Math.floor(percent)}%`;
}

/** 정산 금액이 월 한도에서 차지하는 비율(%) */
export function shareOfMonth(amount: number, allowance: number) {
  return finite(amount) && finite(allowance) && allowance > 0
    ? (100 * Math.abs(amount)) / allowance
    : undefined;
}

/** AI 동작 곁의 짧은 크기: 1% 미만, 약 3%. `max`면 예상 상한이라 올림하고 '최대'를 붙여요. */
export function shareText(percent: number, { max = false } = {}): string {
  if (percent === 0) return "0%";
  if (percent < 1) return t("1% 미만");
  return max
    ? t("최대 {percent}%", { percent: Math.ceil(percent) })
    : t("약 {percent}%", { percent: Math.round(percent) });
}

/** 기록 줄(사용 기록·실행 내역)의 크기: 0.1% 미만, 0.3%, 2.5%, 12% */
export function recordShareText(percent: number): string {
  if (percent === 0) return "0%";
  if (percent < 0.1) return t("0.1% 미만");
  return percent < 10
    ? `${Number(percent.toFixed(1))}%`
    : `${Math.round(percent)}%`;
}

/**
 * 초기화 시각 한 줄: '12월 28일 (월) 09:00에 초기화'(한국 시간, 시각 표기 설정을 따름). 읽을 수 없으면 없음.
 * 초기화는 늘 한 달 안이라 해가 바뀌어도 연도를 붙이지 않아요. 좁은 자리(입력창 아래)는 요일을 뺍니다.
 */
export function usageResetText(
  iso: string | undefined,
  { compact = false }: { compact?: boolean } = {},
): string | undefined {
  const when = formatInstant(iso, {
    month: "long",
    day: "numeric",
    ...(compact ? {} : { weekday: "short" as const }),
    ...timeParts(),
  });
  return when ? t("{when}에 초기화", { when }) : undefined;
}

/** 이번 요청이 월 한도에서 차지한 크기: '이번 요청 1% 미만'. 서버 한도를 모르면 만들지 않아요. */
export function requestShareLabel(
  used: number,
  /** 서버가 준 월 한도. 모르면 비율을 만들지 않아요(앱에 적어 둔 값으로 나누지 않음). */
  allowance: number | undefined,
): string | undefined {
  if (allowance === undefined) return undefined;
  const percent = shareOfMonth(used, allowance);
  return percent === undefined
    ? undefined
    : t("이번 요청 {share}", { share: shareText(percent) });
}

/**
 * 지금 새 요청을 보낼 수 없는지: 서버의 잔액(정산 + 진행 중 예약을 뺀 값, 추가 지급분 포함)이 0 이하.
 * 막대는 정산한 값만 보이지만, 보낼 수 있는지는 서버가 실제로 막는 기준(잔액)을 따라요(검수 #270 D5).
 */
export function usageBlocked(credits: AICredits | undefined): boolean {
  return !!credits && finite(credits.balance) && credits.balance <= 0;
}

/**
 * 입력창 아래·작업 화면의 한 줄: 이번 달 남은 비율(정산한 값 기준).
 * 정산 기준으로는 남았어도 진행 중인 요청이 남은 한도를 잡고 있어 서버가 막으면 그렇게 알려요.
 */
export function monthRemainingLabel(credits: AICredits): string {
  const month = monthUsage(credits);
  if (!month) {
    return finite(credits.allowance) && credits.allowance <= 0
      ? t("이번 달 AI 한도가 없어요.")
      : t("사용량을 불러오지 못했어요.");
  }
  const left = Math.max(0, USAGE_FULL_PERCENT - month.percent);
  if (left <= 0)
    return finite(credits.balance) && credits.balance > 0
      ? t("이번 달 한도를 다 써서 추가 사용량을 쓰는 중")
      : t("이번 달 한도를 다 썼어요");
  if (usageBlocked(credits)) return t("남은 한도가 진행 중인 요청에 잡혀 있어요");
  return left < 1
    ? t("이번 달 1% 미만 남음")
    : t("이번 달 {percent}% 남음", { percent: Math.floor(left) });
}

/** Reservations are provisional; only settled debits count as actual usage. */
export function runCreditUsage(credits: AICredits | undefined, runId: string) {
  const entries = credits?.ledger.filter(
    (entry) =>
      entry.runId === runId &&
      ["usage", "charge", "debit", "settle", "settlement", "refund"].includes(
        entry.kind,
      ),
  );
  return entries?.length
    ? Math.abs(entries.reduce((sum, entry) => sum + entry.amount, 0))
    : undefined;
}
export interface AIUsage {
  credits?: AICredits;
  total: number;
  complete: number;
  failed: number;
  running: number;
  cancelled: number;
  limit: number;
  windowHours: number;
}
export function useAIUsage() {
  const { user, mode } = useWorkspace();
  return useQuery({
    queryKey: ["ai-usage", user.id],
    enabled: mode === "connected",
    staleTime: 30000,
    refetchInterval: 60000,
    retry: false,
    queryFn: async () => {
      const { data, error } = await assertConnected().rpc("rms_ai_usage");
      if (error) throw new Error(friendlyError(error));
      return data as AIUsage;
    },
  });
}
