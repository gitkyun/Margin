import { t } from "@/lib/i18n";
import { localizeServerMessage } from "@/lib/server-messages";

/**
 * 연구 도우미 서버(ai-assist) 오류를 화면 문구로 바꿉니다(IA v2 09 A3·A4).
 *
 * 분당 요청 제한(`RATE_LIMITED`)은 이번 달 한도 소진(`CREDITS_EXHAUSTED`)과 다른 짧은 제한이에요.
 * 예전에는 둘 다 "AI 사용 한도에 도달했어요"로 보여 한도가 남았는데도 다 쓴 것처럼 읽혔어요(2026-12-05 검수).
 * 그래서 요청 제한은 오류 코드로 따로 읽고, 서버가 준 대기 시간(`retryAfter`, 초)이 있으면 함께 보여 줍니다.
 */
export const RATE_LIMITED_CODE = "RATE_LIMITED";
export const CREDITS_EXHAUSTED_CODE = "CREDITS_EXHAUSTED";

/** 서버가 준 대기 시간(초)을 1~3600 사이 정수로 읽습니다. 모르는 값이면 undefined. */
export function readRetryAfter(value: unknown): number | undefined {
  const seconds =
    typeof value === "number"
      ? value
      : typeof value === "string" && /^\d+$/.test(value.trim())
        ? Number(value.trim())
        : NaN;
  return Number.isFinite(seconds) && seconds > 0
    ? Math.min(Math.ceil(seconds), 3600)
    : undefined;
}

/** 요청이 잦을 때(분당 제한) 문구. 이번 달 사용량과 상관없다는 점을 함께 알려요. */
export function rateLimitMessage(retryAfter?: number): string {
  const wait =
    retryAfter === undefined
      ? t("요청이 많아요. 잠시 뒤에 다시 보낼 수 있어요.")
      : retryAfter < 60
        ? t("요청이 많아요. {seconds}초 뒤에 다시 보낼 수 있어요.", {
            seconds: retryAfter,
          })
        : t("요청이 많아요. 약 {minutes}분 뒤에 다시 보낼 수 있어요.", {
            minutes: Math.ceil(retryAfter / 60),
          });
  return `${wait} ${t("이번 요청은 사용량에 들어가지 않았어요.")}`;
}

/** 오류 코드·서버 문구·대기 시간으로 보여 줄 문구를 정합니다. */
export function aiErrorMessage(
  code: string | undefined,
  message: string,
  retryAfter?: number,
): string {
  if (code === RATE_LIMITED_CODE) return rateLimitMessage(retryAfter);
  return localizeServerMessage(message);
}
