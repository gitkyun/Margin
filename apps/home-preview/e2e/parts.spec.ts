import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

// 부분 시안(src/parts): 같은 번호를 모든 부분에 켠 채 주요 화면을 돌아, 오류와 가로 넘침이 없는지 봅니다.
const RESEARCH = "연구 도구 사용 경험";
const IDS = [...readFileSync("src/parts/registry.ts", "utf8").matchAll(/^ {2}p\("[^"]+", "([a-z0-9-]+)"/gm)].map((m) => m[1]);
const all = (choice: number) => `parts=${IDS.map((id) => `${id}:${choice}`).join(",")}`;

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

test("목록의 부분을 모두 읽는다", () => {
  expect(IDS).toHaveLength(86);
  expect(new Set(IDS).size).toBe(IDS.length);
});

for (const choice of [1, 2, 3]) {
  for (const [name, width, height] of [["넓은 화면", 1440, 900], ["휴대폰", 390, 844]] as const) {
    test(`${choice}번을 모두 켜도 ${name}에서 깨지지 않는다`, async ({ page }) => {
      const errors = collectErrors(page);
      await page.setViewportSize({ width, height });
      const home = await research(page);
      for (const path of ["/r", home, `${home}/meetings`, `${home}/tasks`, `${home}/docs`, `${home}/flow`, `${home}/flow?tab=calendar`, `${home}?settings=research`, "/r/new", "/login"]) {
        await page.goto(`${path}${path.includes("?") ? "&" : "?"}${all(choice)}`);
        await expect(page.locator("main, .ob-page").first()).toBeVisible();
        await expect(page.locator("html")).toHaveAttribute("data-p-research-card", String(choice));
        await expect
          .poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth), { message: path })
          .toBeLessThanOrEqual(0);
      }
      expect(errors).toEqual([]);
    });
  }
}

test("연구 만들기 1번: 한 질문씩 넘겨 연구를 만든다", async ({ page }) => {
  await research(page);
  await page.goto("/r/new?parts=onboarding:1");
  await page.getByLabel("연구 이름").fill("한 질문씩");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "지금 어느 단계인가요?" })).toBeFocused();
  await page.getByText("연구 설계", { exact: true }).click();
  await page.getByRole("button", { name: "다음" }).click();
  await expect(page.getByRole("heading", { name: "다음 지도 미팅은 언제인가요?" })).toBeFocused();
  await page.getByRole("button", { name: "이전" }).click();
  await expect(page.getByRole("radio", { name: "연구 설계" })).toBeChecked();
  await page.getByRole("button", { name: "다음" }).click();
  await page.getByRole("button", { name: "다음" }).click();
  await page.getByRole("button", { name: "연구 시작하기" }).click();
  await expect(page).toHaveURL(/\/r\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("button", { name: /한 질문씩/ }).first()).toBeVisible();
});

test("연구 만들기 3번: 이름이 비면 알려 주고, 이름만으로 만든다", async ({ page }) => {
  await research(page);
  await page.goto("/r/new?parts=onboarding:3");
  await page.getByRole("button", { name: "연구 시작하기" }).click();
  await expect(page.getByText("연구 이름을 입력해 주세요.")).toBeVisible();
  await page.getByLabel("연구 이름").fill("한 화면에서");
  await page.getByRole("button", { name: "연구 시작하기" }).click();
  await expect(page).toHaveURL(/\/r\/[0-9a-f-]{36}$/);
});

test("휴대폰 옆 창 1번: 시트를 바깥을 눌러 닫고, 머리를 잡아 내려 닫는다", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const home = await research(page);
  const opened = page.locator(".ia-panel-frame.is-open");
  const sheet = page.locator(".ia-panel-viewport");
  const top = async () => Math.round((await sheet.boundingBox())!.y);
  await page.goto(`${home}?panel=tasks&parts=phone-sheet:1`);
  await expect(opened).toHaveCount(1);
  await expect.poll(top).toBe(48);
  await page.mouse.click(195, 20);
  await expect(opened).toHaveCount(0);
  await page.goto(`${home}?panel=tasks&parts=phone-sheet:1`);
  await expect.poll(top).toBe(48);
  await page.mouse.move(195, 58);
  await page.mouse.down();
  await page.mouse.move(195, 620, { steps: 8 });
  await page.mouse.up();
  await expect(opened).toHaveCount(0);
});
