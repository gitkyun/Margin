// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ComposerAttachMenu } from "@/components/ai/ComposerAttachMenu";

afterEach(cleanup);

const open = async (props: Partial<Parameters<typeof ComposerAttachMenu>[0]> = {}) => {
  render(
    <ComposerAttachMenu
      onAttachFile={vi.fn()}
      onToggleVoice={vi.fn()}
      onPickSource={vi.fn()}
      {...props}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "첨부와 입력 도구 열기" }));
  return within(await screen.findByRole("menu"));
};

// QA-27: 서버가 이미지 첨부를 받지 않으므로 연구 도우미 + 메뉴에 '사진'을 두지 않는다.
it("붙일 수 있는 것을 이름이 있는 목록으로 보여 주고, 사진은 두지 않는다", async () => {
  const menu = await open();
  expect(menu.getAllByRole("menuitem").map((item) => item.textContent)).toEqual([
    "파일 첨부",
    "연구 자료 첨부",
    "음성으로 질문 입력",
  ]);
});

it("항목을 누르면 그 일을 하고, 듣는 중이면 음성 항목이 끄기로 바뀐다", async () => {
  const onPickSource = vi.fn();
  const onToggleVoice = vi.fn();
  const menu = await open({ onPickSource, onToggleVoice, voiceActive: true });
  expect(menu.queryByRole("menuitem", { name: "음성으로 질문 입력" })).toBeNull();
  expect(menu.getByRole("menuitem", { name: "음성 입력 끄기" })).toBeTruthy();
  fireEvent.click(menu.getByRole("menuitem", { name: "연구 자료 첨부" }));
  expect(onPickSource).toHaveBeenCalledTimes(1);
  expect(onToggleVoice).not.toHaveBeenCalled();
});
