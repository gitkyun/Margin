// @vitest-environment jsdom
import React, { type ReactElement } from "react";
import { cleanup, render } from "@testing-library/react";
import {
  IconArrowRightThick,
  IconCircle,
  IconCircleCheckFill,
  IconHome,
  IconHomeFill,
  IconMicrophoneSlash,
  IconSearch,
  IconSquareCheck,
} from "@montage-ui/icon";
import { afterEach, describe, expect, it } from "vitest";
import { Icon, iconNames } from "../src/components/icons";

afterEach(cleanup);

function drawing(element: ReactElement) {
  return render(element).container.querySelector("svg")?.innerHTML;
}

describe("공통 아이콘", () => {
  it("선형을 기본으로 쓰고 선택 상태에는 채움형을 쓴다", () => {
    expect(drawing(<Icon name="home" />)).toBe(drawing(<IconHome />));
    expect(drawing(<Icon name="home" variant="fill" />)).toBe(
      drawing(<IconHomeFill />),
    );
    expect(drawing(<Icon name="home" active variant="line" />)).toBe(
      drawing(<IconHomeFill />),
    );
  });

  it("공식 굵은형과 사선형을 사용하고, 채움형이 없으면 선형을 쓴다", () => {
    expect(drawing(<Icon name="arrow-right" variant="thick" />)).toBe(
      drawing(<IconArrowRightThick />),
    );
    expect(drawing(<Icon name="mic-off" />)).toBe(
      drawing(<IconMicrophoneSlash />),
    );
    expect(drawing(<Icon name="search" active />)).toBe(
      drawing(<IconSearch />),
    );
    // 12-03: 레일의 채움형을 위해 할 일에 채움 짝을 넣었습니다.
    expect(drawing(<Icon name="tasks" />)).toBe(drawing(<IconSquareCheck />));
    expect(drawing(<Icon name="tasks" active />)).toBe(
      drawing(<IconCircleCheckFill />),
    );
  });

  it("알 수 없는 이름은 원형을 표시하고 기존 SVG 속성을 전달한다", () => {
    const svg = render(
      <Icon name="constructor" size={16} className="icon-test" />,
    ).container.querySelector("svg");
    expect(svg?.innerHTML).toBe(drawing(<IconCircle />));
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    expect(svg?.getAttribute("width")).toBe("16");
    expect(svg?.getAttribute("height")).toBe("16");
    expect(svg?.classList.contains("icon-test")).toBe(true);
  });

  it("등록된 모든 이름이 도형을 표시한다", () => {
    const { container } = render(
      <>
        {iconNames.map((name) => <Icon key={name} name={name} />)}
      </>,
    );
    const icons = [...container.querySelectorAll("svg")];
    expect(icons).toHaveLength(iconNames.length);
    for (const icon of icons) {
      expect(icon.querySelector("path, circle, rect, line, polygon, polyline, ellipse")).not.toBeNull();
    }
  });
});
