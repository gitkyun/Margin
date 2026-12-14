import type { SavedAICandidate } from "./domain";

/** 화면에 한 줄로 보이는 AI 제안 묶음 */
export interface SuggestionGroup {
  /** 보여 주는 제안(가장 먼저 나온 것) */
  lead: SavedAICandidate;
  /** 같은 출처에서 나온 같은 제안. 고르거나 닫으면 함께 닫습니다. */
  duplicates: SavedAICandidate[];
}

const plain = (value?: string) =>
  (value ?? "").normalize("NFKC").replace(/\s+/g, " ").trim().toLowerCase();

/**
 * D14: 정리를 다시 돌려 쌓인 제안 가운데 같은 출처(원문 종류와 인용)에서 나온 같은 종류·같은
 * 제목만 하나로 합칩니다. 인용이 없거나 제목이 다르면 합치지 않아요. 순서는 처음 나온 순서예요.
 */
export function mergeSuggestions(
  items: readonly SavedAICandidate[],
): SuggestionGroup[] {
  const byKey = new Map<string, SuggestionGroup>();
  const groups: SuggestionGroup[] = [];
  for (const item of items) {
    const { candidate } = item;
    const quote = plain(candidate.sourceQuote);
    const key = quote
      ? [
          candidate.sourceKind ?? "memo",
          quote,
          candidate.category ?? "feedback",
          plain(candidate.title),
        ].join("\u0000")
      : null;
    const same = key ? byKey.get(key) : undefined;
    if (same) {
      same.duplicates.push(item);
      continue;
    }
    const group: SuggestionGroup = { lead: item, duplicates: [] };
    if (key) byKey.set(key, group);
    groups.push(group);
  }
  return groups;
}
