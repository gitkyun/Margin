// @vitest-environment jsdom
import { ThemeProvider } from "@montage-ui/core";
import { render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Choice } from "@/components/experience";

const css = (path: string) => readFileSync(`src/${path}`, "utf8");

describe("시연 자료에서 드러난 화면 결함", () => {
  it("값이 빈 선택지를 고른 칸은 ‘선택’이 아니라 그 이름을 보여 준다", () => {
    render(
      <ThemeProvider>
        <Choice
          label="폴더"
          value=""
          onChange={() => {}}
          options={[
            { value: "", label: "모든 폴더" },
            { value: "a", label: "실험" },
          ]}
        />
      </ThemeProvider>,
    );
    expect(screen.getByText("모든 폴더")).toBeTruthy();
    expect(screen.queryByText("선택")).toBeNull();
  });

  it("앱 틀 없이 여는 일정 조율 화면에 여백과 폭이 있다", () => {
    const rule = css("pages/screens.css").match(/\.standalone-page \{[^}]*\}/)?.[0] ?? "";
    expect(rule).toMatch(/padding:/);
    expect(rule).toMatch(/max-width:/);
  });

  it("달력에서 끝낸 할 일은 빈 칸으로 두지 않는다", () => {
    expect(css("pages/PlanningPage.tsx")).toMatch(/extendedProps\.done \? " is-done"/);
    expect(css("parts/css/flow.css")).toMatch(/\.is-task\.is-done::before/);
  });

  it("참고문헌 줄의 긴 저자 이름이 칸을 넓히지 않는다", () => {
    const references = css("components/materials/references.css");
    expect(references).toMatch(/\.reference-work-copy \{[^}]*min-width: 0/);
    expect(references).toMatch(/\.reference-work-copy > :is\(p, h3\) \{\s*max-width: 100%/);
  });

  it("원고와 연구 질문의 번호 목록에 번호가 보인다", () => {
    expect(css("pages/writing.css")).toMatch(/\.rms-document-editor ol \{\s*list-style-type: decimal/);
    expect(css("components/materials/materials-panel.css")).toMatch(/\.doc-read ol \{\s*list-style-type: decimal/);
    expect(css("pages/reviews/reviews.css")).toMatch(/\.review-direction-block > ol \{[^}]*list-style: decimal/);
  });
});
