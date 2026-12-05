import { t } from "@/lib/i18n";
import { parsePin } from "@/pages/reviews/pdf-pin";
import { parseStatus, parseSuggestion } from "@/pages/reviews/suggestion";

/** 위치 표시·제안 꼬리표 (예: `[p.1 @ 42%,18%]`, `[suggest]`, `[suggest-status:applied]`) */
const LEFTOVER_TAGS =
  /\[p\.\d+\s*@\s*\d+%,\d+%\]|\[suggest\]|\[suggest-status:[a-z]+\]/gu;

/**
 * 검토 댓글 본문을 알림·상세·할 일 설명에 보여 줄 글로 바꿔요. 검토 화면이 쓰는
 * 같은 파서(pdf-pin·suggestion)로 꼬리표와 JSON을 걷어 내요 (QA-31).
 * - 수정 제안 → `수정 제안: 원문 → 고친 문장`
 * - 학생 처리 답글 → `수정 제안을 반영했어요` / `수정 제안을 반영하지 않았어요 · 이유`
 * - 위치 표시가 붙은 댓글 → 표시를 뺀 글
 */
export function commentDisplayText(body: string): string {
  const status = parseStatus(body);
  if (status)
    return status.status === "applied"
      ? t("수정 제안을 반영했어요.")
      : status.reason
        ? t("수정 제안을 반영하지 않았어요. 이유: {reason}", {
            reason: status.reason,
          })
        : t("수정 제안을 반영하지 않았어요.");
  const suggestion = parseSuggestion(body);
  if (suggestion) {
    const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();
    return t("수정 제안: {quote} → {replacement}", {
      quote: oneLine(suggestion.quote),
      replacement: oneLine(suggestion.replacement),
    });
  }
  const text = parsePin(body)?.text ?? body;
  // 깨진 제안(JSON 없음 등)도 꼬리표와 JSON 줄은 보이지 않게 해요.
  return text
    .replace(LEFTOVER_TAGS, "")
    .split("\n")
    .filter((line) => !/^\s*\{.*"quote"\s*:/u.test(line))
    .join("\n")
    .trim();
}
