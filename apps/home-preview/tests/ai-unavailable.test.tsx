// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  AI_OFF_REASON,
  AI_PREVIEW_REASON,
  aiUnavailableReason,
} from "@/lib/ai-unavailable";
import { AIUnavailableNote } from "@/components/ai/AIUnavailableNote";
import { SuggestRequestDialog } from "@/pages/docs/SuggestRequestDialog";

afterEach(cleanup);

// QA-44: AI를 쓸 수 없을 때 [문장 점검]·[연구 도우미에게 제안받기]·[정리하기]… 자리마다 처리와 문구가 달랐다.
// 모든 자리가 같은 판단(aiUnavailableReason)과 같은 문구(09 A1·A2)를 쓰고, 실행 버튼을 처음부터 끈다.

describe("'AI 사용 불가' 공용 상태", () => {
  it("미리보기는 A1, 서버 연결 안 됨은 A2, 쓸 수 있으면 없음", () => {
    expect(aiUnavailableReason("preview", false)).toBe(
      "미리보기에서는 연구 도우미를 실행할 수 없어요.",
    );
    expect(aiUnavailableReason("preview", true)).toBe(AI_PREVIEW_REASON);
    expect(aiUnavailableReason("connected", true)).toBe(
      "지금은 연구 도우미를 쓸 수 없어요. 직접 정리하고 저장할 수 있어요.",
    );
    expect(aiUnavailableReason("connected", false)).toBeNull();
  });

  it("안내 줄은 이유가 있을 때만 상태로 읽힌다", () => {
    const { container, rerender } = render(
      <AIUnavailableNote id="n" reason={AI_PREVIEW_REASON} />,
    );
    expect(screen.getByRole("status").textContent).toBe(AI_PREVIEW_REASON);
    rerender(<AIUnavailableNote id="n" reason={null} />);
    expect(container.textContent).toBe("");
  });

  it("[문장 점검] 창은 버튼과 같은 제목이고, AI를 쓸 수 없으면 보내기를 끄고 같은 문구를 보여 준다", () => {
    render(
      <SuggestRequestDialog
        open
        onOpenChange={() => {}}
        hasSelection={false}
        feedback={[]}
        busy={false}
        unavailable={AI_PREVIEW_REASON}
        onSubmit={() => {}}
      />,
    );
    expect(screen.getByRole("dialog", { name: "문장 점검" })).toBeTruthy();
    const submit = screen.getByRole("button", { name: "제안받기" });
    expect((submit as HTMLButtonElement).disabled).toBe(true);
    const describedBy = submit.getAttribute("aria-describedby")!;
    expect(document.getElementById(describedBy)?.textContent).toBe(
      AI_PREVIEW_REASON,
    );
  });

  it("고른 부분이 있으면 창 제목도 [선택 문장 점검]이다", () => {
    render(
      <SuggestRequestDialog
        open
        onOpenChange={() => {}}
        hasSelection
        selectedText="문장"
        feedback={[]}
        busy={false}
        onSubmit={() => {}}
      />,
    );
    expect(screen.getByRole("dialog", { name: "선택 문장 점검" })).toBeTruthy();
    expect(
      (screen.getByRole("button", { name: "제안받기" }) as HTMLButtonElement)
        .disabled,
    ).toBe(false);
  });

  // 연구 도우미를 부르는 자리마다 공용 상태를 쓰고, 예전의 서로 다른 문구가 남지 않았는지 봅니다.
  const ENTRY_POINTS = [
    "src/pages/ResearchAssistant.tsx", // 연구 도우미 창
    "src/components/meetings/OrganizeParts.tsx", // [정리하기]
    "src/components/item-detail/FeedbackPlans.tsx", // [연구 도우미에게 제안받기]
    "src/pages/student/RevisionSuggestions.tsx", // 수정 방법 제안 패널
    "src/pages/student/AIWorkbench.tsx", // AI 문장 점검 패널
    "src/pages/WritingPage.tsx", // [문장 점검]
    "src/pages/PlanningPage.tsx", // [투고일로 계획 제안받기]
    "src/components/translate/PaperTranslateSidePanel.tsx", // 논문 번역·요약
  ];
  const OLD_COPY = [
    "이 미리보기에서는 AI를 실행할 수 없어요.",
    "지금은 연구 도우미를 쓸 수 없어요. 직접 작성은 그대로 할 수 있어요.",
    "연구 도우미가 아직 연결되지 않아 계획을 제안받을 수 없어요.",
    "연결 모드에서 논문 번역·요약을 실행할 수 있어요.",
    "미리보기에서는 연구 도우미를 실행할 수 없어요.",
  ];

  it.each(ENTRY_POINTS)("%s는 공용 상태와 문구를 쓴다", (file) => {
    const source = readFileSync(resolve(__dirname, "..", file), "utf8");
    expect(source).toMatch(/aiUnavailableReason|useAIUnavailable/);
    for (const copy of OLD_COPY) expect(source).not.toContain(copy);
  });
});
