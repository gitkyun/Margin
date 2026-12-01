// @vitest-environment jsdom
import React, { useState } from "react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { Choice, Segments } from "../src/components/experience";
import {
  CompactCombobox,
  CompactSelect,
} from "../src/components/ui/compact-select";

beforeAll(() => {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: () => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
    }),
  });
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView = () => {};
});
afterEach(cleanup);

function Choose({ long = false }: { long?: boolean }) {
  const [value, setValue] = useState("3");
  return (
    <Choice
      label="미팅"
      value={value}
      onChange={setValue}
      options={Array.from({ length: long ? 9 : 5 }, (_, i) => ({
        value: String(i),
        label: `미팅 ${i}`,
      }))}
    />
  );
}
describe("search and selection controls", () => {
  it("names the select with its current value and commits a selection", async () => {
    render(<Choose />);
    const select = screen.getByRole("combobox", { name: "미팅, 미팅 3" });
    expect(select.textContent).toContain("미팅 3");
    fireEvent.click(select);
    fireEvent.click(await screen.findByRole("option", { name: "미팅 4" }));
    await waitFor(() =>
      expect(
        screen.getByRole("combobox", { name: "미팅, 미팅 4" }).textContent,
      ).toContain("미팅 4"),
    );
  });
  it("lists every option of a long choice", async () => {
    render(<Choose long />);
    fireEvent.click(screen.getByRole("combobox", { name: /^미팅, / }));
    expect(await screen.findAllByRole("option")).toHaveLength(9);
  });
  it("moves the selected filter and keyboard focus together", async () => {
    function Filters() {
      const [value, setValue] = useState("all");
      return (
        <Segments
          label="미팅 상태"
          value={value}
          onChange={setValue}
          options={[
            { value: "all", label: "전체" },
            { value: "done", label: "완료", count: 2 },
          ]}
        />
      );
    }
    render(<Filters />);
    // Montage SegmentedControl: radiogroup, 좌우 화살표로 이동하면 바로 선택됩니다.
    const first = screen.getByRole("radio", { name: "전체" });
    first.focus();
    fireEvent.keyDown(first, { key: "ArrowRight" });
    const selected = screen.getByRole("radio", { name: /완료/ });
    // Radix 포커스 이동은 다음 틱에 일어납니다.
    await waitFor(() =>
      expect(selected.getAttribute("aria-checked")).toBe("true"),
    );
    expect(document.activeElement).toBe(selected);
    fireEvent.keyUp(selected, { key: "ArrowRight" });
  });
  it("handles empty string values in CompactSelect and commits selections", async () => {
    function CompactExample() {
      const [value, setValue] = useState("");
      return (
        <CompactSelect
          label="위치"
          value={value}
          onChange={setValue}
          options={[
            { value: "", label: "글 맨 위" },
            { value: "intro", label: "서론" },
          ]}
        />
      );
    }
    render(<CompactExample />);
    const trigger = screen.getByRole("combobox", { name: "위치, 글 맨 위" });
    expect(trigger.textContent).toContain("글 맨 위");
    fireEvent.click(trigger);
    fireEvent.click(await screen.findByRole("option", { name: "서론" }));
    await waitFor(() =>
      expect(
        screen.getByRole("combobox", { name: "위치, 서론" }).textContent,
      ).toContain("서론"),
    );
  });
  it("filters CompactCombobox options by Korean choseong and selects an item", async () => {
    function ComboboxExample() {
      const [value, setValue] = useState("");
      return (
        <CompactCombobox
          label="글"
          value={value}
          onChange={setValue}
          searchable
          options={[
            { value: "", label: "고르지 않음" },
            { value: "d1", label: "선행 연구 정리" },
            { value: "d2", label: "실험 방법 초안" },
          ]}
        />
      );
    }
    render(<ComboboxExample />);
    fireEvent.click(screen.getByRole("combobox", { name: "글, 고르지 않음" }));
    const search = await screen.findByRole("combobox", { name: "찾기" });
    fireEvent.change(search, { target: { value: "ㅅㅎ" } });
    fireEvent.click(await screen.findByText("선행 연구 정리"));
    await waitFor(() =>
      expect(
        screen.getByRole("combobox", { name: "글, 선행 연구 정리" })
          .textContent,
      ).toContain("선행 연구 정리"),
    );
  });
});
