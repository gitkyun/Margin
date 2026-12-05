// @vitest-environment jsdom
import React, { useState } from "react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { toast } from "sonner";
import { DateField, TimeField } from "../src/components/ui/date-field";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../src/components/ui/dropdown-menu";
import { Choice } from "../src/components/experience";
import { MarginToaster } from "../src/components/ui/toaster";
import {
  koreanMontageLabel,
  localizeMontageLabels,
} from "../src/components/ui/montage-labels";
import { useFileDrop } from "../src/lib/use-file-drop";

beforeAll(() => {
  Element.prototype.scrollIntoView ??= () => {};
  Element.prototype.scrollTo ??= () => {};
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
});

afterEach(cleanup);

/** 영어 단어로만 된 접근성 이름(aria-label)을 모읍니다. */
function englishNames(root: ParentNode = document.body) {
  return [...root.querySelectorAll("[aria-label]")]
    .map((node) => node.getAttribute("aria-label") ?? "")
    .filter((label) => /[A-Za-z]{3,}/.test(label) && !/[가-힣]/.test(label));
}

describe("Montage 원본 영어 접근성 이름을 한국어로(QA-46)", () => {
  it("알려진 영어 이름을 용어표의 한국어로 바꾼다", () => {
    expect(koreanMontageLabel("Toggle date picker")).toBe("달력 열기");
    expect(koreanMontageLabel("Previous month")).toBe("이전 달");
    expect(koreanMontageLabel("Next month")).toBe("다음 달");
    expect(koreanMontageLabel("Select day")).toBe("날짜 고르기");
    expect(koreanMontageLabel("Notifications")).toBe("알림");
    expect(koreanMontageLabel("2026 Year")).toBe("2026년");
    expect(koreanMontageLabel("이미 한국어")).toBeUndefined();
    const box = document.createElement("div");
    box.innerHTML = '<button aria-label="Close toast"></button>';
    localizeMontageLabels(box);
    expect(box.querySelector("button")?.getAttribute("aria-label")).toBe(
      "알림 닫기",
    );
  });

  it("날짜 칸과 열린 달력에 영어 이름이 없다", async () => {
    function Host() {
      const [value, setValue] = useState("2026-12-05");
      return <DateField aria-label="기한" value={value} onChange={setValue} />;
    }
    render(<Host />);
    const toggle = await screen.findByRole("button", { name: "달력 열기" });
    expect(englishNames()).toEqual([]);
    fireEvent.click(toggle);
    await screen.findByRole("button", { name: "이전 달" });
    expect(screen.getByRole("button", { name: "다음 달" })).toBeTruthy();
    await waitFor(() => expect(englishNames()).toEqual([]));
    expect(screen.getByRole("dialog", { name: "날짜 고르기" })).toBeTruthy();
  });

  it("시각 칸에 영어 이름이 없다", async () => {
    render(<TimeField aria-label="시각" value="09:30" onChange={() => {}} />);
    const toggle = await screen.findByRole("button", {
      name: "시각 목록 열기",
    });
    fireEvent.click(toggle);
    await screen.findByRole("dialog", { name: "시각 고르기" });
    await waitFor(() => expect(englishNames()).toEqual([]));
  });

  it("선택 상자의 목록 팝업 이름은 칸 이름이다", async () => {
    render(
      <Choice
        label="상태"
        value="a"
        onChange={() => {}}
        options={[
          { value: "a", label: "시작 전" },
          { value: "b", label: "진행 중" },
        ]}
      />,
    );
    const trigger = screen.getByRole("combobox", { name: "상태, 시작 전" });
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    await screen.findByRole("listbox");
    await waitFor(() => expect(englishNames()).toEqual([]));
    expect(document.querySelector('[aria-label="상태"]')).toBeTruthy();
  });

  it("동작 메뉴 항목은 menuitem, 고르는 항목만 menuitemradio다", async () => {
    render(
      <DropdownMenu value="left" open onOpenChange={() => {}}>
        <DropdownMenuTrigger>
          <button type="button">기록 추가</button>
        </DropdownMenuTrigger>
        <DropdownMenuContent label="기록 추가">
          <DropdownMenuItem onSelect={() => {}}>녹음</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => {}}>서면 피드백</DropdownMenuItem>
          <DropdownMenuItem value="left">왼쪽</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    const action = await screen.findByRole("menuitem", { name: "녹음" });
    expect(action.hasAttribute("aria-checked")).toBe(false);
    expect(screen.getByRole("menuitem", { name: "서면 피드백" })).toBeTruthy();
    expect(screen.getByRole("menuitemradio", { name: "왼쪽" })).toBeTruthy();
    expect(screen.queryByRole("menuitemradio", { name: "녹음" })).toBeNull();
    expect(document.querySelector('[aria-label="기록 추가"]')).toBeTruthy();
    expect(englishNames()).toEqual([]);
  });

  it("메뉴 이름을 주지 않아도 영어 'Select menu'가 남지 않는다", async () => {
    render(
      <DropdownMenu open onOpenChange={() => {}}>
        <DropdownMenuTrigger>
          <button type="button">더 보기</button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onSelect={() => {}}>보관</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    await screen.findByRole("menuitem", { name: "보관" });
    expect(englishNames()).toEqual([]);
    expect(document.querySelector('[aria-label="메뉴"]')).toBeTruthy();
  });

  it("알림 닫기 단추와 알림 영역 이름이 한국어다", async () => {
    render(<MarginToaster />);
    act(() => {
      toast.error("저장하지 못했어요");
    });
    await screen.findByText("저장하지 못했어요");
    expect(screen.getByRole("button", { name: "알림 닫기" })).toBeTruthy();
    expect(englishNames()).toEqual([]);
    act(() => toast.dismiss());
  });

  it("파일 끌어 놓기 입력 칸 이름이 한국어다", () => {
    function Drop() {
      const drop = useFileDrop({ onSelect: () => {} });
      return <input {...drop.getInputProps()} />;
    }
    const { container } = render(<Drop />);
    expect(
      container.querySelector('input[type="file"]')?.getAttribute("aria-label"),
    ).toBe("파일 올리기");
  });
});
