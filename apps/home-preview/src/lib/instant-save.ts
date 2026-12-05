/**
 * 누르는 즉시 저장하는 칸(항목 상세의 제목·기한·우선순위 등)을 위한 저장 줄.
 *
 * 같은 기록을 빠르게 여러 번 바꾸면(예: 날짜 칸을 타이핑) 앞 저장이 끝나기 전에 다음 저장이
 * 화면이 들고 있던 옛 사본(같은 updatedAt)으로 나가, 서버·미리보기가 "다른 창에서 바뀌었어요"로
 * 거부합니다(2026-12-05 통합 검수 QA-01). 그래서 기록마다 저장을 차례로 잇고, 이 화면이 마지막으로
 * 저장한 기록과 화면이 넘긴 기록 중 더 새것 위에 이번에 바꾼 칸만 얹어 보냅니다.
 * 다른 창이 실제로 바꾼 경우의 충돌은 그대로 남습니다(화면이 그 변경을 받기 전이면 거부됨).
 */
export interface SavedRecord {
  id: string;
  updatedAt: string;
}

export type Patch<T> = Partial<T> | ((latest: T) => Partial<T>);

export function createInstantSaver<T extends SavedRecord>(
  save: (value: T) => Promise<T>,
  onError: (error: unknown) => void,
) {
  const chains = new Map<string, Promise<unknown>>();
  const latest = new Map<string, T>();
  return function saveInstant(record: T, patch: Patch<T>): Promise<T | null> {
    const previous = chains.get(record.id) ?? Promise.resolve();
    const next = previous.then(async () => {
      const known = latest.get(record.id);
      const base = known && known.updatedAt > record.updatedAt ? known : record;
      const changes = typeof patch === "function" ? patch(base) : patch;
      try {
        const saved = await save({ ...base, ...changes });
        latest.set(record.id, saved);
        return saved;
      } catch (error) {
        onError(error);
        return null;
      }
    });
    chains.set(record.id, next);
    return next;
  };
}
