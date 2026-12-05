// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { contextualRailItems } from "../src/lib/side-panel";
import { SideRail } from "../src/components/shell/SideRail";

// 화면 배치 메뉴가 사이드 창 위치(계정 설정)를 읽으므로 미리보기 사용자로 둡니다.
vi.mock("@/lib/workspace", () => ({
  useWorkspace: () => ({ mode: "preview", user: { preferences: {} } }),
}));

afterEach(cleanup);

function items() {
  return Array.from(
    screen
      .getByRole("toolbar", { name: "옆 창 열기" })
      .querySelectorAll<HTMLElement>(".ia-rail-item"),
  );
}

describe("아이콘 줄 키보드(02 §4.1)", () => {
  it("버튼 하나만 Tab 순서에 들어가고 화살표로 옮긴 버튼이 그 자리를 받는다", () => {
    render(
      <MemoryRouter initialEntries={["/r/a"]}>
        <SideRail researchId="a" onTab={() => {}} />
      </MemoryRouter>,
    );
    const list = items();
    // 피그마 프레임 993:726: 도우미 · 고칠 것 · 자료 · 의견 보내기 · 설정
    expect(list).toHaveLength(5);
    expect(list.map((item) => item.tabIndex)).toEqual([0, -1, -1, -1, -1]);

    list[0]!.focus();
    fireEvent.keyDown(list[0]!, { key: "ArrowDown" });
    expect(document.activeElement).toBe(list[1]);
    expect(list.map((item) => item.tabIndex)).toEqual([-1, 0, -1, -1, -1]);

    fireEvent.keyDown(list[1]!, { key: "ArrowUp" });
    fireEvent.keyDown(list[0]!, { key: "ArrowUp" });
    expect(document.activeElement).toBe(list[4]);
    expect(list.map((item) => item.tabIndex)).toEqual([-1, -1, -1, -1, 0]);
  });

  it("실제 탭(고칠 것·자료)은 눌린 상태를 알리고 같은 탭을 다시 누르면 닫는다", () => {
    const opened: string[] = [];
    render(
      <MemoryRouter initialEntries={["/r/a"]}>
        <SideRail
          researchId="a"
          openTab="materials"
          onTab={(tab) => opened.push(tab)}
        />
      </MemoryRouter>,
    );
    const tasks = screen.getByRole("button", { name: "할 일" });
    const materials = screen.getByRole("button", { name: "원고" });
    expect(tasks.textContent).toContain("고칠 것");
    expect(tasks.getAttribute("aria-pressed")).toBe("false");
    expect(materials.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(tasks);
    fireEvent.click(materials);
    expect(opened).toEqual(["tasks", "materials"]);
    // 결정·질문 창은 아이콘 줄에서 빼고 주소(?panel=log)·미팅 기록에서 엽니다.
    expect(screen.queryByRole("button", { name: "결정·질문" })).toBeNull();
  });

  it("연구 도우미는 화면으로 가는 링크가 아니라 사이드 창 탭이다", () => {
    const opened: string[] = [];
    render(
      <MemoryRouter initialEntries={["/r/a"]}>
        <SideRail
          researchId="a"
          openTab="assistant"
          onTab={(tab) => opened.push(tab)}
        />
      </MemoryRouter>,
    );
    const assistant = screen.getByRole("button", { name: "연구 도우미" });
    expect(assistant.getAttribute("aria-pressed")).toBe("true");
    expect(assistant.getAttribute("aria-controls")).toBe("margin-panel");
    expect(screen.queryByRole("link", { name: "연구 도우미" })).toBeNull();
    fireEvent.click(assistant);
    expect(opened).toEqual(["assistant"]);
  });

  it("프레임처럼 맨 위 밀기·화면 배치 버튼이 없다(창은 창 머리의 닫기로 닫는다)", () => {
    render(
      <MemoryRouter initialEntries={["/r/a"]}>
        <SideRail
          researchId="a"
          onTab={() => {}}
          panelOpen
          onTogglePanel={() => {}}
        />
      </MemoryRouter>,
    );
    expect(screen.queryByRole("button", { name: "사이드 창 접기" })).toBeNull();
    expect(screen.queryByRole("button", { name: "화면 배치" })).toBeNull();
  });

  it("PDF가 열렸을 때만 문맥형 논문 번역·요약 탭을 나타낸다", () => {
    const opened: string[] = [];
    const { rerender } = render(
      <MemoryRouter initialEntries={["/r/a/docs/m/m1"]}>
        <SideRail
          researchId="a"
          contextualItems={contextualRailItems({
            pathname: "/r/a/docs/m/m1",
            pdf: true,
          })}
          openTab="translate"
          onTab={(tab) => opened.push(tab)}
        />
      </MemoryRouter>,
    );
    const translateBtn = screen.getByRole("button", { name: "논문 번역·요약" });
    expect(translateBtn.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(translateBtn);
    expect(opened).toEqual(["translate"]);

    rerender(
      <MemoryRouter initialEntries={["/r/a"]}>
        <SideRail researchId="a" onTab={(tab) => opened.push(tab)} />
      </MemoryRouter>,
    );
    expect(screen.queryByRole("button", { name: "논문 번역·요약" })).toBeNull();
  });
});
