// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ComposerGooMenu } from "@/components/ai/ComposerGooMenu";

afterEach(cleanup);

// QA-27: 서버가 이미지 첨부를 받지 않으므로 연구 도우미 + 메뉴에 '사진'을 두지 않는다.
it("onAttachPhoto가 없으면 사진 첨부 버블이 없다", () => {
  render(
    <ComposerGooMenu
      onAttachFile={vi.fn()}
      onToggleVoice={vi.fn()}
      onPickSource={vi.fn()}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "첨부 및 입력 도구 열기" }));
  expect(screen.queryByRole("button", { name: "사진 첨부" })).toBeNull();
  expect(screen.getByRole("button", { name: "파일 첨부" })).toBeTruthy();
  expect(
    screen.getByRole("button", { name: "이 연구의 기록·자료 붙이기" }),
  ).toBeTruthy();
});
