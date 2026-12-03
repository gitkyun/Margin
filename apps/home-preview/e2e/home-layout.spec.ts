import { expect, test } from "@playwright/test";

test("새 연구의 시작하기 항목은 카드 폭 안에서 문구를 읽을 수 있다", async ({
  page,
}) => {
  await page.goto("/r/new");
  const intro = page.getByRole("button", { name: "소개 건너뛰기" });
  const name = page.getByPlaceholder("예: 대학원생의 연구 도구 사용 경험");
  await expect(intro.or(name)).toBeVisible();
  if (await intro.isVisible()) await intro.click();
  await name.fill("배치 확인");
  await page.getByRole("button", { name: "건너뛰고 빈 연구로 시작" }).click();
  const list = page.locator(".rh-start-list");
  await expect(list).toBeVisible();
  for (const width of [360, 390, 768, 864, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const labelsFit = await list
      .locator(".rh-start-copy")
      .evaluateAll((labels) =>
        labels.every(
          (label) =>
            label.clientWidth > 0 && label.scrollWidth <= label.clientWidth + 1,
        ),
      );
    expect(labelsFit, width.toString()).toBe(true);
    const columns = await list.evaluate(
      (el) => getComputedStyle(el).gridTemplateColumns.split(" ").length,
    );
    if (width === 864) expect(columns).toBe(2);
    expect(columns, width.toString()).toBeGreaterThanOrEqual(1);
    expect(columns, width.toString()).toBeLessThanOrEqual(2);
  }
});

test("홈 탭은 공간이 부족할 때만 가로로 이동한다", async ({ page }) => {
  await page.goto("/r");
  await page
    .getByRole("link", { name: /연구 도구 사용 경험/ })
    .first()
    .click();
  const strip = page.locator(".hm-lists-head .margin-tabs-scroll");
  await expect(strip).toBeVisible();
  for (const width of [1440, 360]) {
    await page.setViewportSize({ width, height: 900 });
    const overflow = await strip.evaluate((el) => ({
      x: el.scrollWidth - el.clientWidth,
      y: el.scrollHeight - el.clientHeight,
    }));
    expect(overflow.y).toBe(0);
    if (width === 1440) expect(overflow.x).toBe(0);
    else expect(overflow.x).toBeGreaterThan(0);
    const last = strip.getByRole("tab").last();
    if (width === 360) {
      await strip.evaluate((el) => el.scrollTo({ left: el.scrollWidth }));
      const bounds = await strip.boundingBox();
      const tab = await last.boundingBox();
      expect(tab!.x + tab!.width).toBeLessThanOrEqual(
        bounds!.x + bounds!.width + 1,
      );
    }
  }
});

test("좁은 홈에서 End 키로 이동한 탭이 온전히 보인다", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await page.goto("/r");
  await page
    .getByRole("link", { name: /연구 도구 사용 경험/ })
    .first()
    .click();
  const strip = page.locator(".hm-lists-head .margin-tabs-scroll");
  await strip.getByRole("tab").first().focus();
  await page.keyboard.press("End");
  const last = strip.getByRole("tab").last();
  await expect(last).toBeFocused();
  await expect
    .poll(
      async () => {
        const bounds = await strip.boundingBox();
        const tab = await last.boundingBox();
        return tab!.x + tab!.width - bounds!.x - bounds!.width;
      },
      { timeout: 1000 },
    )
    .toBeLessThanOrEqual(1);
});

test("넓은 홈은 할 일 옆에 연구 흐름을 두고, 휴대폰은 다음 미팅과 할 일을 먼저 보여 준다", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/r");
  await page.getByRole("link", { name: /연구 도구 사용 경험/ }).first().click();
  const meeting = page.locator(".hm-meeting");
  const lists = page.locator(".hm-lists");
  const flow = page.locator(".hm-flow");
  await expect(flow).toBeVisible();
  expect((await flow.boundingBox())!.x).toBeGreaterThan((await lists.boundingBox())!.x);
  await page.setViewportSize({ width: 390, height: 844 });
  expect((await lists.boundingBox())!.y).toBeGreaterThan((await meeting.boundingBox())!.y);
  expect((await flow.boundingBox())!.y).toBeGreaterThan((await lists.boundingBox())!.y);
  // 12-02: 상단 '교수님께 보내기'는 뺐어요. 보내기 창은 `?new=review` 주소로 열려요.
  await page.goto(`${page.url()}?new=review`);
  await expect(page.getByRole("dialog", { name: "교수님께 보내기" })).toBeVisible();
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
  await expect(page.locator(".hm-home")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("link", { name: "교수님께 보내기", exact: true })).toHaveCount(0);
  const url = new URL(page.url());
  url.searchParams.set("new", "review");
  await page.goto(url.toString());
  await expect(page.getByRole("dialog", { name: "교수님께 보내기" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
