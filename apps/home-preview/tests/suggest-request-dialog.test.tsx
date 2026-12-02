// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SuggestRequestDialog } from "@/pages/docs/SuggestRequestDialog";

describe("SuggestRequestDialog (WRT-06)", () => {
  afterEach(() => cleanup());

  it("선택 영역이 있으면 요청 전 선택 범위 미리보기를 보여 주고 취소 시 제출하지 않는다", () => {
    const onSubmit = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <SuggestRequestDialog
        open
        onOpenChange={onOpenChange}
        hasSelection
        selectedText="이 문장은 실험 설계의 핵심 가정을 요약한다."
        feedback={[]}
        busy={false}
        onSubmit={onSubmit}
      />,
    );

    const preview = screen.getByLabelText("선택한 범위");
    expect(preview.textContent).toContain("이 문장은 실험 설계의 핵심 가정을 요약한다.");

    fireEvent.click(screen.getByRole("button", { name: "취소" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("글 전체로 전환하면 선택 범위 미리보기를 숨긴다", () => {
    render(
      <SuggestRequestDialog
        open
        onOpenChange={vi.fn()}
        hasSelection
        selectedText="선택된 본문 조각"
        feedback={[]}
        busy={false}
        onSubmit={vi.fn()}
      />,
    );

    expect(screen.queryByLabelText("선택한 범위")).not.toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: "글 전체" }));
    expect(screen.queryByLabelText("선택한 범위")).toBeNull();
  });
});
