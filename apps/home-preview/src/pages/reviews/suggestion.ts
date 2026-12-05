/**
 * 교수 수정 제안(docs/product/spec-professor-suggestions-2026-12-02.md 7절, v1: 마이그레이션 없음).
 *
 * 제안 = 검토 댓글 본문. 위치 표시(pdf-pin.ts)와 같은 줄에 `[suggest]` 꼬리표를 붙이고,
 * 둘째 줄은 꼬리표를 모르는 예전 화면에서도 뜻이 통하는 한 줄, 셋째 줄부터 JSON 한 덩어리.
 *
 *   [p.3 @ 42%,18%][suggest]
 *   수정 제안: 참여자들은 → 연구 참여자는
 *   {"quote":"참여자들은","replacement":"연구 참여자는","reason":"용어 통일"}
 *
 * 학생의 처리 결과는 그 댓글의 답글로 남겨요. 마지막 처리 답글이 현재 상태예요.
 *   [suggest-status:applied]
 *   [suggest-status:declined] 이유
 */

export const SUGGESTION_MAX_LENGTH = 10_000;

const SUGGEST_TAG = "[suggest]";
const STATUS_TAG = /^\s*\[suggest-status:(applied|declined)\]\s*/;

export interface Suggestion {
  /** PDF에서 고른 원문 그대로 */
  quote: string;
  /** 교수님이 고친 문장 */
  replacement: string;
  /** 고친 이유(선택) */
  reason?: string;
}

export type SuggestionStatus = "open" | "applied" | "declined";

export type SuggestionError = "empty" | "unchanged" | "too-long";

/** 남기기 전에 막을 것: 빈 제안, 원문과 같은 제안, 너무 긴 제안. */
export function validateSuggestion(s: Suggestion): SuggestionError | null {
  const quote = s.quote.trim();
  const replacement = s.replacement.trim();
  if (!quote || !replacement) return "empty";
  if (quote === replacement) return "unchanged";
  if (quote.length + replacement.length + (s.reason?.length ?? 0) > SUGGESTION_MAX_LENGTH)
    return "too-long";
  return null;
}

/** 댓글 본문으로 바꿔요. `pinTag`는 pdf-pin 형식(`[p.3 @ 42%,18%]`)이고 없으면 생략해요. */
export function serializeSuggestion(s: Suggestion, pinTag = ""): string {
  const payload: Suggestion = {
    quote: s.quote.trim(),
    replacement: s.replacement.trim(),
    ...(s.reason?.trim() ? { reason: s.reason.trim() } : {}),
  };
  const oneLine = (text: string) => text.replace(/\s+/g, " ");
  return [
    `${pinTag}${SUGGEST_TAG}`,
    // i18n-ignore: 서버에 저장되는 사람이 읽는 한 줄(자료). 화면 문구가 아니에요.
    `수정 제안: ${oneLine(payload.quote)} → ${oneLine(payload.replacement)}`,
    JSON.stringify(payload),
  ].join("\n");
}

/** 제안 댓글이면 내용을, 아니면(꼬리표 없음·JSON 깨짐·빈 제안) null을 줘요. */
export function parseSuggestion(body: string): Suggestion | null {
  const firstLine = body.split("\n", 1)[0] ?? "";
  if (!firstLine.includes(SUGGEST_TAG)) return null;
  const start = body.indexOf("{");
  if (start < 0) return null;
  try {
    const data = JSON.parse(body.slice(start)) as Partial<Suggestion>;
    if (typeof data.quote !== "string" || typeof data.replacement !== "string")
      return null;
    if (!data.quote.trim() || !data.replacement.trim()) return null;
    return {
      quote: data.quote,
      replacement: data.replacement,
      ...(typeof data.reason === "string" && data.reason.trim()
        ? { reason: data.reason }
        : {}),
    };
  } catch {
    return null;
  }
}

export function serializeStatus(
  status: Exclude<SuggestionStatus, "open">,
  reason = "",
): string {
  const tail = status === "declined" && reason.trim() ? ` ${reason.trim()}` : "";
  return `[suggest-status:${status}]${tail}`;
}

/** 처리 답글이면 상태와 이유를 줘요. */
export function parseStatus(
  body: string,
): { status: Exclude<SuggestionStatus, "open">; reason?: string } | null {
  const match = body.match(STATUS_TAG);
  if (!match) return null;
  const reason = body.slice(match[0].length).trim();
  return {
    status: match[1] as "applied" | "declined",
    ...(reason ? { reason } : {}),
  };
}

type StatusReply = {
  body: string;
  createdAt: string;
  deletedAt?: string;
  userId?: string;
};

/**
 * 처리 답글로 셀 답글인지. 처리 상태는 검토를 보낸 쪽(학생)만 남겨요(QA-66).
 * 교수님이 답글 첫머리에 같은 꼬리표를 적어도 상태로 세지 않아요. 서버도 같은 규칙으로 막아요
 * (`rms_guard_suggestion_status`).
 */
export function isStatusReply(
  reply: StatusReply,
  canSetStatus: (userId: string | undefined) => boolean,
): boolean {
  return !reply.deletedAt && !!parseStatus(reply.body) && canSetStatus(reply.userId);
}

/**
 * 답글 중 보낸 쪽이 남긴 마지막 처리 답글이 현재 상태예요. 제안 댓글이 그 뒤에 고쳐졌으면(규칙 5)
 * 학생 처리는 '다시 확인 필요'로 돌아가 open이 돼요.
 */
export function currentStatus(
  suggestion: { editedAt?: string; createdAt: string },
  replies: ReadonlyArray<StatusReply>,
  canSetStatus: (userId: string | undefined) => boolean,
): { status: SuggestionStatus; reason?: string } {
  const editedAt = suggestion.editedAt ?? suggestion.createdAt;
  let latest: { status: SuggestionStatus; reason?: string; at: string } | null = null;
  for (const reply of replies) {
    if (!isStatusReply(reply, canSetStatus)) continue;
    const parsed = parseStatus(reply.body);
    if (!parsed) continue;
    if (!latest || reply.createdAt >= latest.at)
      latest = { ...parsed, at: reply.createdAt };
  }
  if (!latest || latest.at < editedAt) return { status: "open" };
  return { status: latest.status, ...(latest.reason ? { reason: latest.reason } : {}) };
}

/** 원고(평문)에서 원문이 정확히 몇 번 나오는지. '원고에서 바꾸기'는 1일 때만 보여요(규칙 4). */
export function countOccurrences(haystack: string, needle: string): number {
  const target = needle.trim();
  if (!target) return 0;
  let count = 0;
  let from = 0;
  for (;;) {
    const at = haystack.indexOf(target, from);
    if (at < 0) return count;
    count += 1;
    from = at + target.length;
  }
}
