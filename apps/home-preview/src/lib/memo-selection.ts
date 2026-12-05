/** 메모에서 고른 문장으로 만든 제목의 최대 글자 수 */
export const TITLE_FROM_MEMO_MAX = 40;

/** 줄 앞의 목록 기호(-, *, •, 숫자.)와 📌 같은 표시를 뺍니다. */
const LEADING_MARKER = /^(?:[-*•·]|\d+[.)])?\s*(?:📌\s*)?/u;

/**
 * 카카오톡 대화를 붙여 넣으면 줄 앞에 붙는 말한 사람·시각 머리.
 * 예: `[김교수] [오후 3:13] `, `[나] [3:13 PM] `, `[오후 3:13] `, `김교수 : `는 건드리지 않아요.
 * 카톡 시각에는 늘 오전·오후(AM·PM)가 붙으므로 그것이 있을 때만 머리로 봐요.
 * 사람이 쓴 `[14:00] 교수님 면담` 같은 제목은 그대로 둡니다.
 */
const CHAT_HEADER =
  /^(?:\[[^\[\]\n]{1,30}\]\s*)?\[(?:(?:오전|오후|午前|午後|AM|PM)\s*\d{1,2}:\d{2}|\d{1,2}:\d{2}\s*(?:AM|PM))\]\s*/iu;

/**
 * 제목에 쓸 한 줄에서 카톡 머리(말한 사람·시각)를 뺍니다. 내용(본문)은 그대로 두고
 * 제목만 정리해요 (QA-60). 머리만 있고 내용이 없으면 원래 줄을 그대로 둡니다.
 */
export function stripChatHeader(line: string): string {
  const stripped = line.replace(CHAT_HEADER, "").trim();
  return stripped || line.trim();
}

/** 붙여 넣은 글에서 제목 한 줄을 만듭니다: 첫 줄 · 카톡 머리 제거 · 최대 길이. */
export function titleFromText(text: string, max = 80): string {
  return stripChatHeader(text.trim().split(/\r?\n/)[0] ?? "").slice(0, max);
}

export interface EntryDraft {
  title: string;
  body: string;
}

/**
 * 미팅 메모에서 고른 문장으로 피드백·결정·질문의 초안을 만듭니다.
 * 내용은 고른 문장 그대로(앞뒤 공백만 정리), 제목은 첫 줄을 짧게 씁니다.
 * 고른 문장이 없으면 null을 돌려줘 빈 칸으로 엽니다.
 */
export function entryFromSelection(selected: string): EntryDraft | null {
  const body = selected.trim();
  if (!body) return null;
  const firstLine = stripChatHeader(
    body.split(/\r?\n/)[0].replace(LEADING_MARKER, "").trim(),
  );
  const title =
    firstLine.length > TITLE_FROM_MEMO_MAX
      ? `${firstLine.slice(0, TITLE_FROM_MEMO_MAX)}…`
      : firstLine;
  return { title, body };
}
