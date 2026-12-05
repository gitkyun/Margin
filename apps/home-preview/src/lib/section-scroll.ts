/** 구획 시작이 이 비율보다 위에 보이면 이미 보이는 것으로 봅니다. */
const VISIBLE_START_RATIO = 0.6;

/** 세로로 스크롤되는 가장 가까운 조상. 없으면 null(문서 전체가 스크롤). */
function scrollBox(element: HTMLElement): HTMLElement | null {
  for (let node = element.parentElement; node; node = node.parentElement) {
    if (node === document.body || node === document.documentElement) break;
    const { overflowY } = getComputedStyle(node);
    if (
      (overflowY === "auto" || overflowY === "scroll") &&
      node.scrollHeight > node.clientHeight
    )
      return node;
  }
  return null;
}

/**
 * 한 화면에 이어진 구획(미팅의 준비·기록·정한 것)으로 갈 때 씁니다(QA-61, DR-NAV-05).
 * 구획 시작이 이미 화면 위쪽에 보이면 움직이지 않아 화면 머리(제목·탭)가 그대로 보입니다.
 * 화면 밖(위나 아래)에 있을 때만 그 구획 시작으로 스크롤합니다. 스크롤했으면 true.
 */
export function revealSection(
  element: HTMLElement | null,
  behavior: ScrollBehavior = "smooth",
): boolean {
  if (!element) return false;
  const box = scrollBox(element);
  const frame = box?.getBoundingClientRect() ?? {
    top: 0,
    bottom: window.innerHeight,
  };
  const top = element.getBoundingClientRect().top;
  const limit = frame.top + (frame.bottom - frame.top) * VISIBLE_START_RATIO;
  if (top >= frame.top && top <= limit) return false;
  element.scrollIntoView({ behavior, block: "start" });
  return true;
}
