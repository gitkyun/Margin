import { t } from "@/lib/i18n";

/**
 * 연결이 끊겼을 때 상단 띠 문구. 미리보기는 이 브라우저에 바로 저장되므로
 * '다시 저장해 주세요'라고 하지 않아요 (QA-65).
 */
export function offlineBannerText(preview: boolean): string {
  return preview
    ? t("인터넷 연결이 끊겼어요. 미리보기 내용은 이 브라우저에 계속 저장돼요.")
    : t("인터넷 연결이 끊겼어요. 연결되면 다시 저장해 주세요.");
}
