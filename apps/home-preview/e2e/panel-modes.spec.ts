import { expect, test, type Page } from "@playwright/test";

async function openResearch(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.goto("/r");
  await page
    .getByRole("link", { name: /연구 도구 사용 경험/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/r\/[0-9a-f-]{36}$/);
  return new URL(page.url()).pathname;
}

const shell = (page: Page) => page.locator(".ia-shell");
const panel = (page: Page) => page.locator("#margin-panel");
const main = (page: Page) => page.locator(".main-shell");
const rail = (page: Page) => page.getByRole("toolbar", { name: "옆 창 열기" });
const action = (page: Page, name: string) =>
  panel(page).getByRole("button", { name, exact: true });

// 시안 A 공통 틀: 아이콘 줄 60px, 바탕과 종이 사이 12px. 크게 보기는 아이콘 줄과 바깥 간격 하나를 뺀 폭이에요.
const RAIL = 60;
const GAP = 12;
// html의 scrollbar-gutter: stable 때문에 윈도·리눅스는 스크롤바 자리(CI에서 10px)만큼 배치 폭이 좁아요.
// 맥은 스크롤바가 겹쳐 떠서 0이에요. 이때 documentElement.clientWidth는 창 폭을 그대로 돌려주므로,
// 실제로 배치된 틀(.ia-shell)의 폭에서 뺍니다.
const focusWidth = (page: Page) =>
  page.evaluate(
    ([rail, gap]) => document.querySelector<HTMLElement>(".ia-shell")!.clientWidth - rail - gap,
    [RAIL, GAP],
  );

async function expectPanelWidth(page: Page, width: number) {
  await expect
    .poll(async () => {
      const viewport = await page.locator(".ia-panel-viewport").boundingBox();
      const content = await panel(page).boundingBox();
      return [viewport?.width, content?.width];
    })
    .toEqual([width, width]);
}

test("1440px에서 기본 → 넓게 → 집중 → Esc 두 번 뒤 원고의 내용, 커서와 스크롤이 남는다", async ({
  page,
}) => {
  const base = await openResearch(page, 1440, 900);
  await page.goto(`${base}/docs?new=doc&panel=tasks`);
  const dialog = page.getByRole("dialog", { name: "새 글" });
  await dialog.getByPlaceholder("예: 연구 방법 초안").fill("공간 모드 원고");
  await dialog.getByRole("button", { name: "만들기", exact: true }).click();
  await page.waitForURL("**/docs/w/*");
  const editor = page.locator(".rms-document-editor");
  await expect(editor).toBeVisible();
  if (!(await panel(page).isVisible())) {
    await rail(page).getByRole("button", { name: "옆 창 펼치기" }).click();
  }
  await expectPanelWidth(page, 440);
  const paragraphs = Array.from(
    { length: 60 },
    (_, index) => `원고 ${index + 1}번째 문단을 작성합니다.`,
  );
  await editor.fill(paragraphs.join("\n"));
  await editor.evaluate((element) => {
    const text = element.querySelectorAll("p")[20].firstChild!;
    window.getSelection()!.collapse(text, 5);
    element.closest(".workspace-content")!.scrollTop = 500;
  });
  const editorState = () =>
    editor.evaluate((element) => {
      const selection = window.getSelection()!;
      const range = document.createRange();
      range.selectNodeContents(element);
      const selectionInEditor = element.contains(selection.anchorNode);
      if (selectionInEditor)
        range.setEnd(selection.anchorNode!, selection.anchorOffset);
      const scroll = element.closest(".workspace-content")!;
      return {
        text: (element as HTMLElement).innerText,
        offset: selectionInEditor ? range.toString().length : -1,
        scroll: scroll.scrollTop,
      };
    });
  const before = await editorState();
  expect(before.text).toContain(paragraphs.at(-1));
  expect(before.offset).toBeGreaterThan(0);
  expect(before.scroll).toBeGreaterThan(0);

  // 글쓰기 화면은 처음부터 440이라 '넓게 보기'가 다음 폭(640)으로 넓힙니다.
  await action(page, "넓게 보기").click();
  await expectPanelWidth(page, 640);
  await expect(action(page, "원래 크기로").locator("svg")).toHaveClass(/lucide-fold-horizontal/);
  await expect
    .poll(async () => (await main(page).boundingBox())?.width)
    .toBeGreaterThanOrEqual(640);
  await action(page, "크게 보기").click();
  await expect(main(page)).toHaveAttribute("inert", "");
  await expect(main(page)).toBeHidden();
  await expectPanelWidth(page, await focusWidth(page));
  const topbar = page.locator(".ia-topbar");
  await expect(topbar).toBeVisible();
  await topbar.getByRole("link", { name: "홈", exact: true }).click({ trial: true });
  await expect(action(page, "돌아가기").locator("svg")).toHaveClass(/lucide-minimize/);
  expect((await panel(page).boundingBox())!.y).toBeGreaterThanOrEqual((await topbar.boundingBox())!.height);
  expect((await panel(page).locator(".ia-panel-tab:visible").boundingBox())!.width).toBe(960);
  await page.keyboard.press("Escape");
  await expect(shell(page)).toHaveAttribute("data-panel-mode", "wide");
  await expectPanelWidth(page, 640);
  await page.keyboard.press("Escape");
  await expect(shell(page)).toHaveAttribute("data-panel-mode", "default");
  await expectPanelWidth(page, 440);
  await expect.poll(editorState).toEqual(before);
});

test("1920px 큰 화면에서도 '넓게 보기'는 창을 넓히고, 폭은 화면 배율을 따른다", async ({
  page,
}) => {
  const base = await openResearch(page, 1920, 1080);
  await page.goto(`${base}?panel=tasks`);
  // 배율 1.25: 처음 폭 440 × 1.25, 넓게 640 × 1.25
  await expectPanelWidth(page, 550);
  await action(page, "넓게 보기").click();
  await expectPanelWidth(page, 800);
  await action(page, "원래 크기로").click();
  await expectPanelWidth(page, 550);
});

test("1280px에서 넓게 폭은 580px까지이며 별도 키에 저장한다", async ({
  page,
}) => {
  const base = await openResearch(page, 1280, 800);
  await page.goto(`${base}?panel=tasks`);
  // 윈도·리눅스는 html scrollbar-gutter 자리만큼 상한이 줄어듭니다(맥은 0).
  const gutter = await page.evaluate(
    () => innerWidth - document.body.clientWidth,
  );
  const cap = 580 - gutter;
  await action(page, "넓게 보기").click();
  await expectPanelWidth(page, 440);
  const resizer = page.getByRole("separator", { name: "패널 너비 조절" });
  const edge = (await resizer.boundingBox())!;
  await page.mouse.move(edge.x + edge.width / 2, edge.y + edge.height / 2);
  await page.mouse.down();
  await page.mouse.move(edge.x - 200, edge.y + edge.height / 2);
  await page.mouse.up();
  await expectPanelWidth(page, cap);
  await expect(main(page)).toBeVisible();
  await expect
    .poll(async () => (await main(page).boundingBox())?.width)
    .toBe(640);
  expect(
    await page.evaluate(() => localStorage.getItem("margin-panel-width-wide")),
  ).toBe(String(cap));
  expect(
    await page.evaluate(() => localStorage.getItem("margin-panel-width")),
  ).toBeNull();
  await action(page, "원래 크기로").click();
  await expectPanelWidth(page, 304);
  await action(page, "넓게 보기").click();
  await expectPanelWidth(page, cap);
});

test("1100px에서는 넓게 창이 본문을 밀지 않고 화면 안에 겹친다", async ({
  page,
}) => {
  const base = await openResearch(page, 1100, 800);
  await page.goto(`${base}?panel=tasks`);
  // 화면 조각을 받는 동안 본문이 한 번 새로 그려지므로, 창이 뜨고 자리가 잡힌 뒤에 잽니다.
  await expect(action(page, "넓게 보기")).toBeVisible();
  await expect.poll(() => main(page).boundingBox()).not.toBeNull();
  const before = await main(page).boundingBox();
  await action(page, "넓게 보기").click();
  await expectPanelWidth(page, 440);
  await expect(shell(page)).toHaveAttribute("data-panel-overlay", "");
  expect(await main(page).boundingBox()).toEqual(before);
  const bounds = (await panel(page).boundingBox())!;
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(1100);
  await action(page, "크게 보기").click();
  await expectPanelWidth(page, await focusWidth(page));
  const topbar = page.locator(".ia-topbar");
  await topbar.getByRole("link", { name: "홈", exact: true }).click({ trial: true });
  expect((await panel(page).boundingBox())!.y).toBeGreaterThanOrEqual((await topbar.boundingBox())!.height);
  expect((await panel(page).locator(".ia-panel-tab:visible").boundingBox())!.width).toBe(960);
});

test("왼쪽 창의 집중 보기는 레일 옆에 펼쳐지고 탭을 바꾸면 기본으로 돌아간다", async ({
  page,
}) => {
  const base = await openResearch(page, 1440, 900);
  await page.goto(`${base}?panel=tasks`);
  await rail(page).getByRole("button", { name: "화면 배치" }).click();
  await page.getByRole("menuitemradio", { name: "왼쪽" }).click();
  await expect(shell(page)).toHaveAttribute("data-panel-side", "left");
  await action(page, "넓게 보기").click();
  await expectPanelWidth(page, 440);
  await rail(page)
    .getByRole("button", { name: "결정", exact: true })
    .click();
  await expect(shell(page)).toHaveAttribute("data-panel-mode", "wide");
  await action(page, "크게 보기").click();
  await expectPanelWidth(page, await focusWidth(page));
  expect((await panel(page).boundingBox())?.x).toBe(60);
  await rail(page).getByRole("button", { name: "화면 배치" }).click();
  await expect(page.getByRole("menuitemradio", { name: "왼쪽" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menuitemradio", { name: "왼쪽" })).toBeHidden();
  await expect(shell(page)).toHaveAttribute("data-panel-mode", "focus");
  await rail(page).getByRole("button", { name: "할 일", exact: true }).click();
  await expect(shell(page)).toHaveAttribute("data-panel-mode", "default");
  await expectPanelWidth(page, 304);
});

test("390px 휴대폰 층에서 공간 모드 버튼을 숨기고 브라우저 뒤로로 하위 보기부터 닫는다", async ({
  page,
}) => {
  const base = await openResearch(page, 390, 844);
  await page.goto(`${base}?panel=assistant&panelView=suggestions`);
  await expect(action(page, "뒤로")).toBeVisible();
  await expect(action(page, "넓게 보기")).toHaveCount(0);
  await expect(action(page, "크게 보기")).toHaveCount(0);
  await page.goBack();
  await expect(action(page, "뒤로")).toHaveCount(0);
  await expect(panel(page)).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${base}$`));
});
