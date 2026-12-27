// @vitest-environment jsdom
// 2026-12-05 통합 검수 '화면 표면' 묶음(QA-10~17, C5, QA-50·51·52·56)의 회귀 시험입니다.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SHELL_MENUS } from "@/components/shell/shell-menus";
import { PageHeader } from "@/components/common";
import { MaterialHeader } from "@/pages/docs/MaterialView";
import {
  FIXED_RESPONSE_WIDTH,
  READING_MIN_WIDTH,
  defaultResponseWidth,
  fitResponseWidth,
  maxResponseWidth,
  shouldStackReviewColumns,
} from "@/pages/reviews/column-width";
import { ColumnResizer } from "@/pages/reviews/ColumnResizer";
import { useMenuPopoverFocus } from "@/pages/docs/menu-popover";
import { Popover } from "radix-ui";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { TASKS_WEEK_KEY, readWeekStripOpen } from "@/pages/tasks/TasksHome";
import type { Material, MaterialVersion } from "@/lib/domain";

// 머리 단추만 봅니다. 서지 찾기는 작업 공간이 있어야 그려져 비워 둡니다.
vi.mock("@/components/materials/ReferenceLookup", async (original) => ({
  ...(await original<object>()),
  PdfBibliography: () => null,
}));

const read = (path: string) => readFileSync(resolve(__dirname, path), "utf8");

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("QA-12 메뉴 이름 = 화면 제목", () => {
  it("상단 원고는 화면 h1과, 옆 창 자료는 패널 제목과 일치한다", () => {
    const docs = SHELL_MENUS.find((menu) => menu.key === "docs")!;
    expect(docs.label).toBe("원고");
    expect(read("docs/DocsPage.tsx")).toContain(
      `<PageHeader\n        title={t("${docs.label}")}`,
    );
    expect(read("../components/shell/SideRail.tsx")).toContain(
      `label={t("자료")}`,
    );
    expect(read("../components/materials/MaterialsPanel.tsx")).toContain(
      `id="materials-panel-heading" tabIndex={-1}>{t("자료")}</h2>`,
    );
  });
});

describe("QA-13 공개 문구에 상단 보내기 버튼이 없다", () => {
  it("사용 안내·온보딩 미리보기·상단 바 설명이 지금 입구(미팅 목록 아래 › 검토 요청)를 말한다", () => {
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
    // 사용 안내는 단추 이름을 화면에 있는 그대로 적는다(미팅 목록 맨 아래의 [검토 요청]).
    expect(read("PublicPages.tsx")).toContain(
      'button: t("검토 요청"), text: t("미팅 목록 아래에서',
    );
    expect(read("../components/meetings/RecordList.tsx")).toContain(
      '{t("검토 요청")}',
    );
  });
});

describe("QA-15 검토 화면 읽기 열", () => {
  it("읽기 열이 560px보다 좁아질 때만 응답 열을 아래로 내린다", () => {
    expect(READING_MIN_WIDTH).toBe(560);
    // 옆 창을 연 1440 화면의 읽기 판(항목 목록을 뺀 약 716px)은 응답 열을 내려 읽기 열을 지킨다.
    expect(shouldStackReviewColumns(716, true)).toBe(true);
    // 넓은 판(교수 화면 1440, 약 1150px)은 두 열 그대로, 기본 폭(340)도 그대로 들어간다.
    expect(shouldStackReviewColumns(1150, true)).toBe(false);
    expect(fitResponseWidth(defaultResponseWidth(1440), 1150)).toBe(340);
  });

  it("저장해 둔 넓은 응답 열 폭 때문에 쌓이지 않고, 칸에 맞게 줄어든다(리뷰 지적 1)", () => {
    // 예전에는 저장한 560px로 판정해 1000px 칸에서도 계속 쌓였다.
    expect(shouldStackReviewColumns(1000, true)).toBe(false);
    const fitted = fitResponseWidth(560, 1000);
    expect(fitted).toBe(maxResponseWidth(1000));
    // 보낸 내용은 카드 없이 바로 놓여 안쪽 여백을 빼지 않는다(경계선 12 + 양옆 16만).
    expect(1000 - 12 - 16 - fitted).toBeGreaterThanOrEqual(
      READING_MIN_WIDTH,
    );
    // 992–1199(경계선 없음)는 CSS가 고정한 310으로 판정한다.
    expect(FIXED_RESPONSE_WIDTH).toBe(310);
    expect(shouldStackReviewColumns(894, false)).toBe(false);
    expect(shouldStackReviewColumns(893, false)).toBe(true);
  });

  it("경계선은 읽기 열을 지키는 폭까지만 넓히고, Home·두 번 누르기로 기본 폭으로 돌아간다", () => {
    const changes: (number | null)[] = [];
    render(
      <ColumnResizer
        width={290}
        max={300}
        currentWidth={() => 290}
        onChange={(width) => changes.push(width)}
      />,
    );
    const separator = screen.getByRole("separator");
    expect(separator.getAttribute("aria-valuemax")).toBe("300");
    fireEvent.keyDown(separator, { key: "ArrowLeft" });
    fireEvent.keyDown(separator, { key: "Home" });
    fireEvent.doubleClick(separator);
    expect(changes).toEqual([300, null, null]);
  });

  it("카드 안 카드를 만들지 않는다(PDF 칸 안 보기·저장된 응답에 테두리 없음)", () => {
    const css = read("reviews/reviews.css");
    expect(css).toMatch(/\.review-pdf-section \.pdf-viewer \{\s*border: 0;/);
    const reply = css.match(/\.review-saved-response \{([^}]+)\}/)?.[1];
    expect(reply).toContain("display: flex;");
    expect(reply).toContain("gap: var(--spacing-12);");
    expect(reply).not.toMatch(/background|border|box-shadow|padding/);
    expect(read("../parts/css/review.css")).not.toContain(".review-saved-response");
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
  it("카드 바탕은 중립 면, 날짜 칸은 시안 A 56×64 달력 카드", () => {
    const css = read("home/home.css");
    expect(css).not.toContain("color-mix");
    expect(css).toMatch(
      /\.hm-date-tile \{[^}]*3\.5rem[^}]*4rem[^}]*--line/s,
    );
    expect(css).toMatch(/\.hm-meeting-title \{[^}]*title3-fontSize/s);
  });
});

describe("QA-51 바닥 줄 제거", () => {
  it("작업 화면에 고정 바닥 줄이 없고 안내 링크는 계정 메뉴에 있다", () => {
    const shell = read("../components/WorkspaceShell.tsx");
    expect(shell).not.toContain("workspace-footer");
    expect(shell).toContain(`label: t("자료와 개인정보 안내")`);
  });
});

describe("QA-14 머리 동작 1+1, 나머지는 ⋯", () => {
  it("자료 보기 머리는 [새 버전 올리기]와 ⋯만 두고, ⋯를 누르면 메뉴가 열린다. 올린 파일이 없으면 ⋯만 둔다", () => {
    const material = {
      id: "m1",
      researchId: "r1",
      title: "비교표",
      type: "paper",
    } as unknown as Material;
    const version = {
      id: "v1",
      materialId: "m1",
      number: 1,
      fileName: "비교표.pdf",
      createdAt: "2026-12-01T00:00:00Z",
    } as unknown as MaterialVersion;
    const head = (versions: MaterialVersion[]) => (
      <MaterialHeader
        material={material}
        typeLabel="논문"
        versions={versions}
        selected={versions[0]}
        onVersion={() => {}}
        onUpload={() => {}}
        onDownload={() => {}}
        onEdit={() => {}}
        onMove={() => {}}
        archived={false}
        onArchive={() => {}}
        info={<p>정보 내용</p>}
      />
    );
    const buttons = () =>
      [
        ...document
          .querySelector(".material-head-actions")!
          .querySelectorAll("button"),
      ].map((button) => button.getAttribute("aria-label") ?? button.textContent);
    const view = render(head([]));
    expect(buttons()).toEqual(["자료 메뉴"]);
    view.rerender(head([version]));
    expect(buttons()).toEqual(["새 버전 올리기", "자료 메뉴"]);
    const more = screen.getByRole("button", { name: "자료 메뉴" });
    fireEvent.pointerDown(more, { button: 0, pointerType: "mouse" });
    fireEvent.click(more);
    expect(screen.getByText("정보 편집")).toBeTruthy();
  });
});

function MenuPopoverProbe() {
  const [open, setOpen] = useState(false);
  const focus = useMenuPopoverFocus(open);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Anchor asChild>
        <span ref={focus.anchorRef}>
          <Button type="button" onClick={() => setOpen(true)}>
            더보기
          </Button>
        </span>
      </Popover.Anchor>
      <Popover.Portal>
        <Popover.Content {...focus.contentProps}>
          <Button type="button">1장 서론</Button>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

describe("QA-14 ⋯에서 연 팝오버의 키보드 길(리뷰 지적 2)", () => {
  it("열리면 포커스가 팝오버 안으로, 메뉴가 ⋯로 포커스를 돌려줘도 다시 안으로, 닫으면 ⋯로 돌아온다", async () => {
    render(<MenuPopoverProbe />);
    const more = screen.getByRole("button", { name: "더보기" });
    act(() => more.click());
    const inside = await screen.findByRole("button", { name: "1장 서론" });
    await waitFor(() => expect(document.activeElement).toBe(inside));
    // 메뉴가 닫히며 ⋯에 포커스를 돌려주는 상황
    act(() => more.focus());
    await waitFor(() => expect(document.activeElement).toBe(inside));
    fireEvent.keyDown(inside, { key: "Escape" });
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "1장 서론" })).toBeNull(),
    );
    expect(document.activeElement).toBe(more);
  });
});
