import { expect, test, type Page } from "@playwright/test";

// 고른 부분 모양(src/parts, D-DS-20)으로 주요 화면을 돌아, 오류와 가로 넘침이 없는지 봅니다.
const RESEARCH = "연구 도구 사용 경험";

async function research(page: Page) {
  await page.goto("/r");
  await page.getByRole("link", { name: new RegExp(RESEARCH) }).first().click();
  await expect(page).toHaveURL(/\/r\/[0-9a-f-]{36}$/);
  return new URL(page.url()).pathname;
}

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

for (const [name, width, height] of [["넓은 화면", 1440, 900], ["휴대폰", 390, 844]] as const) {
  test(`${name}에서 주요 화면이 깨지지 않는다`, async ({ page }) => {
    const errors = collectErrors(page);
    await page.setViewportSize({ width, height });
    const home = await research(page);
    for (const path of ["/r", home, `${home}/meetings`, `${home}/tasks`, `${home}/docs`, `${home}/flow`, `${home}/flow?tab=calendar`, `${home}?settings=research`, "/r/new", "/login"]) {
      await page.goto(path);
      await expect(page.locator("main, .ob-page").first()).toBeVisible();
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth), { message: path })
        .toBeLessThanOrEqual(0);
    }
    expect(errors).toEqual([]);
  });
}

test("휴대폰 옆 창: 시트를 바깥을 눌러 닫고, 머리를 잡아 내려 닫는다", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const home = await research(page);
  const opened = page.locator(".ia-panel-frame.is-open");
  const sheet = page.locator(".ia-panel-viewport");
  const top = async () => Math.round((await sheet.boundingBox())!.y);
  await page.goto(`${home}?panel=tasks`);
  await expect(opened).toHaveCount(1);
  await expect.poll(top).toBe(48);
  await page.mouse.click(195, 20);
  await expect(opened).toHaveCount(0);
  await page.goto(`${home}?panel=tasks`);
  await expect.poll(top).toBe(48);
  await page.mouse.move(195, 58);
  await page.mouse.down();
  await page.mouse.move(195, 620, { steps: 8 });
  await page.mouse.up();
  await expect(opened).toHaveCount(0);
});
