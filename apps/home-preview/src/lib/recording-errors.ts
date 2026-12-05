import { t } from "@/lib/i18n";

const LOCALIZED = /[ㄱ-ㆎ가-힣぀-ヿ一-鿿]/u;

/**
 * 마이크를 열지 못했을 때 브라우저 오류(영어 원문)를 무엇이·왜·어떻게로
 * 바꿔요. 권한 거부·장치 없음·다른 앱이 사용 중을 나눠 알려요 (QA-40).
 */
export function microphoneErrorMessage(error: unknown): string {
  const name = error instanceof Error ? error.name : "";
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "";
  if (name === "NotAllowedError" || name === "SecurityError")
    return t(
      "마이크 권한이 꺼져 있어요. 브라우저의 사이트 설정에서 마이크를 허용한 뒤 다시 시도해 주세요.",
    );
  if (
    name === "NotFoundError" ||
    name === "OverconstrainedError" ||
    /device not found|no device|not found/i.test(message)
  )
    return t(
      "마이크를 찾지 못했어요. 마이크가 연결돼 있는지 확인한 뒤 다시 시도해 주세요.",
    );
  if (
    name === "NotReadableError" ||
    name === "AbortError" ||
    /could not start|in use|not readable/i.test(message)
  )
    return t(
      "다른 앱이 마이크를 쓰고 있어 녹음을 시작하지 못했어요. 그 앱을 닫은 뒤 다시 시도해 주세요.",
    );
  if (message && LOCALIZED.test(message)) return message;
  return t(
    "예상하지 못한 문제로 녹음을 시작하지 못했어요. 잠시 뒤 다시 시도해 주세요.",
  );
}
