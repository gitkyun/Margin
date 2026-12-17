import { expect, test, type Page } from "@playwright/test";

// 화면 시안 세 벌(src/variants)이 실제로 조작되는지와, 전환기로 바꾼 시안이 남는지를 봅니다.
const RESEARCH = "연구 도구 사용 경험";

async function open(page: Page, design: string, path = "") {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`/r?design=${design}`);
  await page.getByRole("link", { name: new RegExp(RESEARCH) }).first().click();
  await expect(page).toHaveURL(/\/r\/[0-9a-f-]{36}$/);
  if (path) await page.goto(`${new URL(page.url()).pathname}${path}`);
  return errors;
}

/** 잡아서 던지기 */
async function fling(page: Page, from: [number, number], to: [number, number]) {
  await page.mouse.move(...from);
  await page.mouse.down();
  for (let step = 1; step <= 6; step += 1) {
    await page.mouse.move(from[0] + ((to[0] - from[0]) * step) / 6, from[1] + ((to[1] - from[1]) * step) / 6);
    await page.waitForTimeout(8);
  }
  await page.mouse.up();
}

test("전환기와 단축키로 시안을 바꾸고 새로고침해도 남는다", async ({ page }) => {
  const errors = await open(page, "calm");
  await expect(page.locator(".calm-home")).toBeVisible();
  expect(page.url()).not.toContain("design=");
  await page.getByRole("radio", { name: /^C/ }).click();
  await expect(page.locator(".desk-home")).toBeVisible();
  await page.keyboard.press("Alt+Digit3");
  await expect(page.locator(".clear-home")).toBeVisible();
  await page.reload();
  await expect(page.locator(".clear-home")).toBeVisible();
  expect(errors).toEqual([]);
});

test("처음 온 사람에게는 전환기가 보이지 않는다", async ({ page }) => {
  await page.goto("/r");
  await expect(page.getByRole("link", { name: new RegExp(RESEARCH) }).first()).toBeVisible();
  await expect(page.locator(".design-switcher")).toHaveCount(0);
});

test("시안 A: 떠 있는 창을 던져 닫고 Esc로 닫는다", async ({ page }) => {
  const errors = await open(page, "calm");
  const opened = page.locator(".ia-panel-frame.is-open");
  const tool = page.getByRole("button", { name: "자료", exact: true });
  await tool.click();
  await expect(opened).toHaveCount(1);
  await page.waitForTimeout(600);
  const box = (await page.locator(".ia-panel-viewport").boundingBox())!;
  await fling(page, [box.x + 120, box.y + 30], [box.x + 300, box.y + 30]);
  await expect(opened).toHaveCount(0);
  await tool.click();
  await expect(opened).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(opened).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("시안 A 달력: 한 주로 접었다가 한 달로 펼친다", async ({ page }) => {
  const errors = await open(page, "calm", "/flow?tab=calendar");
  const stage = page.locator(".calm-stage");
  await page.getByRole("button", { name: "한 주만 보기" }).click();
  await expect.poll(async () => (await stage.boundingBox())!.height).toBeLessThan(90);
  await page.getByRole("button", { name: "한 달 펼치기" }).click();
  await expect.poll(async () => (await stage.boundingBox())!.height).toBeGreaterThan(240);
  expect(errors).toEqual([]);
});

test("시안 B: 도구 단추로 시트를 열고 바깥을 눌러 닫는다", async ({ page }) => {
  const errors = await open(page, "clear");
  await page.getByRole("button", { name: "연구 도구 열기" }).click();
  await page.getByRole("button", { name: /결정·질문/ }).click();
  await expect(page.locator(".ia-panel-frame.is-open")).toHaveCount(1);
  await page.waitForTimeout(600);
  await page.mouse.click(60, 400);
  await expect(page.locator(".ia-panel-frame.is-open")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("시안 B 달력: 처음 열면 오늘이 골라져 있다", async ({ page }) => {
  const errors = await open(page, "clear", "/flow?tab=calendar");
  const today = new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric", timeZone: "Asia/Seoul" }).format(new Date());
  const picked = page.locator('.clear-strip [aria-current="date"]');
  await expect(picked).toHaveAttribute("aria-label", new RegExp(`^${today}`));
  expect(errors).toEqual([]);
});

test("시안 C: 방향키로 줄을 옮기고 Space로 완료했다가 되돌린다", async ({ page }) => {
  const errors = await open(page, "desk");
  const rows = page.locator(".desk-table-row");
  await expect(rows.first()).toBeVisible();
  const before = await rows.count();
  await rows.first().focus();
  await page.keyboard.press("ArrowDown");
  await expect(rows.nth(1)).toBeFocused();
  await page.keyboard.press("Space");
  await page.getByRole("button", { name: "되돌리기" }).first().click();
  await expect(rows).toHaveCount(before);
  await page.keyboard.press("ControlOrMeta+\\");
  await expect.poll(async () => (await page.locator(".desk-side-frame").boundingBox())!.width).toBeLessThan(2);
  expect(errors).toEqual([]);
});

test("시안 C 달력: 시간표는 아침 8시 무렵부터 보인다", async ({ page }) => {
  const errors = await open(page, "desk", "/flow?tab=calendar");
  await expect.poll(() => page.locator(".desk-grid-scroll").evaluate((element) => element.scrollTop)).toBeGreaterThan(200);
  expect(errors).toEqual([]);
});

for (const design of ["calm", "clear", "desk"]) {
  test(`시안 ${design}: 휴대폰 폭에서 가로로 넘치지 않는다`, async ({ page }) => {
    const errors = await open(page, design);
    const home = new URL(page.url()).pathname;
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of ["", "/flow?tab=calendar", "/meetings", "/docs", "/tasks"]) {
      await page.goto(`${home}${path}`);
      await expect(page.locator("main").first()).toBeVisible();
      await page.waitForTimeout(300);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0);
    }
    expect(errors).toEqual([]);
  });
}

for (const design of ["calm", "clear", "desk"]) {
  test(`시안 ${design}: 예전 연구 도우미 주소로 들어와도 창이 열린 채 남는다`, async ({ page }) => {
    const errors = await open(page, design);
    await page.goto(`${new URL(page.url()).pathname}/assistant`);
    await expect(page.locator(".ia-panel-frame.is-open [data-kokonut-composer]")).toBeVisible();
    await page.waitForTimeout(600);
    await expect(page.locator(".ia-panel-frame.is-open")).toHaveCount(1);
    expect(errors).toEqual([]);
  });
}

for (const design of ["calm", "clear"]) {
  test(`시안 ${design}: 휴대폰 알림이 아래 탭을 덮지 않는다`, async ({ page }) => {
    await open(page, design);
    const home = new URL(page.url()).pathname;
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${home}/tasks`);
    await page.locator(".tasks-groups .task-line").first().getByRole("checkbox").click();
    const toast = page.locator("[data-sonner-toast]").first();
    await expect(toast).toBeVisible();
    await page.waitForTimeout(500);
    const [note, tabs] = await Promise.all([toast.boundingBox(), page.locator(".calm-tabs, .clear-tabs").boundingBox()]);
    expect(note!.y + note!.height).toBeLessThanOrEqual(tabs!.y);
  });
}

for (const design of ["calm", "clear", "desk"]) {
  test(`시안 ${design}: 계정 메뉴의 모든 항목이 화면 안에 있다`, async ({ page }) => {
    await open(page, design);
    await page.setViewportSize({ width: 1440, height: 768 });
    await page.getByRole("button", { name: "계정 메뉴" }).click();
    const menu = page.getByRole("menu", { name: "계정 메뉴" });
    await expect(menu.getByRole("menuitem", { name: /로그아웃/ })).toBeInViewport({ ratio: 1 });
    await expect(menu.getByRole("menuitem").first()).toBeInViewport({ ratio: 1 });
  });
}
