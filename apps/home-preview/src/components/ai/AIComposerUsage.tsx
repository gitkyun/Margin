import { Link } from "react-router-dom";
import { Majini } from "@/components/brand/Majini";
import { Button } from "@/components/ui/button";
import { Hint } from "@/components/ui/hint";
import {
  monthUsage,
  monthUsageLabel,
  requestShareLabel,
  runCreditUsage,
  usageBlocked,
  usagePercentText,
  usageResetText,
  useAIUsage,
  weekUsage,
} from "@/lib/ai-usage";
import { t } from "@/lib/i18n";
import "./composer.css";

/**
 * 입력창 아래 칸 오른쪽 끝의 이번 달 사용량: 작은 고리와 'N%'(정산한 값 ÷ 월 한도, D-PRD-29). 누르면 설정의 사용량으로 갑니다.
 * 좁은 창에서는 80% 전까지 고리만 보이고, 값은 말풍선과 낭독 이름이 말합니다.
 * 80%를 넘거나 다 썼거나 막힌 때만 아래에 한 줄 안내와 작은 마진이가 붙습니다(D-PRD-30). 평소에는 말이 없습니다.
 * 진행 중인 요청이 남은 한도를 잡고 있어 서버가 막으면 비율 대신 그렇게 알립니다(잔액 기준).
 */
export function AIComposerUsage({
  runId,
  usedCredits,
}: {
  runId?: string;
  usedCredits?: number;
}) {
  const usage = useAIUsage();
  const credits = usage.isError ? undefined : usage.data?.credits;
  const month = credits ? monthUsage(credits) : undefined;
  const week = credits ? weekUsage(credits) : undefined;
  const used = runId
    ? (runCreditUsage(credits, runId) ?? usedCredits)
    : undefined;
  const request =
    used === undefined ? undefined : requestShareLabel(used, credits?.allowance);
  const blocked = usageBlocked(credits);
  const exhausted = month?.tone === "full" && blocked;
  const held = blocked && !!month && month.tone !== "full";
  const summary = credits
    ? exhausted
      ? t("한도를 다 썼어요")
      : monthUsageLabel(credits)
    : usage.isError
      ? t("사용량을 불러오지 못했어요.")
      : usage.fetchStatus === "fetching"
        ? t("사용량을 불러오는 중")
        : t("사용량은 서버 연결 후 표시돼요.");
  // 안내 줄은 좁아서, 다 썼을 때는 '한도를 다 썼어요 · 1월 1일 09:00에 초기화'처럼 짧게 둡니다.
  const detail = exhausted
    ? usageResetText(month.resetsAt, { compact: true })
    : !held && month?.tone === "caution"
      ? t("한도에 가까워요")
      : !held && month?.tone === "normal" && week && week.tone !== "normal"
        ? week.tone === "full"
          ? t("이번 주 기준을 넘었어요")
          : t("이번 주 기준에 가까워요")
        : undefined;
  const heads =
    !!month && (held || month.tone !== "normal" || (!!week && week.tone !== "normal"));
  const tone =
    held || (month?.tone === "full" && !exhausted) ? "caution" : month?.tone;
  const loading = !credits && !usage.isError && usage.fetchStatus === "fetching";
  return (
    <>
      {month && (
        <Hint label={[summary, request].filter(Boolean).join(" · ")} position="top-center">
          <Link
            className="composer-usage"
            data-tone={tone}
            to="?settings=usage"
            aria-label={t("{usage}, 사용량 보기", { usage: summary })}
          >
            <span className="composer-usage-percent">{usagePercentText(month.percent)}</span>
            <UsageRing percent={month.percent} />
          </Link>
        </Hint>
      )}
      <p className="composer-usage-note" data-tone={tone} aria-live="polite">
        {(heads || (!month && !loading)) && (
          <>
            {/* 작아서 움직이지 않는 한 장. 글자가 먼저이고 캐릭터는 거듭니다. */}
            {heads && (
              <Majini
                className="composer-usage-mascot"
                mood="attention"
                size={20}
                animate={false}
              />
            )}
            <span>
              {summary}
              {detail && ` · ${detail}`}
            </span>
            {usage.isError && (
              <Button variant="link" size="sm" onClick={() => void usage.refetch()}>
                {t("다시 불러오기")}
              </Button>
            )}
          </>
        )}
      </p>
    </>
  );
}

/** 글자 옆 16px 고리. 뜻은 옆 숫자와 링크 이름이 말하므로 낭독에서는 뺍니다. */
function UsageRing({ percent }: { percent: number }) {
  const share = Math.max(0, Math.min(100, percent));
  return (
    <svg className="composer-usage-ring" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.25" />
      {share > 0 && (
        <circle
          cx="8"
          cy="8"
          r="6.25"
          pathLength="100"
          strokeDasharray={`${Math.max(4, share)} 100`}
          transform="rotate(-90 8 8)"
        />
      )}
    </svg>
  );
}
