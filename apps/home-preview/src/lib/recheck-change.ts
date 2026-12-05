import type { ReviewRound, RevisionResult } from "./domain";

const normalize = (text: string | undefined) =>
  (text ?? "").replace(/\s+/g, " ").trim();

/**
 * 다시 확인 요청에 담길 수정 결과가 지난 차수와 같은 버전·같은 설명인지(QA-41).
 * 같으면 경고만 하고 보내기는 막지 않아요(2026-12-05 사용자 결정).
 */
export function unchangedSinceRound(
  round: Pick<ReviewRound, "versionId" | "description"> | undefined,
  result: Pick<RevisionResult, "versionId" | "description"> | undefined,
): boolean {
  if (!round || !result) return false;
  return (
    (round.versionId ?? "") === (result.versionId ?? "") &&
    normalize(round.description) === normalize(result.description)
  );
}
