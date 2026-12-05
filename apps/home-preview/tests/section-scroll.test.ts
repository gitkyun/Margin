// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { revealSection } from "../src/lib/section-scroll";

afterEach(() => {
  document.body.innerHTML = "";
});

function section(top: number) {
  const element = document.createElement("section");
  document.body.append(element);
  element.getBoundingClientRect = () =>
    ({
      top,
      bottom: top + 400,
      left: 0,
      right: 0,
      width: 0,
      height: 400,
    }) as DOMRect;
  element.scrollIntoView = vi.fn();
  return element;
}

describe("미팅 구획으로 갈 때 머리 유지(QA-61)", () => {
  it("구획 시작이 이미 화면 위쪽에 보이면 스크롤하지 않는다(제목·탭이 남음)", () => {
    Object.defineProperty(window, "innerHeight", {
      configurable: true,
      value: 900,
    });
    const prepare = section(260);
    expect(revealSection(prepare)).toBe(false);
    expect(prepare.scrollIntoView).not.toHaveBeenCalled();
  });

  it("구획이 화면 아래나 위로 벗어나 있으면 그 구획 시작으로 스크롤한다", () => {
    Object.defineProperty(window, "innerHeight", {
      configurable: true,
      value: 900,
    });
    const below = section(1300);
    expect(revealSection(below)).toBe(true);
    expect(below.scrollIntoView).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "start",
    });
    const above = section(-500);
    expect(revealSection(above, "auto")).toBe(true);
    expect(above.scrollIntoView).toHaveBeenCalledWith({
      behavior: "auto",
      block: "start",
    });
  });

  it("구획이 없으면 아무것도 하지 않는다", () => {
    expect(revealSection(null)).toBe(false);
  });
});
