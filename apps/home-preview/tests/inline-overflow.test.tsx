// @vitest-environment jsdom
import React, { useRef } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { revealInline, useInlineOverflow } from "../src/lib/inline-overflow";

afterEach(cleanup);

function rect(left: number, width: number) {
  return () =>
    ({
      left,
      right: left + width,
      top: 0,
      bottom: 30,
      width,
      height: 30,
    }) as DOMRect;
}

function box(scrollWidth: number, clientWidth: number, scrollLeft = 0) {
  const element = document.createElement("ol");
  Object.defineProperty(element, "scrollWidth", {
    configurable: true,
    value: scrollWidth,
  });
  Object.defineProperty(element, "clientWidth", {
    configurable: true,
    value: clientWidth,
  });
  element.scrollLeft = scrollLeft;
  return element;
}

describe("연구 흐름 카드의 지금 단계(QA-62)", () => {
  it("지금 단계가 줄 밖(오른쪽)이면 그 단계가 보이도록 줄만 가로로 옮긴다", () => {
    const track = box(900, 260);
    track.getBoundingClientRect = rect(100, 260);
    const step = document.createElement("li");
    // 05 집필: 줄 시작에서 620px 오른쪽
    step.getBoundingClientRect = rect(720, 120);
    revealInline(track, step);
    expect(track.scrollLeft).toBe(620 - 24);
  });

  it("이미 보이는 단계면 움직이지 않는다", () => {
    const track = box(900, 260, 40);
    track.getBoundingClientRect = rect(100, 260);
    const step = document.createElement("li");
    step.getBoundingClientRect = rect(150, 100);
    revealInline(track, step);
    expect(track.scrollLeft).toBe(40);
  });

  it("넘친 쪽을 data-overflow-start/end로 알린다", () => {
    function Track({ scrollLeft }: { scrollLeft: number }) {
      const ref = useRef<HTMLOListElement>(null);
      const callback = (node: HTMLOListElement | null) => {
        if (!node) return;
        Object.defineProperty(node, "scrollWidth", {
          configurable: true,
          value: 900,
        });
        Object.defineProperty(node, "clientWidth", {
          configurable: true,
          value: 260,
        });
        node.scrollLeft = scrollLeft;
        ref.current = node;
      };
      const overflow = useInlineOverflow(ref, scrollLeft);
      return (
        <ol
          ref={callback}
          data-testid="track"
          data-overflow-start={overflow.start || undefined}
          data-overflow-end={overflow.end || undefined}
        />
      );
    }
    const first = render(<Track scrollLeft={0} />);
    const track = first.getByTestId("track");
    expect(track.hasAttribute("data-overflow-end")).toBe(true);
    expect(track.hasAttribute("data-overflow-start")).toBe(false);
    first.rerender(<Track scrollLeft={300} />);
    expect(track.hasAttribute("data-overflow-start")).toBe(true);
    expect(track.hasAttribute("data-overflow-end")).toBe(true);
  });
});
