import { mkdirSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import {
  mockServer,
  OWNER,
  RESEARCH_ID,
  signInAs,
  WORKSPACE,
} from "./support/supabase-mock";

// 교수님께 보내기 → 인용 점검 요약 함께 보내기(기획서 5.C·6.6 시나리오 5). 기본은 꺼짐.
const base = `/r/${RESEARCH_ID}`;
const doc = {
  id: "6e709fed-50b7-45ee-a772-1f0ed0fb4dbc",
  researchId: RESEARCH_ID,
  createdBy: OWNER.id,
  createdAt: "2026-12-01T00:00:00Z",
  updatedAt: "2026-12-01T00:00:00Z",
  type: "manuscript",
  title: "2장 선행연구 원고",
  revision: 1,
  visibility: "private",
  text: "",
  content: { type: "doc", content: [] },
};
const check = (index: number, entryText: string, verdict: string) => ({
  id: `7e709fed-50b7-45ee-a772-1f0ed0fb4db${index}`,
  researchId: RESEARCH_ID,
  createdBy: OWNER.id,
  createdAt: "2026-12-03T01:00:00Z",
  updatedAt: "2026-12-03T01:00:00Z",
  visibility: "private",
  documentId: doc.id,
  versionId: null,
  entryText,
  entryHash: `hash-${index}`,
  entryIndex: index,
  bib: { verdict, fields: [] },
  checkedAt: "2026-12-03T01:00:00.000Z",
});
const checks = [
  check(0, "Lee, J. (2024). Reading study.", "match"),
  check(1, "Kim, S. (2020). Missing study.", "not-found"),
  check(2, "Park, M. (2023). Year differs.", "mismatch"),
];

async function open(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  await signInAs(page, OWNER);
  const server = await mockServer(page);
  const created: unknown[] = [];
  server.rpc("rms_bootstrap", () => ({
    ...WORKSPACE,
    documents: [doc],
    citationChecks: checks,
  }));
  server.rpc("rms_validate_reviewer", () => null);
  server.rpc("rms_create_review", (body) => {
    created.push((body as { p_input: unknown }).p_input);
    return { ...WORKSPACE.reviews[0], id: WORKSPACE.reviews[0].id };
  });
  await page.goto(`${base}/reviews?new=1`);
  await page.getByRole("button", {name: /수정 결과.*(지난 의견|요청에 담겼어요)/}).click();
  const dialog = page.getByRole("dialog", { name: "교수님께 보내기" });
  await dialog.getByRole("textbox", { name: "검토 요청 제목" }).fill("비교표 검토");
  // 검토할 교수는 지난 요청의 교수로 미리 골라져 있어요.
  await dialog
    .locator(".review-pick-row")
    .filter({ hasText: "선행연구 비교표 보완" })
    .getByRole("checkbox")
    .click();
  await dialog.getByRole("button", { name: /공유할 내용 확인/ }).click();
  return { created, preview: page.getByRole("dialog", { name: "공유할 내용 확인" }) };
}

test("인용 점검 요약은 켜지 않으면 보내지 않는다", async ({ page }) => {
  const { created, preview } = await open(page, 1440);
  await expect(preview.locator("dl dd").last()).not.toContainText("인용 점검 요약");
  await expect(
    preview.getByRole("checkbox", { name: /인용 점검 요약 함께 보내기/ }),
  ).not.toBeChecked();
  await preview.getByRole("button", { name: /검토 링크 만들기/ }).click();
  await expect.poll(() => created.length).toBe(1);
  expect((created[0] as Record<string, unknown>).citationSummary).toBeUndefined();
});

for (const [width, theme] of [
  [1440, "light"],
  [390, "dark"],
] as const) {
  test(`켜면 요약 숫자와 고른 항목만 보낸다 (${width} ${theme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    const { created, preview } = await open(page, width);
    await preview
      .getByRole("checkbox", { name: /인용 점검 요약 함께 보내기/ })
      .click();
    await expect(preview.locator("dl dd").last()).toContainText("인용 점검 요약");
    // 일치한 항목은 고를 수 없고, 확인이 필요한 항목만 목록에 나옵니다.
    await expect(preview.locator(".review-pick-row").filter({ hasText: "Reading study" })).toHaveCount(0);
    await preview
      .locator(".review-pick-row")
      .filter({ hasText: "Missing study" })
      .getByRole("checkbox")
      .click();
    const block = preview.locator(".review-citation-share");
    await expect(block).toContainText("인용 점검 요약 · 2장 선행연구 원고");
    await expect(block.getByRole("list", { name: "점검 결과 수" })).toContainText("찾지 못함 1개");
    await expect(block.locator("ol > li")).toHaveCount(1);
    mkdirSync("test-results/w-shots", { recursive: true });
    await block.scrollIntoViewIfNeeded();
    await page.screenshot({
      path: `test-results/w-shots/review-citation-share-${width}-${theme}.png`,
      animations: "disabled",
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1),
    ).toBe(false);
    await preview.getByRole("button", { name: /검토 링크 만들기/ }).click();
    await expect.poll(() => created.length).toBe(1);
    expect((created[0] as Record<string, unknown>).citationSummary).toEqual({
      documentTitle: "2장 선행연구 원고",
      checkedAt: "2026-12-03T01:00:00.000Z",
      counts: { match: 1, mismatch: 1, "not-found": 1, excluded: 0, unverified: 0 },
      rows: [{ entry: "Kim, S. (2020). Missing study.", verdict: "not-found" }],
    });
  });
}
