import { t } from "@/lib/i18n";
import { createClient } from "@supabase/supabase-js";
import { localizeServerMessage } from "./server-messages";
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const configured = Boolean(url && key);
export const supabase = configured
  ? createClient(url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null;
export function assertConnected() {
  if (!supabase)
    throw new Error(
      t(
        "미리보기에서는 쓸 수 없는 기능이에요. 미리보기의 변경 내용은 이 브라우저에만 저장돼요.",
      ),
    );
  return supabase;
}
/** 화면 문구(한국어·일본어)가 들어 있는지. 영어 원문만 있는 메시지를 가려내요. */
const LOCALIZED = /[\u3131-\u318e\uac00-\ud7a3\u3040-\u30ff\u4e00-\u9fff]/u;
const KEPT_NOTE = () => t("입력한 내용은 그대로 있어요.");

export function friendlyError(error: unknown): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : t("요청을 처리하지 못했어요. 다시 시도해 주세요.");
  const name = error instanceof Error ? error.name : "";
  const message = localizeServerMessage(raw);
  // 브라우저 저장 공간(IndexedDB·localStorage)이 가득 찼을 때 (QA-40)
  if (
    name === "QuotaExceededError" ||
    /quota|storage.*full|disk.*full/i.test(message)
  )
    return `${t("브라우저 저장 공간이 가득 차서 저장하지 못했어요. 쓰지 않는 탭이나 사이트 데이터를 정리한 뒤 다시 시도해 주세요.")} ${KEPT_NOTE()}`;
  if (/fetch|network|Failed to|Load failed/i.test(message))
    return t(
      "서버에 연결하지 못했어요. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.",
    );
  if (/JWT|session|token|auth.*required/i.test(message))
    return t("로그인이 만료됐어요. 다시 로그인해 주세요.");
  if (
    /permission|denied|not.allowed|forbidden|not_found|not found/i.test(message)
  )
    return t("내용을 찾을 수 없거나 접근 권한이 없어요.");
  if (/conflict|stale/i.test(message))
    return t(
      "다른 창에서 내용이 바뀌었어요. 지금 쓴 내용을 복사해 둔 뒤 새로고침해 주세요.",
    );
  // 모르는 영어 원문은 그대로 보여 주지 않아요 (QA-40)
  if (message.length > 220 || !LOCALIZED.test(message))
    return `${t("예상하지 못한 문제로 요청을 마치지 못했어요. 잠시 뒤 다시 시도해 주세요.")} ${KEPT_NOTE()}`;
  return message;
}

/**
 * friendlyError에 그 화면만의 보존 안내를 붙여요. 일반 보존 안내가 이미
 * 들어 있으면 같은 말이 두 번 나오지 않게 빼고 붙여요.
 */
export function friendlyErrorWith(error: unknown, note: string): string {
  const message = friendlyError(error).replace(` ${KEPT_NOTE()}`, "");
  return `${message} ${note}`;
}

/** Verify the current password without replacing the app's active session. */
export function createPasswordVerificationClient() {
  if (!configured) throw new Error(t("서버에 연결하지 못했어요. 인터넷 연결을 확인한 뒤 다시 시도해 주세요."));
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
