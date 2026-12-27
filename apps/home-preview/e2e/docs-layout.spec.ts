import { expect, test } from "@playwright/test";

test("제목이 긴 비공개 글도 자물쇠가 카드 안에 보인다", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await page.goto("/r");
  await page
    .getByRole("link", { name: /연구 도구 사용 경험/ })
    .first()
    .click();
  const docsUrl = page.url() + "/docs";
  const title = "연구도구의장기적인사용경험에서관찰한행동변화".repeat(9);
  await page.goto(docsUrl + "?new=1");
  const dialog = page.getByRole("dialog", { name: "새 글" });
  await dialog.getByPlaceholder("예: 연구 방법 초안").fill(title);
  await dialog.getByRole("button", { name: "만들기", exact: true }).click();
  await page.waitForURL("**/docs/w/*");
  await page.goto(docsUrl + "?kind=writing");
  const row = page.getByRole("link", { name: new RegExp(title) });
  const lock = row.locator(".doc-cover-mark[data-lock]");
  await expect(lock).toBeVisible();
  const fullyInside = await lock.evaluate((el) => {
    const icon = el.getBoundingClientRect();
    const link = el.closest("a")!.getBoundingClientRect();
    return icon.left >= link.left - 1 && icon.right <= link.right + 1;
  });
  expect(fullyInside).toBe(true);
});

test("패딩에서 새 부품과 라이브러리를 키워드로 찾고 좁은 다크 미리보기를 연다", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto("/design-system.html#/components/button");

  for (const [keyword, heading] of [
    ["Kokonut UI", "AI Prompt"],
    ["DateTimeField", "Date Field"],
    ["ProgressStepIndicator", "Montage에서 그대로 쓰는 부품"],
    ["react-dropzone", "외부 라이브러리"],
  ]) {
    await page.keyboard.press("Control+k");
    const search = page.getByRole("dialog", { name: "문서 찾기" });
    await search.getByRole("textbox").fill(keyword);
    await search.getByRole("button", { name: new RegExp(heading) }).first().click();
    await expect(page.getByRole("heading", { name: heading, exact: true })).toBeVisible();
  }

  const main = page.getByRole("main");
  await main.getByRole("button", { name: "다크", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await main.getByRole("button", { name: "좁은 폭 · 360px" }).click();
  await expect(main.locator(".dsx-catalog-specimen")).toHaveAttribute("data-narrow", "true");
  await expect(main.getByRole("cell", { name: "react-dropzone" })).toBeVisible();
  // 스크롤바 폭은 운영체제마다 달라서 폭 숫자 대신 가로 넘침이 없는지 봅니다.
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    ),
  ).toBe(true);
  expect(errors).toEqual([]);
});
