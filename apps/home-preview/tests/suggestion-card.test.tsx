// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render as rtlRender, screen } from "@testing-library/react";
import { ThemeProvider } from "@montage-ui/core";
import { SuggestionCard, SuggestionComposer } from "../src/pages/reviews/SuggestionCard";

afterEach(cleanup);
const wrap = (ui: React.ReactElement) => <ThemeProvider>{ui}</ThemeProvider>;
const render = (ui: React.ReactElement) => {
  const result = rtlRender(wrap(ui));
  return { ...result, rerender: (next: React.ReactElement) => result.rerender(wrap(next)) };
};
const suggestion = { quote: "참여자들은", replacement: "연구 참여자는", reason: "용어 통일" };
const base = {
  suggestion,
  page: 3,
  studentName: "김학생",
  busy: false,
  onCopy: vi.fn(),
  onApply: vi.fn(),
  onDecline: vi.fn(),
  onReplace: vi.fn(),
};

describe("교수 수정 제안 카드", () => {
  it("학생은 복사·반영·반영하지 않기를 고르고, 원고 일치가 하나일 때만 바꾸기가 보여요", () => {
    const onApply = vi.fn();
    const { rerender } = render(
      <SuggestionCard {...base} onApply={onApply} status="open" viewer="student" canReplace={false} />,
    );
    expect(screen.getByText("p.3")).toBeTruthy();
    expect(screen.getByText("용어 통일")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "원고에서 바꾸기" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "반영했어요" }));
    expect(onApply).toHaveBeenCalled();
    rerender(<SuggestionCard {...base} status="open" viewer="student" canReplace />);
    expect(screen.getByRole("button", { name: "원고에서 바꾸기" })).toBeTruthy();
  });

  it("반영하지 않기는 이유를 받아 넘겨요", () => {
    const onDecline = vi.fn();
    render(<SuggestionCard {...base} onDecline={onDecline} status="open" viewer="student" canReplace={false} />);
    fireEvent.click(screen.getByRole("button", { name: "반영하지 않기" }));
    fireEvent.change(screen.getByLabelText("반영하지 않는 이유 (선택)"), {
      target: { value: "앞 장과 겹쳐요" },
    });
    fireEvent.click(screen.getAllByRole("button", { name: "반영하지 않기" }).at(-1)!);
    expect(onDecline).toHaveBeenCalledWith("앞 장과 겹쳐요");
  });

  it("교수 화면은 학생 처리 결과를 상태 문장으로 보고 버튼이 없어요", () => {
    render(
      <SuggestionCard {...base} status="declined" statusReason="앞 장과 겹쳐요" viewer="professor" canReplace={false} />,
    );
    expect(screen.getByText("김학생님이 반영하지 않았어요: 앞 장과 겹쳐요")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "반영했어요" })).toBeNull();
  });

  it("작성 카드는 원문과 같은 제안을 막아요", () => {
    const onSubmit = vi.fn();
    render(<SuggestionComposer quote="참여자들은" page={2} busy={false} onCancel={vi.fn()} onSubmit={onSubmit} />);
    fireEvent.click(screen.getByRole("button", { name: "제안 남기기" }));
    expect(screen.getByRole("alert").textContent).toContain("원문과 같아요");
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("고친 문장"), { target: { value: "연구 참여자는" } });
    fireEvent.click(screen.getByRole("button", { name: "제안 남기기" }));
    expect(onSubmit).toHaveBeenCalledWith({ replacement: "연구 참여자는", reason: "" });
  });

  it("이미 남긴 제안을 고칠 때는 적어 둔 내용에서 시작하고 [저장]으로 남겨요", () => {
    const onSubmit = vi.fn();
    render(
      <SuggestionComposer
        quote="참여자들은"
        initial={{ replacement: "연구 참여자는", reason: "용어 통일" }}
        busy={false}
        onCancel={vi.fn()}
        onSubmit={onSubmit}
      />,
    );
    expect((screen.getByLabelText("고친 문장") as HTMLTextAreaElement).value).toBe("연구 참여자는");
    expect(screen.queryByRole("button", { name: "제안 남기기" })).toBeNull();
    fireEvent.change(screen.getByLabelText("고친 문장"), { target: { value: "연구 참여자들은" } });
    fireEvent.click(screen.getByRole("button", { name: "저장" }));
    expect(onSubmit).toHaveBeenCalledWith({ replacement: "연구 참여자들은", reason: "용어 통일" });
  });
});
