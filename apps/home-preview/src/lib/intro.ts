/** 처음 온 사람에게 한 번 보여 주는 서비스 소개. 봤다는 기록은 이 브라우저에만 둡니다(서버에 저장하지 않음). */
const SEEN_KEY = "margin-intro-seen";

export function isIntroSeen(): boolean {
  try {
    return localStorage.getItem(SEEN_KEY) === "true";
  } catch {
    return false;
  }
}

export function markIntroSeen(): void {
  try {
    localStorage.setItem(SEEN_KEY, "true");
  } catch {
    // 저장소를 쓸 수 없으면 이번 화면에서만 넘어갑니다.
  }
}

/**
 * 주요 기능 둘러보기(FeatureTour)를 보여 줄지 정합니다. 연구가 하나도 없고 이 브라우저에서 아직 보지 않았으면
 * 연구 만들기 앞에 한 번 저절로 보여 줘요(D-PRD-28, 2026-12-20 사용자 결정 — 감사 F3의 '저절로 뜨지 않음'을 바꿈).
 * 사용 안내의 '서비스 소개 다시 보기'(`/r/new?intro=1`)로 들어오면 이미 봤어도 다시 보여 줘요.
 * 연구 목록을 불러오지 못했으면 연구가 있는지 모르므로 저절로 보여 주지 않아요(빈 목록을 '연구 없음'으로 보지 않음).
 */
export function shouldShowIntro(input: {
  hasResearches: boolean;
  seen: boolean;
  forced: boolean;
  loadFailed?: boolean;
}): boolean {
  if (input.forced) return true;
  if (input.loadFailed) return false;
  return !input.hasResearches && !input.seen;
}
