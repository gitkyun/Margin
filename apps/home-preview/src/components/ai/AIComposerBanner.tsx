import { useNavigate } from "react-router-dom";
import { Icon } from "@/components/icons";
import {
  monthRemainingLabel,
  monthUsage,
  requestShareLabel,
  runCreditUsage,
  usageResetText,
  useAIUsage,
  usageBlocked,
  weekUsage,
} from "@/lib/ai-usage";
import { Majini } from "@/components/brand/Majini";
import { t } from "@/lib/i18n";
import { ModelLogo } from "./ModelLogo";
import "./ai-controls.css";
import { PromoHeader } from "@/components/kokonut/ai-prompt";

export interface ComposerPromo {
  /** 권하는 모델 이름 */
  label: string;
  /** 서버가 알려 준 그 모델의 한 줄 설명 */
  note?: string;
  provider?: string;
}

export interface ComposerBannerCommand {
  label: string;
  description: string;
  icon: string;
  onChangeCommand: () => void;
}

/**
 * 입력창 위 한 줄 띠(Kokonut AI Input Selector / AI Input Search의 머리 줄).
 * 요청 종류를 골랐으면 그 설명과 '바꾸기 /'를, 고르지 않았으면 추천 모델 '써 보기'를 보여 줘요.
 */
export function AIComposerBanner({
  runId,
  usedCredits,
  usageHref,
  provider,
  promo,
  command,
  onTryPromo,
}: {
  /** 방금 보낸 요청의 실행 번호 */
  runId?: string;
  /** 서버 응답이 알려 준 이번 요청 사용량(원장보다 먼저 도착해요) */
  usedCredits?: number;
  usageHref: string;
  /** 지금 고른 모델의 제공사(로고용) */
  provider?: string;
  /** 지금 모델이 추천이 아닐 때만 */
  promo?: ComposerPromo;
  /** `/` 명령으로 고른 요청 종류 */
  command?: ComposerBannerCommand;
  onTryPromo?: () => void;
}) {
  if (command) {
    return (
      <div className="composer-command-header">
        <span className="composer-command-header-icon" aria-hidden="true">
          <Icon name={command.icon} size={14} />
        </span>
        <span className="composer-command-header-text">
          {command.description || command.label}
        </span>
        <button
          type="button"
          className="composer-command-header-btn"
          onClick={command.onChangeCommand}
        >
          {t("바꾸기")}
          <kbd>/</kbd>
        </button>
      </div>
    );
  }
  return promo ? (
    <PromoHeader
      model={promo.label}
      text={
        <>
          {t("추천")} · {promo.label}
          {promo.note ? (
            <span className="composer-banner-note"> · {promo.note}</span>
          ) : null}
        </>
      }
      action={t("시도하기")}
      canSwitch={!!onTryPromo}
      inUse={false}
      onAction={() => onTryPromo?.()}
    />
  ) : null;
}

/**
 * 입력창 아래 한 줄: 이번 달 남은 비율과 방금 보낸 요청의 크기(월 한도 대비 %, D-PRD-29).
 * 80% 넘게 쓰면 진한 글자와 짧은 안내, 다 쓰면 초기화 시각을 함께 보여 줘요.
 * 진행 중인 요청이 남은 한도를 잡고 있어 서버가 막으면 '남음' 대신 그렇게 알려요(잔액 기준).
 */
export function AIComposerUsage({
  runId,
  usedCredits,
}: {
  runId?: string;
  usedCredits?: number;
}) {
  const usage = useAIUsage();
  const navigate = useNavigate();
  const credits = usage.isError ? undefined : usage.data?.credits;
  const month = credits ? monthUsage(credits) : undefined;
  const week = credits ? weekUsage(credits) : undefined;
  const used = runId
    ? (runCreditUsage(credits, runId) ?? usedCredits)
    : undefined;
  const request =
    used === undefined ? undefined : requestShareLabel(used, credits?.allowance);
  // 입력창 아래는 좁아서, 다 썼을 때는 '한도를 다 썼어요 · 1월 1일 09:00에 초기화'처럼 짧게 둡니다.
  const blocked = usageBlocked(credits);
  const exhausted = month?.tone === "full" && blocked;
  const held = blocked && !!month && month.tone !== "full";
  const note = exhausted
    ? usageResetText(month.resetsAt, { compact: true })
    : !held && month?.tone === "caution"
      ? t("한도에 가까워요")
      : !held && month?.tone === "normal" && week && week.tone !== "normal"
        ? week.tone === "full"
          ? t("이번 주 기준을 넘었어요")
          : t("이번 주 기준에 가까워요")
        : undefined;
  // 이번 달이나 이번 주를 80% 넘게 쓰거나 진행 중인 요청이 남은 한도를 잡고 있으면, 글자 앞의 작은 마진이가
  // '확인' 표정이 돼요(D-PRD-30). 글자가 먼저, 캐릭터는 거들기.
  const heads =
    !!month && (held || month.tone !== "normal" || (!!week && week.tone !== "normal"));
  return (
    <div className="composer-usage-footer" aria-live="polite">
      <span>
        <span
          className="composer-usage-month"
          data-tone={
            held || (month?.tone === "full" && !exhausted)
              ? "caution"
              : month?.tone
          }
        >
          {/* 글자 안 맨 앞에 두어, 좁은 칸에서 줄이 바뀌어도 캐릭터만 따로 한 줄을 차지하지 않게. 작아서 움직이지 않는 한 장. */}
          {heads && (
            <Majini
              className="composer-usage-mascot"
              mood="attention"
              size={20}
              animate={false}
            />
          )}
          {credits
            ? exhausted
              ? t("한도를 다 썼어요")
              : monthRemainingLabel(credits)
            : usage.isError
              ? t("사용량을 불러오지 못했어요.")
              : usage.fetchStatus === "fetching"
                ? t("사용량을 불러오는 중")
                : t("사용량은 서버 연결 후 표시돼요.")}
          {note && ` · ${note}`}
        </span>
        {request && (
          <span className="composer-request-usage">{request}</span>
        )}
      </span>
      <button
        type="button"
        onClick={() =>
          usage.isError ? void usage.refetch() : navigate("?settings=usage")
        }
      >
        {usage.isError ? t("다시 불러오기") : t("사용량")}
      </button>
    </div>
  );
}
