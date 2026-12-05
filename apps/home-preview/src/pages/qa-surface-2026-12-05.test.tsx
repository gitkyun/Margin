// @vitest-environment jsdom
// 2026-12-05 통합 검수 '화면 표면' 묶음(QA-10~17, C5, QA-50·51·52·56)의 회귀 시험입니다.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { SHELL_MENUS } from "@/components/shell/shell-menus";
import { PageHeader } from "@/components/common";
import { MaterialHeader } from "@/pages/docs/MaterialView";
import {
  READING_MIN_WIDTH,
  defaultResponseWidth,
  shouldStackReviewColumns,
} from "@/pages/reviews/column-width";
import { TASKS_WEEK_KEY, readWeekStripOpen } from "@/pages/tasks/TasksHome";
import type { Material } from "@/lib/domain";

const read = (path: string) => readFileSync(resolve(__dirname, path), "utf8");

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("QA-12 메뉴 이름 = 화면 제목", () => {
  it("원고 메뉴 이름이 원고 화면 h1·옆 창 레일 이름과 같다", () => {
    const docs = SHELL_MENUS.find((menu) => menu.key === "docs")!;
    expect(docs.label).toBe("원고");
    expect(read("docs/DocsPage.tsx")).toContain(`<PageHeader\n        title={t("${docs.label}")}`);
    expect(read("../components/shell/SideRail.tsx")).toContain(`label={t("${docs.label}")}`);
    expect(read("../components/materials/MaterialsPanel.tsx")).toContain(`{t("${docs.label}")}`);
  });
});

describe("QA-13 공개 문구에 상단 보내기 버튼이 없다", () => {
  it("사용 안내·온보딩 미리보기·상단 바 설명이 지금 입구(미팅 목록 › 검토 요청 만들기)를 말한다", () => {
    const sources = [
      read("PublicPages.tsx"),
      read("../components/onboarding/HomePreview.tsx"),
      read("../components/shell/TopBar.tsx"),
      read("../i18n/ja/public.ts"),
    ];
    for (const source of sources) {
      expect(source).not.toMatch(/상단의? \[?교수님께 보내기/);
      expect(source).not.toContain("ob-topbar-review");
    }
    expect(read("PublicPages.tsx")).toContain("[검토 요청 만들기]");
  });
});

describe("QA-15 검토 화면 읽기 열", () => {
  it("읽기 열이 560px보다 좁아질 때만 응답 열을 아래로 내린다", () => {
    expect(READING_MIN_WIDTH).toBe(560);
    const response = defaultResponseWidth(1440);
    // 옆 창을 연 1440 화면의 읽기 판(항목 목록을 뺀 약 716px)은 응답 열을 내려 읽기 열을 지킨다.
    expect(shouldStackReviewColumns(716, response, true)).toBe(true);
    // 넓은 판(교수 화면 1440, 약 1150px)은 두 열 그대로.
    expect(shouldStackReviewColumns(1150, response, true)).toBe(false);
    const sideBySide = 1150 - 48 - 12 - 16 - response;
    expect(sideBySide).toBeGreaterThanOrEqual(READING_MIN_WIDTH);
  });

  it("카드 안 카드를 만들지 않는다(PDF 칸 안 보기·저장된 응답에 테두리 없음)", () => {
    const css = read("reviews/reviews.css");
    expect(css).toMatch(/\.review-pdf-section \.pdf-viewer \{\s*border: 0;/);
    expect(css).toMatch(/\.review-saved-response \{\s*padding: var\(--spacing-16\);\s*border-radius/);
    expect(css).not.toMatch(/radius-16/);
  });
});

describe("QA-16 할 일 화면 주간 달력", () => {
  it("기본은 접혀 있고, 펼친 상태를 기억한다", () => {
    expect(readWeekStripOpen()).toBe(false);
    localStorage.setItem(TASKS_WEEK_KEY, "open");
    expect(readWeekStripOpen()).toBe(true);
  });
});

describe("QA-11·C5 제목 단계", () => {
  it("상세 화면 제목은 PageHeader variant=detail로 한 크기(heading2)를 쓴다", () => {
    render(<PageHeader title="상세" variant="detail" />);
    const heading = screen.getByRole("heading", { level: 1, name: "상세" });
    expect(heading.className).toContain("page-title-detail");
    expect(read("../reference.css")).toMatch(
      /\.page-title\.page-title-detail \{[^}]*heading2-fontSize/,
    );
  });
});

describe("QA-10·17 홈 다음 미팅 카드", () => {
  it("카드 바탕은 중립 면, 날짜 칸은 정사각형 연한 중립 채움", () => {
    const css = read("home/home.css");
    expect(css).not.toContain("color-mix");
    expect(css).toMatch(/\.hm-date-tile \{[^}]*width: 64px;[^}]*height: 64px;[^}]*--surface-muted/s);
    expect(css).toMatch(/\.hm-meeting-title \{[^}]*title3-fontSize/s);
  });
});

describe("QA-51 바닥 줄 제거", () => {
  it("작업 화면에 고정 바닥 줄이 없고 안내 링크는 계정 메뉴에 있다", () => {
    const shell = read("../components/WorkspaceShell.tsx");
    expect(shell).not.toContain("workspace-footer");
    expect(shell).toContain(`label: t("자료·개인정보 안내")`);
  });
});

describe("QA-14 머리 동작 1+1, 나머지는 ⋯", () => {
  it("자료 보기 머리는 [새 버전 올리기]와 ⋯만 두고, ⋯를 누르면 메뉴가 열린다", () => {
    const material = {
      id: "m1",
      researchId: "r1",
      title: "비교표",
      type: "paper",
    } as unknown as Material;
    render(
      <MaterialHeader
        material={material}
        typeLabel="논문"
        versions={[]}
        onVersion={() => {}}
        onUpload={() => {}}
        onDownload={() => {}}
        onEdit={() => {}}
        onMove={() => {}}
        archived={false}
        onArchive={() => {}}
        info={<p>정보 내용</p>}
      />,
    );
    const header = document.querySelector(".material-head-actions")!;
    const buttons = [...header.querySelectorAll("button")].map(
      (button) => button.getAttribute("aria-label") ?? button.textContent,
    );
    expect(buttons).toEqual(["새 버전 올리기", "자료 메뉴"]);
    const more = screen.getByRole("button", { name: "자료 메뉴" });
    fireEvent.pointerDown(more, { button: 0, pointerType: "mouse" });
    fireEvent.click(more);
    expect(screen.getByText("정보 편집")).toBeTruthy();
  });
});
