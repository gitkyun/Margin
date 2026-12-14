import { expect, test } from "@playwright/test";

test("새 연구 홈에서 미팅 없이 검토를 요청할 수 있고 제목 폭이 남는다", async ({
  page,
}) => {
  await page.goto("/r/new");
  const intro = page.getByRole("button", { name: "소개 건너뛰기" });
  const name = page.getByPlaceholder("예: 대학원생의 연구 도구 사용 경험");
  await expect(intro.or(name)).toBeVisible();
  if (await intro.isVisible()) await intro.click();
  await name.fill("배치 확인");
  await page.getByRole("button", { name: "다음", exact: true }).click();
  await page.getByRole("button", { name: "연구 시작하기" }).click();
  // 피그마 프레임 993:285: 시작하기 체크리스트 없이, 빈 미팅 카드의 주 행동 하나.
  await expect(page.locator(".hm-home")).toBeVisible();
  await expect(page.locator(".rh-start-list")).toHaveCount(0);
  await expect(
    page.locator(".hm-home").getByRole("link", { name: /다음 미팅 잡기/ }),
  ).toBeVisible();
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    if (width < 768) {
      const heading = page.getByRole("heading",{name:"첫 원고가 준비됐나요?"});
      await expect(heading).toBeVisible();
      expect((await heading.boundingBox())!.width).toBeGreaterThan(0);
      await expect(page.locator(".mh-lead").getByRole("link",{name:"검토 요청"})).toBeVisible();
      await expect(page.locator(".ia-tabbar")).toHaveCount(0);
    }
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow, width.toString()).toBeLessThanOrEqual(0);
  }
});

test("넓은 홈은 제목 옆에 연구 흐름, 카드 안에 가져갈 것·지난번 말씀을 나란히 두고 휴대폰은 위아래로 쌓는다", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/r");
  await page.getByRole("link", { name: /연구 도구 사용 경험/ }).first().click();
  const title = page.locator(".hm-head h1");
  // 시안 A: 제목 옆 연구 흐름은 '현재 단계 ›' 링크 하나예요.
  const flow = page.locator(".hm-stage-link");
  const cols = page.locator(".hm-meeting-cols .hm-col");
  await expect(title).toHaveText(/다음 미팅까지|미팅 날/);
  await expect(flow).toBeVisible();
  await expect(cols).toHaveCount(2);
  expect((await flow.boundingBox())!.x).toBeGreaterThan((await title.boundingBox())!.x);
  expect((await cols.nth(1).boundingBox())!.x).toBeGreaterThan((await cols.nth(0).boundingBox())!.x);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(".mh")).toBeVisible();
  await expect(page.locator(".mh section h2").filter({hasText:/미팅과 검토 요청|남은 할 일|^원고$/})).toHaveText([/미팅과 검토 요청/,/남은 할 일/,/원고/]);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
  // 12-02: 상단 '교수님께 보내기'는 뺐어요. 보내기 창은 `?new=review` 주소로 열려요.
  await page.goto(`${page.url()}?new=review`);
  await expect(page.getByRole("dialog", { name: "무엇을 검토받을까요?" })).toBeVisible();
});

test("제품 의견 작성은 명시적으로 선택할 때만 화면 주소를 메일 초안에 넣는다", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/r");
  await page.getByRole("link", { name: /연구 도구 사용 경험/ }).first().click();
  await page.getByRole("button", { name: "의견 보내기", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "마진에 의견 보내기" });
  await dialog.getByRole("textbox", { name: "의견" }).fill("미팅 카드 문구에 대해 의견을 남깁니다.");
  const draft = dialog.getByRole("link", { name: "메일 작성 열기" });
  const url = new URL(page.url());
  expect(decodeURIComponent((await draft.getAttribute("href"))!)).not.toContain(url.pathname);
  await dialog.getByText("화면 경로와 창 너비도 보내기").click();
  expect(decodeURIComponent((await draft.getAttribute("href"))!)).toContain(url.pathname);
  await dialog.getByRole("button", { name: "닫기", exact: true }).last().click();
  await expect(dialog).toBeHidden();
});

test("390px 다크 홈에서도 보내기 창이 화면 안에 열린다", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/r");
  await page.getByRole("link", { name: /연구 도구 사용 경험/ }).first().click();
  await expect(page).toHaveURL(/\/r\/[0-9a-f-]{36}$/);
  await expect(page.locator(".mh")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("link", { name: "교수님께 보내기", exact: true })).toHaveCount(0);
  const url = new URL(page.url());
  url.searchParams.set("new", "review");
  await page.goto(url.toString());
  await expect(page.getByRole("dialog", { name: "무엇을 검토받을까요?" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
