import {
  monthRemainingLabel,
  requestShareLabel,
  runCreditUsage,
  useAIUsage,
} from "@/lib/ai-usage";
import { t } from "@/lib/i18n";
import "./ai-controls.css";

/** 작업 화면의 AI 사용량 한 줄: 이번 달 남은 비율, 또는 방금 실행한 요청의 크기(월 한도 대비 %, D-PRD-29). */
export function AICreditStatus({ runId }: { runId?: string }) {
  const usage = useAIUsage();
  const credits = usage.isError ? undefined : usage.data?.credits;
  const actual = runId ? runCreditUsage(credits, runId) : undefined;
  const request =
    actual === undefined ? undefined : requestShareLabel(actual, credits?.allowance);
  return (
    <p className="ai-credit-status" role="status">
      {runId
        ? (request ?? t("이번 요청의 실제 사용량은 정산 후 표시돼요."))
        : credits
          ? monthRemainingLabel(credits)
          : usage.isError
            ? t("사용량을 불러오지 못했어요.")
            : t("사용량은 서버 연결 후 표시돼요.")}
      {!runId && <small>{t("실제로 처리한 양으로 계산해요.")}</small>}
    </p>
  );
}
