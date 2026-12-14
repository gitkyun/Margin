/** 미리 본 PDF 하나만 검토 대상으로 삼고, 열려 있던 글·페이지 위치는 보존합니다. */
export function manuscriptReviewParams(current: URLSearchParams, versionId: string) {
  const next = new URLSearchParams(current);
  next.delete("result");
  next.delete("continue");
  next.set("new", "review");
  next.set("manuscript", versionId);
  return next;
}
