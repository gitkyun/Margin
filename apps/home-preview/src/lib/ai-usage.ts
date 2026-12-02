import { t } from "@/lib/i18n";
import { useQuery } from "@tanstack/react-query";
import { useWorkspace } from "./workspace";
import { assertConnected, friendlyError } from "./supabase";
export const MONTHLY_AI_CREDITS = 20000;
export interface AICreditEntry {
  id: string;
  createdAt: string;
  amount: number;
  kind: string;
  model?: string;
  runId?: string;
}
export interface AICredits {
  balance: number;
  allowance: number;
  reserved: number;
  used: number;
  /** 추가 지급 잔액. 서버에서는 아직 정산하지 않은 예약을 포함합니다. */
  grant?: number;
  resetsAt: string;
  ledger: AICreditEntry[];
}
export function formatCredits(value: number) {
  return Math.round(value).toLocaleString();
}
/** 서버는 월 기본분의 정산 사용량과 전체 예약량을 따로 돌려줍니다. */
export function remainingCreditLabel(credits: AICredits): string {
  if (!Number.isFinite(credits.allowance) || !Number.isFinite(credits.used)) {
    return t("크레딧 정보를 불러오지 못했어요.");
  }
  if (credits.allowance <= 0) {
    return t("이번 달 지급된 크레딧이 없어요.");
  }
  const monthlyRemaining = Math.min(
    credits.allowance,
    Math.max(0, credits.allowance - credits.used),
  );
  return t("월 기본분 · {percent}% 남음", {
    percent: Math.floor((100 * monthlyRemaining) / credits.allowance),
  });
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
