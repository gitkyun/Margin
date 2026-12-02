import { expect, test, type Page } from "@playwright/test";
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

async function setup(page: Page) {
  await signInAs(page, OWNER);
  const server = await mockServer(page);
  const checks: unknown[] = [];
  let manuscript = doc;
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
    name: "결정·질문",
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
  await expect(summary(page)).toContainText("인용되지 않은 목록 항목 1개");
  await expect(panel(page).getByText("2020 → 2021")).toBeVisible();
  await expect(page.locator(".ia-shell")).toHaveAttribute(
    "data-panel-mode",
    "wide",
  );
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
  const dock = page.locator(".ia-tabbar");
  await dock.getByRole("button", { name: "연구 도우미" }).click();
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
  const retry = panel(page).getByRole("button", { name: "실패한 항목만 다시" });
  await expect(retry).toBeEnabled();
  await expect(summary(page)).toContainText("검증하지 못함 1개");
  await retry.click();
  await expect(summary(page)).toContainText("검증하지 못함 0개");
  await expect(summary(page)).toContainText("서지 일치 2개");
  await expect(summary(page)).toContainText("참고문헌 정보 불일치 1개");
  await expect(panel(page).getByText("OpenAlex 기준")).toBeVisible();
  await expect(retry).toHaveCount(0);
  expect(server.count("scholar")).toBe(4);
});
