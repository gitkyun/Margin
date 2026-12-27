import { mkdirSync, readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import type { Editor } from "@tiptap/react";
import {
  HANDLED,
  mockServer,
  OWNER,
  RESEARCH_ID,
  signInAs,
  WORKSPACE,
} from "./support/supabase-mock";

const first = "Lee, J. (2024). Reading study. https://doi.org/10.1234/reading";
const second = "Kim, S. (2020). 글쓰기 연구.";
const third = "Park, M. (2023). Unknown study. https://doi.org/10.1234/unknown";
const lines = [
  "본문에서 세 결과를 인용했어요 (Lee, 2024; Kim, 2020; Choi, 2019).",
  "참고문헌",
  first,
  second,
  third,
];
const base = `/r/${RESEARCH_ID}`;
const doc = {
  id: "5e709fed-50b7-45ee-a772-1f0ed0fb4dbc",
  researchId: RESEARCH_ID,
  createdBy: OWNER.id,
  createdAt: "2026-12-01T00:00:00Z",
  updatedAt: "2026-12-01T00:00:00Z",
  type: "manuscript",
  title: "인용 검수 원고",
  revision: 1,
  visibility: "private",
  text: lines.join("\n\n"),
  content: {
    type: "doc",
    content: lines.map((text, index) => ({
      type: index === 1 ? "heading" : "paragraph",
      ...(index === 1 ? { attrs: { level: 2 } } : {}),
      content: [{ type: "text", text }],
    })),
  },
};
const panel = (page: Page) => page.locator("#margin-panel");
const rail = (page: Page) => page.getByRole("toolbar", { name: "옆 창 열기" });
const summary = (page: Page) =>
  page.getByRole("list", { name: "인용 점검 요약" });

async function setup(page: Page, initialDocument = doc) {
  await signInAs(page, OWNER);
  const server = await mockServer(page);
  const checks: unknown[] = [];
  let manuscript = initialDocument;
  server.rpc("rms_bootstrap", () => ({
    ...WORKSPACE,
    documents: [manuscript],
    citationChecks: checks,
  }));
  server.rpc("rms_save_record", (body) => {
    const request = body as { p_kind: string; p_value: unknown };
    if (request.p_kind === "citationChecks") checks.push(request.p_value);
    if (request.p_kind === "documents")
      manuscript = request.p_value as typeof doc;
    return request.p_value;
  });
  server.fn("scholar", async (body, route) => {
    const query = body as { action: string; input?: string; title?: string };
    if (query.action === "match")
      return {
        candidates: [
          {
            cslJson: {
              title: "글쓰기 연구",
              author: [{ family: "Kim", given: "S." }],
              issued: { "date-parts": [[2021]] },
            },
            source: "openalex",
            matches: { title: true, firstAuthor: true, year: false },
          },
        ],
      };
    if (query.input === "10.1234/unknown") {
      await route.fulfill({
        status: 404,
        contentType: "application/json",
        headers: { "access-control-allow-origin": "*" },
        body: JSON.stringify({ code: "not_found", error: "not found" }),
      });
      return HANDLED;
    }
    return {
      work: {
        doi: "10.1234/reading",
        source: "doi",
        cslJson: {
          title: "Reading study",
          author: [{ family: "Lee", given: "J." }],
          issued: { "date-parts": [[2024]] },
          DOI: "10.1234/reading",
        },
      },
    };
  });
  return server;
}

test("원고에서만 인용 탭을 열고 서지를 대조한 뒤 원문 선택과 이전 탭으로 돌아간다", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const server = await setup(page);
  await page.goto(`${base}/docs?panel=log`);
  const citations = rail(page).getByRole("button", {
    name: "인용",
    exact: true,
  });
  const log = rail(page).getByRole("button", {
    name: "결정",
    exact: true,
  });
  await expect(citations).toHaveCount(0);
  await expect(log).toHaveAttribute("aria-pressed", "true");
  await page.goto(`${base}/writing/${doc.id}`);
  await expect(page).toHaveURL(`${base}/docs/w/${doc.id}`);
  await expect(citations).toBeVisible();
  if ((await citations.getAttribute("aria-pressed")) === "false")
    await citations.click();
  await expect(
    panel(page).getByText("본문 인용 3개 · 참고문헌 3개"),
  ).toBeVisible();
  await panel(page).getByRole("button", { name: "서지 점검 시작" }).click();
  await expect(summary(page)).toContainText("서지 일치 1개");
  await expect(summary(page)).toContainText("참고문헌 정보 불일치 1개");
  await expect(summary(page)).toContainText("찾지 못함 1개");
  await expect(summary(page)).toContainText("짝 없는 본문 인용 1개");
  await expect(summary(page)).toContainText("인용되지 않은 참고문헌 1개");
  await expect(panel(page).getByText("2020 → 2021")).toBeVisible();
  // 글쓰기 화면의 옆 창은 처음부터 440이라, 결과가 나와도 원고를 더 좁히지 않습니다.
  await expect(page.locator(".ia-shell")).toHaveAttribute(
    "data-panel-mode",
    "default",
  );
  expect((await panel(page).boundingBox())?.width).toBe(440);
  await expect
    .poll(
      () =>
        server.calls.filter(
          ({ name, body }) =>
            name === "rms_save_record" &&
            (body as { p_kind: string }).p_kind === "citationChecks",
        ).length,
    )
    .toBe(3);
  expect(
    server.calls
      .filter(({ name }) => name === "scholar")
      .map(({ body }) => body),
  ).toEqual(
    expect.arrayContaining([
      { action: "resolve", input: "10.1234/reading" },
      {
        action: "match",
        title: "글쓰기 연구",
        authorFamily: "Kim",
        year: 2020,
      },
      { action: "resolve", input: "10.1234/unknown" },
    ]),
  );
  const row = panel(page)
    .locator(".citation-result")
    .filter({ hasText: "글쓰기 연구" });
  await row.getByRole("button", { name: "할 일로" }).click();
  const task = page.getByRole("dialog", { name: "할 일 추가" });
  await expect(task.getByRole("textbox", { name: "제목" })).toHaveValue(
    `인용 확인: ${second}`,
  );
  await task.getByRole("button", { name: "저장", exact: true }).click();
  await expect
    .poll(
      () =>
        server.calls.find(
          ({ name, body }) =>
            name === "rms_save_record" &&
            (body as { p_kind: string }).p_kind === "tasks",
        )?.body,
    )
    .toMatchObject({
      p_value: {
        documentId: doc.id,
        sourceQuote: second,
        sectionAnchor: "참고문헌",
      },
    });
  await row.getByRole("button", { name: "원고에서 보기" }).click();
  await expect
    .poll(() => page.evaluate(() => window.getSelection()?.toString()))
    .toBe(second);
  await page.keyboard.insertText(second.replace("2020", "2022"));
  await expect(row.getByText("원고가 바뀌어 다시 확인 필요")).toBeVisible();
  expect(server.count("scholar")).toBe(3);
  await expect
    .poll(() =>
      server.calls.some(
        ({ name, body }) =>
          name === "rms_save_record" &&
          (body as { p_kind: string }).p_kind === "documents",
      ),
    )
    .toBe(true);
  await page
    .locator(".ia-topbar")
    .getByRole("link", { name: "홈", exact: true })
    .click();
  await expect(citations).toHaveCount(0);
  await expect(log).toHaveAttribute("aria-pressed", "true");
});

test("390px 휴대폰 층에서 인용 탭과 결과를 열고 원고에서 해당 항목을 선택한다", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await setup(page);
  await page.goto(`${base}/docs/w/${doc.id}`);
  await page.locator(".ia-topbar").getByRole("button", { name: "옆 창 열기" }).click();
  await panel(page).getByRole("tab", { name: "인용", exact: true }).click();
  await expect(panel(page).locator(".citation-panel-head")).toBeHidden();
  await panel(page).getByRole("button", { name: "서지 점검 시작" }).click();
  await expect(summary(page)).toContainText("서지 일치 1개");
  await expect(summary(page)).toContainText("찾지 못함 1개");
  await expect(
    panel(page).getByRole("button", { name: "넓게 보기" }),
  ).toHaveCount(0);
  await panel(page)
    .locator(".citation-result")
    .filter({ hasText: second })
    .getByRole("button", { name: "원고에서 보기" })
    .click();
  await expect(panel(page)).toBeHidden();
  await expect
    .poll(() => page.evaluate(() => window.getSelection()?.toString()))
    .toBe(second);
});

test("실패한 참고문헌만 다시 점검하고 기존 판정을 유지한다", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const server = await setup(page);
  let attempts = 0;
  server.fn("scholar", async (body, route) => {
    const query = body as { action: string; input?: string };
    if (query.action === "match" && attempts++ === 0) {
      await route.fulfill({
        status: 429,
        contentType: "application/json",
        headers: { "access-control-allow-origin": "*" },
        body: JSON.stringify({ code: "rate_limited" }),
      });
      return HANDLED;
    }
    if (query.action === "match")
      return {
        candidates: [
          {
            cslJson: {
              title: "글쓰기 연구",
              author: [{ family: "Kim", given: "S." }],
              issued: { "date-parts": [[2020]] },
            },
            source: "openalex",
            matches: { title: true, firstAuthor: true, year: true },
          },
        ],
      };
    return query.input === "10.1234/unknown"
      ? {
          work: {
            doi: "10.1234/unknown",
            source: "doi",
            cslJson: { title: "A different study" },
          },
        }
      : {
          work: {
            doi: "10.1234/reading",
            source: "doi",
            cslJson: { title: "Reading study" },
          },
        };
  });
  await page.goto(`${base}/docs/w/${doc.id}`);
  const citations = rail(page).getByRole("button", {
    name: "인용",
    exact: true,
  });
  await expect(citations).toBeVisible();
  if ((await citations.getAttribute("aria-pressed")) === "false")
    await citations.click();
  await panel(page).getByRole("button", { name: "서지 점검 시작" }).click();
  const retry = panel(page).getByRole("button", { name: "실패한 항목만 다시 점검" });
  await expect(retry).toBeEnabled();
  await expect(summary(page)).toContainText("검증하지 못함 1개");
  await retry.click();
  await expect(summary(page)).not.toContainText("검증하지 못함");
  await expect(summary(page)).toContainText("서지 일치 2개");
  await expect(summary(page)).toContainText("참고문헌 정보 불일치 1개");
  await expect(panel(page).getByText("OpenAlex 기준")).toBeVisible();
  await expect(retry).toHaveCount(0);
  expect(server.count("scholar")).toBe(4);
});

/** 근거 대조에 쓰는 원문: 이 연구에 올린 PDF 자료(v1)와 그 파일 응답 */
async function readingSource(page: Page) {
  const pdfFile = readFileSync(
    new URL("../public/demo/research-sample.pdf", import.meta.url),
  );
  await page.route(
    (url) =>
      url.pathname === "/file" &&
      url.searchParams.get("path") === "synthetic/reading.pdf",
    (route) =>
      route.fulfill({
        status: route.request().method() === "OPTIONS" ? 204 : 200,
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-headers": "authorization",
          "access-control-allow-methods": "GET, OPTIONS",
        },
        contentType: "application/pdf",
        ...(route.request().method() === "OPTIONS"
          ? {}
          : { body: pdfFile }),
      }),
  );
  const stamp = "2026-12-01T00:00:00Z";
  const material = {
    id: "8b0c6c7e-7b51-4f0e-9d2a-6a1f6f0c1a11",
    researchId: RESEARCH_ID,
    createdBy: OWNER.id,
    createdAt: stamp,
    updatedAt: stamp,
    visibility: "private",
    title: "읽기 연구 원문",
    type: "reference",
    work: { doi: "10.1234/reading", cslJson: { title: "Reading study" } },
  };
  const version = {
    id: "2f7f2d36-5b9a-4c55-8c0e-1d7b0f7d2b22",
    researchId: RESEARCH_ID,
    createdBy: OWNER.id,
    createdAt: stamp,
    updatedAt: stamp,
    visibility: "private",
    materialId: material.id,
    number: 1,
    fileName: "reading.pdf",
    storagePath: "synthetic/reading.pdf",
    size: pdfFile.length,
    mimeType: "application/pdf",
  };
  return { material, version, stamp };
}

for (const phone of [false, true]) {
  test(
    phone
      ? "390px 다크에서 근거 PDF 시트를 열고 인용 결과로 돌아간다"
      : "1440px 라이트에서 원고와 근거 PDF를 나란히 열고 쪽·강조·읽던 위치를 유지한다",
    async ({ page }) => {
      await page.setViewportSize({
        width: phone ? 390 : 1440,
        height: phone ? 844 : 900,
      });
      await page.emulateMedia({
        colorScheme: phone ? "dark" : "light",
        reducedMotion: "reduce",
      });
      const server = await setup(page);
      server.account(OWNER);
      const { material, version, stamp } = await readingSource(page);
      const checks: { id: string }[] = [];
      const filler = Array.from(
        { length: 40 },
        (_, index) =>
          `원고 문단 ${index + 1}. 미팅에서 논의한 내용을 기록하고 다음 단계에 필요한 자료를 확인했어요.`,
      );
      server.rpc("rms_bootstrap", () => ({
        ...WORKSPACE,
        documents: [
          {
            ...doc,
            text: filler.join("\n\n") + "\n\n" + doc.text,
            content: {
              ...doc.content,
              content: [
                ...filler.map((text) => ({
                  type: "paragraph",
                  content: [{ type: "text", text }],
                })),
                ...doc.content.content,
              ],
            },
          },
        ],
        materials: [material],
        versions: [version],
        citationChecks: checks,
      }));
      server.rpc("rms_save_record", (body) => {
        const request = body as { p_kind: string; p_value: { id: string } };
        if (request.p_kind === "citationChecks") {
          const at = checks.findIndex(({ id }) => id === request.p_value.id);
          if (at >= 0) checks[at] = request.p_value;
          else checks.push(request.p_value);
        }
        return request.p_value;
      });
      const evidence =
        "How do graduate students revisit meeting feedback when preparing for their next supervision meeting?";
      const secondEvidence =
        "The comparison table now uses three named criteria.";
      const misplacedEvidence =
        "This is a classroom example, not an actual study.";
      server.fn("ai-assist", () => ({
        candidates: [],
        model: "gemini-4-hydrogen",
        createdAt: stamp,
        runId: "6a3c1b55-0f0e-4c3e-9a8e-2c6c8f1e3d33",
        support: {
          scope: "full",
          sentenceCount: 12,
          claims: [
            {
              claimId: "c1",
              verdict: "partial",
              subclaims: [
                {
                  text: "학생들이 원고를 수정했다",
                  status: "supported",
                  note: "",
                  evidence: [
                    { index: 4, page: 2, text: evidence },
                    { index: 5, page: 1, text: secondEvidence },
                    { index: 6, page: 1, text: misplacedEvidence },
                  ],
                },
                {
                  text: "세 결과",
                  status: "unsupported",
                  note: "원문에는 결과 개수가 나오지 않아요.",
                  evidence: [],
                },
              ],
            },
          ],
        },
      }));
      await page.goto(`${base}/docs/w/${doc.id}`);
      if (phone) {
        await page
          .locator(".ia-topbar")
          .getByRole("button", { name: "옆 창 열기" })
          .click();
        await panel(page)
          .getByRole("tab", { name: "인용", exact: true })
          .click();
      } else {
        const citations = rail(page).getByRole("button", {
          name: "인용",
          exact: true,
        });
        if ((await citations.getAttribute("aria-pressed")) === "false")
          await citations.click();
      }
      await panel(page).getByRole("button", { name: "서지 점검 시작" }).click();
      await expect(summary(page)).toContainText("서지 일치 1개");
      const reading = panel(page)
        .locator(".citation-result")
        .filter({ hasText: "Reading study" });
      await expect(
        reading.getByText("원문: 읽기 연구 원문 · PDF 버전 1"),
      ).toBeVisible();
      await expect(
        panel(page)
          .locator(".citation-result")
          .filter({ hasText: "글쓰기 연구" })
          .getByText("원문 미확보"),
      ).toBeVisible();
      await expect(
        panel(page)
          .locator(".citation-result")
          .filter({ hasText: "Unknown study" })
          .getByText("검증하지 못함 · 서지를 먼저 확인해 주세요."),
      ).toBeVisible();
      await reading
        .getByRole("button", { name: "근거 대조", exact: true })
        .click();
      await expect(reading.getByText("일부만 뒷받침함")).toBeVisible();
      await expect(
        reading.getByText("AI 판단 · 근거 3문장 · 원문 범위: 전문"),
      ).toBeVisible();
      await expect(reading.getByText(`“${evidence}”`)).toBeVisible();
      await expect(
        reading.getByText("원문에는 결과 개수가 나오지 않아요."),
      ).toBeVisible();
      const request = server.calls.find(
        ({ name, body }) => name === "ai-assist" && body,
      )?.body as {
        mode: string;
        versionId: string;
        sourceText: string;
        claims: { id: string; text: string }[];
        model: string;
      };
      expect(request).toMatchObject({
        mode: "citation_support",
        versionId: version.id,
        model: "gemini-4-hydrogen",
        claims: [{ id: "c1", text: lines[0] }],
      });
      expect(request.sourceText).toContain("[1쪽]");
      await expect
        .poll(() =>
          server.calls.some(
            ({ name, body }) =>
              name === "rms_save_record" &&
              (body as { p_value: { support?: { versionId: string } } }).p_value
                .support?.versionId === version.id,
          ),
        )
        .toBe(true);
      const main = page.locator("#main-content");
      const editor = main.locator(".tiptap");
      const readSelection = () =>
        editor.evaluate((element) => {
          const { from, to } = (element as HTMLElement & { editor: Editor })
            .editor.state.selection;
          return { from, to };
        });
      const openEvidence = (text: string) =>
        reading
          .locator(".citation-evidence")
          .filter({ hasText: text })
          .getByRole("button", {
            name: phone ? "원문 보기" : "원문에서 보기",
            exact: true,
          });

      if (!phone) {
        await editor.locator("p").nth(12).click();
        await page.keyboard.press("Shift+ArrowLeft");
        await main.evaluate((element) => {
          element.scrollTop = 600;
        });
      }
      const editorScroll = await main.evaluate((element) => element.scrollTop);
      const editorSelection = await readSelection();
      if (!phone) {
        expect(editorScroll).toBe(600);
        expect(editorSelection.to).toBeGreaterThan(editorSelection.from);
      }
      await openEvidence(evidence).click();
      const pdf = page.getByRole("dialog", { name: "원문 PDF" });
      const pageInput = pdf.getByRole("textbox", { name: "이동할 쪽" });
      await expect(page).toHaveURL(`${base}/docs/w/${doc.id}`);
      await expect(pdf).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute(
        "data-theme",
        phone ? "dark" : "light",
      );
      await expect(pdf).toHaveClass(
        phone ? /rms-evidence-sheet/ : /citation-pdf-split/,
      );
      await expect(pageInput).toHaveValue("2");
      await expect(
        pdf.locator('[data-page="2"] .pdf-passage-highlight').first(),
      ).toBeVisible();
      await expect(main).toHaveJSProperty("scrollTop", editorScroll);
      expect(await readSelection()).toEqual(editorSelection);
      await expect
        .poll(() =>
          page.evaluate(
            () =>
              document.documentElement.scrollWidth <=
              document.documentElement.clientWidth,
          ),
        )
        .toBe(true);
      await page.screenshot({
        path: `test-results/w-shots/${phone ? "evidence-sheet-390-dark" : "evidence-split-1440-light"}.png`,
      });

      if (phone) {
        await page.goBack();
        await expect(pdf).toHaveCount(0);
        await expect(openEvidence(evidence)).toBeVisible();
        await openEvidence(evidence).click();
        await pdf.getByRole("button", { name: "닫기", exact: true }).click();
        await expect(pdf).toHaveCount(0);
        await expect(openEvidence(evidence)).toBeFocused();
        await expect(main).toHaveJSProperty("scrollTop", editorScroll);
      } else {
        const handle = pdf.getByRole("separator");
        const initialWidth = await handle.getAttribute("aria-valuenow");
        await handle.focus();
        await page.keyboard.press("ArrowLeft");
        await expect(handle).not.toHaveAttribute(
          "aria-valuenow",
          initialWidth!,
        );
        await openEvidence(secondEvidence).click();
        await expect(pageInput).toHaveValue("1");
        await expect(
          pdf.locator('[data-page="1"] .pdf-passage-highlight').first(),
        ).toBeVisible();
        await pdf.getByRole("button", { name: "확대", exact: true }).click();
        await pdf
          .getByRole("button", { name: "다음 쪽", exact: true })
          .click();
        await expect(pageInput).toHaveValue("2");
        await pdf.getByRole("button", { name: "닫기", exact: true }).click();
        await expect(pdf).toHaveCount(0);
        await expect(main).toHaveJSProperty("scrollTop", editorScroll);
        expect(await readSelection()).toEqual(editorSelection);
        await openEvidence(secondEvidence).click();
        await expect(pageInput).toHaveValue("2");
        await expect(
          pdf.getByRole("button", { name: "배율 115%, 누르면 폭에 맞춰요" }),
        ).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(pdf).toHaveCount(0);
        await expect(openEvidence(secondEvidence)).toBeVisible();
        await openEvidence(misplacedEvidence).click();
        await expect(pageInput).toHaveValue("1");
        await expect(
          pdf.getByText("이 쪽에서 문장 위치를 찾지 못했어요."),
        ).toBeVisible();
        await expect(pdf.locator(".pdf-passage-highlight")).toHaveCount(0);
        await page
          .getByRole("button", { name: "화면 배치", exact: true })
          .click();
        await page.getByRole("menuitemradio", { name: "왼쪽" }).press("Enter");
        await expect
          .poll(async () => {
            const [panelBox, pdfBox, mainBox] = await Promise.all([
              panel(page).boundingBox(),
              pdf.boundingBox(),
              main.boundingBox(),
            ]);
            return (
              !!panelBox &&
              !!pdfBox &&
              !!mainBox &&
              panelBox.x < pdfBox.x &&
              pdfBox.x < mainBox.x
            );
          })
          .toBe(true);
        await page.setViewportSize({ width: 1024, height: 900 });
        await expect(pdf).toHaveClass(/rms-evidence-sheet/);
        await expect(pageInput).toHaveValue("1");
        const narrowScroll = await main.evaluate((element) => element.scrollTop);
        await pdf.getByRole("button", { name: "닫기", exact: true }).click();
        await expect(main).toHaveJSProperty("scrollTop", narrowScroll);
        await expect(pdf).toHaveCount(0);
      }
    },
  );
}

test("서지는 맞아도 원문과 다른 인용은 ‘확인 필요만’에 남고 요약에 센다 (DC-17)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const server = await setup(page);
  server.account(OWNER);
  const { material, version, stamp } = await readingSource(page);
  const checks: { id: string }[] = [];
  server.rpc("rms_bootstrap", () => ({
    ...WORKSPACE,
    documents: [doc],
    materials: [material],
    versions: [version],
    citationChecks: checks,
  }));
  server.rpc("rms_save_record", (body) => {
    const request = body as { p_kind: string; p_value: { id: string } };
    if (request.p_kind === "citationChecks") {
      const at = checks.findIndex(({ id }) => id === request.p_value.id);
      if (at >= 0) checks[at] = request.p_value;
      else checks.push(request.p_value);
    }
    return request.p_value;
  });
  server.fn("ai-assist", () => ({
    candidates: [],
    model: "gemini-4-hydrogen",
    createdAt: stamp,
    runId: "7d1e2f3a-4b5c-4d6e-8f70-819a2b3c4d5e",
    support: {
      scope: "full",
      sentenceCount: 12,
      claims: [
        {
          claimId: "c1",
          verdict: "contradicted",
          subclaims: [
            {
              text: "세 결과",
              status: "contradicted",
              note: "원문은 두 결과만 보고해요.",
              evidence: [],
            },
          ],
        },
      ],
    },
  }));
  await page.goto(`${base}/docs/w/${doc.id}`);
  const citations = rail(page).getByRole("button", {
    name: "인용",
    exact: true,
  });
  if ((await citations.getAttribute("aria-pressed")) === "false")
    await citations.click();
  await panel(page).getByRole("button", { name: "서지 점검 시작" }).click();
  await expect(summary(page)).toContainText("서지 일치 1개");
  const reading = panel(page)
    .locator(".citation-result")
    .filter({ hasText: "Reading study" });
  await reading.getByRole("button", { name: "근거 대조", exact: true }).click();
  await expect(reading.getByText("원문과 불일치")).toBeVisible();
  await expect(summary(page)).toContainText("원문과 불일치 1개");
  await panel(page).getByRole("radio", { name: "확인 필요만" }).click();
  await expect(reading).toBeVisible();
  await expect(reading.getByText("원문은 두 결과만 보고해요.")).toBeVisible();
  await expect(
    panel(page).getByText("확인이 필요한 항목이 없어요."),
  ).toHaveCount(0);
});

const uncitedClaim = "디지털 글쓰기 도구는 모든 대학원생의 초고 작성 시간을 40% 줄여요.";
const uncitedNote = "시간 단축 수치의 출처를 확인해 보세요.";
const uncitedDocument = {
  ...doc,
  text: [uncitedClaim, ...lines].join("\n\n"),
  content: {
    ...doc.content,
    content: [{ type: "paragraph", content: [{ type: "text", text: uncitedClaim }] }, ...doc.content.content],
  },
};

for (const theme of ["light", "dark"] as const) {
  test(`인용 없는 문장 점검 결과와 원고 연결을 저장한다 (${theme})`, async ({ page, baseURL }) => {
    const mobile = theme === "dark";
    await page.setViewportSize(mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 });
    await page.context().addCookies([{ name: "margin-theme", value: theme, url: baseURL! }]);
    const server = await setup(page, uncitedDocument);
    server.fn("ai-assist", (_body, route) => {
      if (route.request().method() === "GET") return { models: [] };
      return {
        uncited: {
          sentenceCount: 1, totalCount: 1, scope: "full",
          rows: [{ index: 1, text: uncitedClaim, reason: "statistic", note: uncitedNote }],
        },
        candidates: [], model: "gemini-4-hydrogen",
      };
    });

    const section = panel(page).getByRole("region", { name: "인용이 더 필요할 수 있는 문장" });
    async function openCitations() {
      if (mobile) {
        const tab = panel(page).getByRole("tab", { name: "인용", exact: true });
        const open = page.locator(".ia-topbar").getByRole("button", { name: "옆 창 열기" });
        // 새로 고친 직후에는 쌓아 둔 옆 창 층을 다시 열고 원고를 불러오는 중이라 단추 이름과 탭이 잠깐 바뀔 수 있어요.
        // 화면이 자리 잡을 때까지 짧게 다시 시도합니다.
        await expect(async () => {
          if (!(await tab.isVisible())) await open.click({ timeout: 2_000 });
          await expect(tab).toBeVisible({ timeout: 2_000 });
        }).toPass({ timeout: 20_000 });
        await tab.click();
      } else {
        const button = rail(page).getByRole("button", { name: "인용", exact: true });
        await expect(button).toBeVisible();
        if ((await button.getAttribute("aria-pressed")) === "false") await button.click();
      }
      await expect(section).toBeVisible();
    }
    await page.goto(`${base}/docs/w/${doc.id}`);
    await openCitations();
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await expect(section.getByText(/^문장 1개를 AI로 확인해요 · 이번 달 한도의 (1% 미만|최대 \d+%)$/)).toBeVisible();
    await section.getByRole("button", { name: "문장 찾기" }).click();
    await expect(section.getByText(uncitedClaim)).toBeVisible();
    await expect(section.getByText("AI 판단")).toBeVisible();
    await expect(section.getByText("수치와 통계")).toBeVisible();
    await expect(section.getByText(uncitedNote)).toBeVisible();
    await expect(section.getByRole("button", { name: "문장 찾기" })).toBeEnabled();
    await expect.poll(() => server.calls.find(({ name, body }) =>
      name === "rms_save_record" && (body as { p_kind?: string }).p_kind === "citationChecks",
    )?.body).toMatchObject({
      p_value: { documentId: doc.id, visibility: "private", uncited: { revision: 1 } },
    });

    await section.scrollIntoViewIfNeeded();
    expect(await section.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    mkdirSync("test-results/w-shots", { recursive: true });
    await page.screenshot({ path: `test-results/w-shots/uncited-${mobile ? 390 : 1440}-${theme}.png` });

    if (!mobile) {
      await section.getByRole("button", { name: "할 일로" }).click();
      const task = page.getByRole("dialog", { name: "할 일 추가" });
      await expect(task.getByRole("textbox", { name: "제목" })).toHaveValue(/^인용 확인: 디지털 글쓰기 도구/);
      await task.getByRole("button", { name: "저장", exact: true }).click();
      await expect.poll(() => server.calls.find(({ name, body }) =>
        name === "rms_save_record" && (body as { p_kind?: string }).p_kind === "tasks",
      )?.body).toMatchObject({ p_value: { documentId: doc.id, sourceQuote: uncitedClaim } });
      await expect(task).toBeHidden();
    }

    await page.reload();
    await openCitations();
    await expect(section.getByText(uncitedClaim)).toBeVisible();
    expect(server.calls.filter(({ name, body }) => name === "ai-assist" && body).map(({ body }) => body)).toEqual([{
      mode: "citation_uncited",
      researchId: RESEARCH_ID,
      clientRunId: expect.any(String),
      locale: "ko",
      sentences: [{ index: 1, text: uncitedClaim }],
      totalCount: 1,
    }]);
    await expect(panel(page).getByText("점검 대상 아님", { exact: true })).toHaveCount(0);
    await section.getByRole("button", { name: "원고에서 보기" }).click();
    await expect.poll(() => page.evaluate(() => window.getSelection()?.toString())).toBe(uncitedClaim);
    if (!mobile) {
      await page.keyboard.insertText("이 연구는 디지털 글쓰기 도구를 조사했어요.");
      await expect(section.getByText("원고가 바뀌어 다시 확인 필요")).toBeVisible();
      await expect(section.getByRole("button", { name: "할 일로" })).toBeDisabled();
    }
  });
}
