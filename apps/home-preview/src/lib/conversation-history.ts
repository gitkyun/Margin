import type { AIConversation } from "./domain";

/** 서버(ai-assist)가 한 질문에 함께 받는 지난 대화의 한도. 넘으면 질문 전체를 거절합니다. */
const MAX_MESSAGES = 9;
const MAX_MESSAGE = 10_000;
const MAX_TOTAL = 30_000;
/** 대화 하나에 담을 수 있는 말풍선 수(DB 검사). 질문과 답이 둘씩 늘어요. */
const MAX_STORED = 100;
const CUT = "\n…\n";

/** 긴 글은 앞과 뒤를 남기고 가운데를 줄입니다. 결론은 대개 끝에 있어 앞만 남기지 않아요. */
function shorten(text: string, max: number): string {
  if (text.length <= max) return text;
  const tail = Math.floor((max - CUT.length) * 0.3);
  return `${text.slice(0, max - CUT.length - tail)}${CUT}${text.slice(-tail)}`;
}

/**
 * 다음 질문과 함께 보낼 지난 대화. 마지막 메시지(방금 보낸 질문)는 빼고, 가까운 말부터 한도까지만 담습니다.
 * 긴 답이 한 번 나온 뒤에도 같은 대화에서 계속 물을 수 있어야 해요.
 */
export function conversationHistory(
  messages: AIConversation["messages"],
): { role: "user" | "assistant"; text: string }[] {
  const picked: { role: "user" | "assistant"; text: string }[] = [];
  let left = MAX_TOTAL;
  for (const { role, text } of messages.slice(0, -1).reverse()) {
    if (picked.length >= MAX_MESSAGES || left <= CUT.length) break;
    const kept = shorten(text, Math.min(MAX_MESSAGE, left));
    picked.unshift({ role, text: kept });
    left -= kept.length;
  }
  return picked;
}

/** 이 대화에 질문과 답을 하나씩 더 담을 자리가 없는지 */
export const conversationIsFull = (
  conversation: Pick<AIConversation, "messages"> | null | undefined,
) => (conversation?.messages.length ?? 0) > MAX_STORED - 2;
