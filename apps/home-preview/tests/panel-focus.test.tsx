// @vitest-environment jsdom
import React, { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { usePanelFocus } from "../src/lib/panel-focus";
import { railTabPress } from "../src/lib/side-panel";

afterEach(cleanup);

function Shell() {
  const [tab, setTab] = useState<string | null>(null);
  usePanelFocus(tab, () => document.getElementById("panel"));
  return (
    <div>
      <button type="button" onClick={() => setTab(tab ? null : "tasks")}>
        할 일
      </button>
      <div inert={!tab ? true : undefined}>
        <aside id="panel" tabIndex={-1}>
          <div hidden={tab !== "tasks"}>
            <h2>할 일</h2>
            <button type="button" onClick={() => setTab(null)}>
              닫기
            </button>
            <button type="button">할 일 추가</button>
          </div>
        </aside>
      </div>
    </div>
  );
}

/** 키보드로 누른 것처럼: keydown 뒤 click(Enter가 버튼 click을 냄) */
function pressWithKeyboard(element: HTMLElement) {
  element.focus();
  fireEvent.keyDown(element, { key: "Enter" });
  fireEvent.click(element);
}

describe("사이드 창 초점(QA-24, 02-shell §9)", () => {
  it("키보드로 열면 창의 첫 조작 요소로, 닫으면 연 단추로 초점이 돌아온다", () => {
    render(<Shell />);
    const trigger = screen.getByRole("button", { name: "할 일" });
    pressWithKeyboard(trigger);
    const close = screen.getByRole("button", { name: "닫기" });
    expect(document.activeElement).toBe(close);
    pressWithKeyboard(close);
    expect(document.activeElement).toBe(trigger);
  });

  it("마우스로 열면 초점을 옮기지 않는다", () => {
    render(<Shell />);
    const trigger = screen.getByRole("button", { name: "할 일" });
    trigger.focus();
    fireEvent.pointerDown(trigger);
    fireEvent.click(trigger);
    expect(document.activeElement).toBe(trigger);
  });

  it("`]` 키처럼 창 밖에서 단축키로 열어도 첫 조작 요소로 간다", () => {
    function KeyShell() {
      const [tab, setTab] = useState<string | null>(null);
      usePanelFocus(tab, () => document.getElementById("panel"));
      React.useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
          if (event.key === "]") setTab((t) => (t ? null : "log"));
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
      }, []);
      return (
        <>
          <button type="button">본문 단추</button>
          <aside id="panel">
            {tab && <button type="button">결정 추가</button>}
          </aside>
        </>
      );
    }
    render(<KeyShell />);
    const body = screen.getByRole("button", { name: "본문 단추" });
    body.focus();
    act(() => {
      fireEvent.keyDown(body, { key: "]" });
    });
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "결정 추가" }),
    );
    act(() => {
      fireEvent.keyDown(document.activeElement!, { key: "]" });
    });
    expect(document.activeElement).toBe(body);
  });
});

describe("아이콘 줄 탭과 항목 상세(QA-61)", () => {
  it("상세가 덮고 있으면 상세를 닫고 누른 탭을 보여 준다(열린 탭이어도 닫지 않음)", () => {
    expect(railTabPress("tasks", "tasks", true)).toEqual({
      closeDetail: true,
      next: "tasks",
    });
    expect(railTabPress(null, "tasks", true)).toEqual({
      closeDetail: true,
      next: "tasks",
    });
  });

  it("상세가 없으면 열린 탭은 닫고 다른 탭은 연다", () => {
    expect(railTabPress("tasks", "tasks", false)).toEqual({
      closeDetail: false,
      next: null,
    });
    expect(railTabPress("tasks", "log", false)).toEqual({
      closeDetail: false,
      next: "log",
    });
  });
});
