/** 긴 목록은 50줄씩 그리고 끝에 [더 보기]를 둬요 (IA v2 09-states C19, QA-63). */
export const LIST_PAGE = 50;

/**
 * 묶음(그룹) 목록에서 앞에서부터 `limit`줄만 남겨요. 줄이 하나도 안 남는 묶음은 빼요.
 * 찾기·필터는 호출하는 쪽에서 전체에 먼저 적용해요.
 */
export function pageGroups<G, T>(
  groups: readonly G[],
  itemsOf: (group: G) => readonly T[],
  limit: number,
): { groups: { group: G; items: T[] }[]; total: number; hidden: number } {
  let left = limit;
  let total = 0;
  const shown: { group: G; items: T[] }[] = [];
  for (const group of groups) {
    const items = itemsOf(group);
    total += items.length;
    if (left <= 0) continue;
    const slice = items.slice(0, left);
    left -= slice.length;
    if (slice.length) shown.push({ group, items: slice });
  }
  return { groups: shown, total, hidden: Math.max(0, total - limit) };
}
