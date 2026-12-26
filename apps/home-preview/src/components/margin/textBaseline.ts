/**
 * 편집 가능한 원고에는 측정용 문자를 끼우지 않습니다. 첫 글자를 그린
 * 글꼴로 문서 밖에서 위쪽 경계와 기준선 사이의 거리만 재어 더합니다.
 */
export function textBaseline(element: HTMLElement) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const index = node.textContent?.search(/\S/) ?? -1;
    if (index < 0 || !node.parentElement) continue;
    range.setStart(node, index);
    range.setEnd(node, index + 1);
    const first = range.getClientRects()[0];
    if (!first?.height) continue;

    const style = getComputedStyle(node.parentElement);
    const probe = document.createElement("span");
    probe.className = "paper-metric";
    probe.setAttribute("aria-hidden", "true");
    probe.style.fontFamily = style.fontFamily;
    probe.style.fontSize = style.fontSize;
    probe.style.fontWeight = style.fontWeight;
    probe.style.fontStyle = style.fontStyle;
    probe.style.lineHeight = style.lineHeight;
    const glyph = document.createTextNode(range.toString());
    const mark = document.createElement("span");
    mark.className = "paper-baseline";
    probe.append(glyph, mark);
    document.body.append(probe);
    range.selectNodeContents(glyph);
    const ascent = mark.getBoundingClientRect().top - range.getBoundingClientRect().top;
    probe.remove();
    return first.top + ascent;
  }
  return null;
}
