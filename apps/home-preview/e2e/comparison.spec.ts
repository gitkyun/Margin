import { mkdirSync, readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import {
  mockServer,
  OWNER,
  RESEARCH_ID,
  signInAs,
  WORKSPACE,
} from "./support/supabase-mock";

// 선행연구 비교표(기획서 5.D·6.4, 7단계). 논문 한 편 = AI 실행 한 번, 고친 칸은 다시 채워도 그대로.
const stamp = "2026-12-01T00:00:00Z";
const pdfFile = readFileSync(new URL("../public/demo/research-sample.pdf", import.meta.url));
const material = (id: string, title: string) => ({
  id,
  researchId: RESEARCH_ID,
  createdBy: OWNER.id,
  createdAt: stamp,
  updatedAt: stamp,
  visibility: "private",
  title,
  type: "reference",
  work: { cslJson: { title } },
});
const withPdf = material("8b0c6c7e-7b51-4f0e-9d2a-6a1f6f0c1a21", "Feedback uptake in supervision");
const withPdf2 = material("8b0c6c7e-7b51-4f0e-9d2a-6a1f6f0c1a22", "Writing groups for graduate students");
const noPdf = material("8b0c6c7e-7b51-4f0e-9d2a-6a1f6f0c1a23", "Abstract only study");
const version = (id: string, materialId: string) => ({
  id,
  researchId: RESEARCH_ID,
  createdBy: OWNER.id,
  createdAt: stamp,
  updatedAt: stamp,
  visibility: "private",
  materialId,
  number: 1,
  fileName: "paper.pdf",
  storagePath: "synthetic/paper.pdf",
  size: pdfFile.length,
  mimeType: "application/pdf",
});

async function setup(page: Page, width: number, theme: "light" | "dark") {
  await page.setViewportSize({ width, height: 900 });
  await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
  await signInAs(page, OWNER);
  const server = await mockServer(page);
  server.account(OWNER);
  await page.route(
    (url) => url.pathname === "/file" && url.searchParams.get("path") === "synthetic/paper.pdf",
    (route) =>
      route.fulfill({
        status: route.request().method() === "OPTIONS" ? 204 : 200,
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-headers": "authorization",
          "access-control-allow-methods": "GET, OPTIONS",
        },
        contentType: "application/pdf",
        ...(route.request().method() === "OPTIONS" ? {} : { body: pdfFile }),
      }),
  );
  const comparisons: { id: string }[] = [];
  const documents: unknown[] = [];
  server.rpc("rms_bootstrap", () => ({
    ...WORKSPACE,
    materials: [withPdf, withPdf2, noPdf],
    versions: [
      version("2f7f2d36-5b9a-4c55-8c0e-1d7b0f7d2b31", withPdf.id),
      version("2f7f2d36-5b9a-4c55-8c0e-1d7b0f7d2b32", withPdf2.id),
    ],
    comparisons,
    documents,
  }));
  server.rpc("rms_save_record", (body) => {
    const request = body as { p_kind: string; p_value: { id: string } };
    if (request.p_kind === "comparisons") {
      const at = comparisons.findIndex(({ id }) => id === request.p_value.id);
      if (at >= 0) comparisons[at] = request.p_value;
      else comparisons.push(request.p_value);
    }
    if (request.p_kind === "documents") documents.push(request.p_value);
    return request.p_value;
  });
  let call = 0;
  server.fn("ai-assist", () => {
    call++;
    return {
      candidates: [],
      model: "gemini-4-hydrogen",
      createdAt: stamp,
      runId: `6a3c1b55-0f0e-4c3e-9a8e-2c6c8f1e3d4${call}`,
      compare: {
        scope: "full",
        sentenceCount: 30,
        cells: [
          { columnId: "k3", status: "found", value: `설문과 면담 (${call})`, evidence: [{ index: 4, page: 2, text: "We surveyed 214 graduate students." }] },
          { columnId: "k5", status: "found", value: "214명", evidence: [{ index: 4, page: 2, text: "We surveyed 214 graduate students." }] },
          { columnId: "k8", status: "found", value: "같은 대상, 다른 방법", evidence: [] },
        ],
      },
    };
  });
  return { server, comparisons, documents };
}

for (const [width, theme] of [
  [1440, "light"],
  [390, "dark"],
] as const) {
  test(`논문을 골라 비교표를 만들고 칸을 채운다 (${width} ${theme})`, async ({ page }) => {
    const { server, comparisons, documents } = await setup(page, width, theme);
    await page.goto(`/r/${RESEARCH_ID}/docs?panel=materials`);
    const panel = page.locator(".materials-panel");
    await expect(panel.getByRole("radio", { name: "자료", exact: true })).toBeVisible();
    await panel.getByRole("button", { name: "자료 추가" }).click();
    await page.getByRole("menuitemradio", { name: "선행연구 비교표" }).click();
    await expect(page.getByRole("menu")).toBeHidden();
    await panel.getByRole("button", { name: "새 비교표" }).click();
    const create = panel.getByRole("button", { name: "비교표 만들기" });
    await expect(create).toBeDisabled();
    for (const title of [withPdf.title, withPdf2.title, noPdf.title])
      await panel.locator(".compare-pick-row").filter({ hasText: title }).getByRole("checkbox").click();
    await expect(panel.locator(".compare-pick-row").filter({ hasText: noPdf.title })).toContainText("원문 미확보");
    await create.click();
    const table = panel.getByRole("region", { name: "비교표" });
    await expect(table).toBeVisible();
    await expect(table.locator("tbody tr")).toHaveCount(3);
    await expect(table.locator("tbody tr").nth(2)).toContainText("원문 미확보");
    // 원문이 있는 2편만 실행합니다.
    await panel.getByRole("button", { name: "칸 채우기 · 2편" }).click();
    await expect(panel.getByRole("button", { name: "모두 채웠어요" })).toBeDisabled();
    const calls = () => server.calls.filter(({ name, body }) => name === "ai-assist" && body);
    expect(calls()).toHaveLength(2);
    expect((calls()[0].body as { mode: string; columns: unknown[] }).mode).toBe("compare_extract");
    expect((calls()[0].body as { columns: unknown[] }).columns).toHaveLength(8);
    await expect(table.locator("tbody tr").first()).toContainText("214명");

    // 칸 상세: 근거 문장과 원문 쪽 링크, 직접 고치기
    await table.locator("tbody tr").first().locator("td").nth(2).getByRole("button").click();
    const detail = panel.getByRole("region", { name: "칸 상세" });
    await expect(detail).toContainText("We surveyed 214 graduate students.");
    await expect(detail.getByRole("link", { name: "원문 2쪽에서 보기" })).toHaveAttribute("href", /page=2/);
    await detail.getByRole("button", { name: "직접 고치기" }).click();
    await detail.getByRole("textbox", { name: "칸 내용" }).fill("설문 214명, 면담 12명");
    await detail.getByRole("button", { name: "저장" }).click();
    await expect(detail).toContainText("직접 고침");

    mkdirSync("test-results/w-shots", { recursive: true });
    await page.screenshot({ path: `test-results/w-shots/comparison-${width}-${theme}.png`, animations: "disabled" });
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)).toBe(false);

    // 열을 더하면 다시 채우되, 고친 칸은 그대로 둡니다.
    await panel.getByRole("button", { name: "비교표 메뉴" }).click();
    await page.getByRole("menuitemradio", { name: "열 추가" }).click();
    const dialog = page.getByRole("dialog", { name: "열 추가" });
    await dialog.getByRole("textbox", { name: /열 이름/ }).fill("이론적 틀");
    await dialog.getByRole("button", { name: "저장" }).click();
    await panel.getByRole("button", { name: "칸 채우기 · 2편" }).click();
    await expect(panel.getByRole("button", { name: "모두 채웠어요" })).toBeDisabled();
    expect(calls()).toHaveLength(4);
    await expect(table.locator("tbody tr").first()).toContainText("설문 214명, 면담 12명");
    const saved = comparisons.at(-1) as { rows: { cells: Record<string, { state: string }> }[] };
    expect(saved.rows[0].cells.k3.state).toBe("edited");

    // 내보내기와 글로 저장
    await panel.getByRole("button", { name: "비교표 메뉴" }).click();
    const download = page.waitForEvent("download");
    await page.getByRole("menuitemradio", { name: "CSV 내려받기" }).click();
    const file = await download;
    expect(file.suggestedFilename()).toMatch(/\.csv$/);
    await panel.getByRole("button", { name: "비교표 메뉴" }).click();
    await page.getByRole("menuitemradio", { name: "글로 저장" }).click();
    await expect.poll(() => documents.length).toBe(1);
    expect(JSON.stringify(documents[0])).toContain('"type":"table"');
  });
}
