import { expect, test, type Page } from "@playwright/test";

// 대화상자 배치 규칙(docs/design/patterns.md §2-2, styles.css "대화상자 틀")을 미리보기 모드에서 봅니다.
// 버튼 줄 위 24 이상, 버튼 줄 오른쪽 끝 = 본문 오른쪽 끝, 버튼 사이 8, 뷰포트 안, 버튼 줄 아래 글자 없음.
const RESEARCH = "연구 도구 사용 경험";

test("보관한 연구의 휴지통 이동을 되돌리면 보관함으로 돌아온다", async ({ page }) => {
  await page.goto("/r");
  const action = page.getByRole("button", { name: new RegExp(`${RESEARCH} 더보기`) });
  await action.click();
  await page.getByRole("menuitem", { name: "보관", exact: true }).click();
  await expect(
    page.getByText("연구를 보관했어요. 보관함에서 복원할 수 있어요."),
  ).toBeVisible();
  await page.goto("/r?view=archived");
  await action.click();
  await page.getByRole("menuitem", { name: "휴지통으로 옮기기" }).click();
  const dialog = page.getByRole("dialog", { name: "연구를 휴지통으로 옮길까요?" });
  await dialog.getByRole("button", { name: "휴지통으로 옮기기" }).click();
  await expect(action).toHaveCount(0);
  await page.getByRole("button", { name: "되돌리기", exact: true }).click();
  await expect(action).toBeVisible();
});

async function openResearch(page: Page) {
  await page.goto("/r");
  await page
    .getByRole("link", { name: new RegExp(RESEARCH) })
    .first()
    .click();
  await expect(page).toHaveURL(/\/r\/[0-9a-f-]{36}$/);
  return page.url();
}

const cases: {
  name: string;
  /** 휴대폰에는 이 창을 여는 단추가 없어요(D-PRD-15: 휴대폰 원고는 PDF 첨부만). */
  pcOnly?: boolean;
  open(page: Page): Promise<void>;
}[] = [
  {
    name: "휴지통 확인",
    async open(page) {
      await page.goto("/r");
      await page
        .getByRole("button", { name: new RegExp(`${RESEARCH} 더보기`) })
        .click();
      await page
        .getByRole("menuitem", { name: "휴지통으로 옮기기" })
        .click();
    },
  },
  {
    name: "미팅 만들기",
    async open(page) {
      // IA v2 미팅 화면은 기록 목록의 [+ 새 기록] 메뉴와 홈에서 `?new=1`로 엽니다.
      await page.goto(`${await openResearch(page)}/meetings?new=1`);
    },
  },
  {
    name: "서면 피드백 붙여넣기",
    async open(page) {
      await page.goto(`${await openResearch(page)}/meetings?new=written`);
    },
  },
  {
    name: "피드백 직접 추가",
    async open(page) {
      // IA v2 5단계: 피드백 입력은 어느 화면에서든 그 자리의 창(`new=feedback`)으로 엽니다.
      await page.goto(
        `${await openResearch(page)}/tasks?view=feedback&new=feedback`,
      );
    },
  },
  {
    name: "자료 등록",
    pcOnly: true,
    async open(page) {
      // PDF는 바로 올라가므로(Wave 2 Slice 1) 등록 창은 [올리기] › [웹 링크 추가]로 엽니다.
      await page.goto(`${await openResearch(page)}/docs`);
      await page
        .getByRole("button", { name: "올리기", exact: true })
        .first()
        .click();
      await page.getByRole("menuitem", { name: "웹 링크 추가" }).click();
    },
  },
  {
    name: "폴더 만들기",
    async open(page) {
      await page.goto(`${await openResearch(page)}/docs`);
      await page
        .getByRole("button", { name: "폴더 만들기", exact: true })
        .first()
        .click();
    },
  },
];

for (const width of [390, 1440]) {
  for (const item of cases.filter((c) => width >= 768 || !c.pcOnly)) {
    test(`${width}px · ${item.name} 대화상자의 버튼 줄이 규칙대로 놓인다`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: width < 768 ? 844 : 900 });
      await item.open(page);
      const footer = page.locator('[data-slot="dialog-footer"]').last();
      await expect(footer).toBeVisible();
      // 시트·팝업이 올라오는 움직임이 끝난 뒤 잽니다(대화상자 위치가 두 프레임 연속 같을 때).
      await expect
        .poll(() =>
          footer.evaluate(
            (node) =>
              new Promise<boolean>((resolve) => {
                const dialog = node.closest('[data-slot="dialog-content"]')!;
                const first = dialog.getBoundingClientRect().top;
                requestAnimationFrame(() =>
                  requestAnimationFrame(() =>
                    resolve(dialog.getBoundingClientRect().top === first),
                  ),
                );
              }),
          ),
        )
        .toBe(true);
      const m = await footer.evaluate((footerNode) => {
        const dialog = footerNode.closest('[data-slot="dialog-content"]')!;
        const frame = dialog.querySelector(".margin-dialog")!;
        const style = getComputedStyle(frame);
        const frameRect = frame.getBoundingClientRect();
        const contentRight = frameRect.right - parseFloat(style.paddingRight);
        // DialogFooter = Montage ActionArea. 버튼은 action-area-wrapper 안에 있어요.
        const row =
          footerNode.querySelector('[data-role="action-area-wrapper"]') ?? footerNode;
        const buttons = [...row.children].map((b) =>
          b.getBoundingClientRect(),
        );
        const top = Math.min(...buttons.map((b) => b.top));
        const bottom = Math.max(...buttons.map((b) => b.bottom));
        const body = frame.querySelector('[data-slot="dialog-body"]');
        const bodyRect = body?.getBoundingClientRect();
        let above = -Infinity;
        const below: string[] = [];
        for (const el of frame.querySelectorAll("*")) {
          if (footerNode.contains(el) || el.contains(footerNode)) continue;
          if (el.closest(".margin-dialog-close")) continue;
          const isLeaf =
            el.children.length === 0 ||
            ["INPUT", "TEXTAREA", "BUTTON", "SELECT"].includes(el.tagName);
          if (!isLeaf) continue;
          const r = el.getBoundingClientRect();
          if (!r.width || !r.height) continue;
          if (r.bottom <= top + 0.5) {
            // 본문이 스크롤되면 본문 칸의 아래 가장자리까지만 셉니다.
            const visibleBottom =
              bodyRect && body!.contains(el)
                ? Math.min(r.bottom, bodyRect.bottom - 4)
                : r.bottom;
            above = Math.max(above, visibleBottom);
          } else if (r.top >= bottom - 0.5 && el.textContent?.trim())
            below.push(el.textContent.trim());
        }
        const d = dialog.getBoundingClientRect();
        return {
          gapAbove: top - above,
          rightOffset: Math.abs(
            contentRight - buttons[buttons.length - 1].right,
          ),
          gaps: buttons.slice(1).map((b, i) => b.left - buttons[i].right),
          inViewport:
            d.left >= 0 &&
            d.top >= 0 &&
            d.right <= innerWidth + 0.5 &&
            d.bottom <= innerHeight + 0.5,
          below,
          count: buttons.length,
        };
      });
      expect(m.count).toBeGreaterThanOrEqual(2);
      expect(m.gapAbove).toBeGreaterThanOrEqual(23.5);
      expect(m.rightOffset).toBeLessThanOrEqual(1);
      for (const gap of m.gaps)
        expect(Math.abs(gap - 8)).toBeLessThanOrEqual(1);
      expect(m.inViewport).toBe(true);
      expect(m.below).toEqual([]);
    });
  }
}

test("휴대폰 설정은 세부 화면과 항목 목록 모두에서 닫을 수 있다", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/r?settings=profile");

  const frame = page.locator(".settings-dialog-frame");
  const close = frame.getByRole("button", { name: "닫기", exact: true });
  await expect(close).toBeVisible();
  await frame.getByRole("button", { name: "설정", exact: true }).click();
  await expect(
    frame.getByRole("navigation", { name: "설정 항목" }),
  ).toBeVisible();
  await expect(close).toBeVisible();
  await close.click();

  await expect(frame).toHaveCount(0);
  await expect(page).toHaveURL(/\/r$/);
});
