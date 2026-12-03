import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import type { Material } from "../src/lib/domain";
import {
  HANDLED,
  mockServer,
  OWNER,
  RESEARCH_ID,
  signInAs,
  WORKSPACE,
} from "./support/supabase-mock";

const title = "Research supervision and student feedback";
const doi = "10.1234/supervision";
const cslJson = {
  title,
  DOI: doi,
  type: "article-journal",
  author: [{ given: "Jane", family: "Smith" }],
  issued: { "date-parts": [[2024]] },
  "container-title": "Example Journal",
};
const work = {
  title,
  doi,
  cslJson,
  authors: cslJson.author,
  year: 2024,
  journal: cslJson["container-title"],
};

async function openMaterials(page: Page, initial: Material[] = []) {
  await signInAs(page, OWNER);
  const server = await mockServer(page);
  const materials = [...initial];
  server.rpc("rms_bootstrap", () => ({
    ...WORKSPACE,
    researches: WORKSPACE.researches.map((research) => ({
      ...research,
      citationStyle: "apa7",
    })),
    materials,
  }));
  server.rpc("rms_save_record", (body) => {
    const { p_kind, p_value } = body as { p_kind: string; p_value: Material };
    expect(p_kind).toBe("materials");
    const value = { ...p_value, createdBy: OWNER.id };
    const index = materials.findIndex(({ id }) => id === value.id);
    if (index < 0) materials.push(value);
    else materials[index] = value;
    return value;
  });
  await page.goto(`/r/${RESEARCH_ID}/docs?panel=materials`);
  const panel = page.locator(".materials-panel");
  await expect(
    panel.getByRole("radio", { name: "자료", exact: true }),
  ).toBeVisible();
  return { server, panel, materials };
}

test("학술 검색에 한글을 입력하면 안내하고 서버를 호출하지 않는다", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { server, panel } = await openMaterials(page);
  server.fn("scholar", () => ({ works: [], cached: false }));
  await panel.getByRole("radio", { name: "논문 찾기" }).click();

  const input = panel.getByRole("searchbox", { name: "논문 검색어" });
  const search = panel.getByRole("button", { name: "검색", exact: true });
  await input.fill("박사과정 지도 피드백");
  await search.click();
  const notice = panel.getByRole("alert").filter({ hasText: "영어 검색어만 지원해요" });
  await expect(notice).toBeVisible();
  expect(server.count("scholar")).toBe(0);

  const channel = panel.getByRole("combobox", { name: /검색 방식/ });
  await channel.click();
  await page.getByRole("option", { name: "웹", exact: true }).click();
  await expect(notice).toBeHidden();
  await expect(panel.getByRole("searchbox", { name: "웹 검색어" })).toHaveValue(
    "박사과정 지도 피드백",
  );
  await expect(
    panel.getByRole("button", { name: "연구 도우미에게 웹 검색으로 묻기" }),
  ).toBeEnabled();
  await channel.click();
  await page.getByRole("option", { name: "학술", exact: true }).click();

  await input.fill("doctoral supervision feedback");
  await expect(notice).toBeHidden();
  await input.press("Enter");
  await expect(panel.getByText("검색 결과가 없어요.")).toBeVisible();
  expect(server.count("scholar")).toBe(1);
});

test("논문 검색 결과를 비공개 자료로 저장하고 기존 자료를 연다", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { server, panel, materials } = await openMaterials(page);
  server.fn("scholar", () => ({ works: [work], cached: false }));
  await panel.getByRole("radio", { name: "논문 찾기" }).click();
  const back = panel.getByRole("button", { name: "뒤로", exact: true });
  await expect(back).toHaveCount(0);
  const channel = panel.getByRole("combobox", { name: /검색 방식/ });
  await channel.click();
  await page.getByRole("option", { name: "웹", exact: true }).click();
  await expect(
    panel.getByRole("searchbox", { name: "웹 검색어" }),
  ).toBeVisible();
  await channel.click();
  await page.getByRole("option", { name: "학술", exact: true }).click();
  const filters = panel.getByRole("button", { name: /^필터/ });
  await expect(filters).toHaveAttribute("aria-expanded", "false");
  await filters.click();
  await panel.getByRole("spinbutton", { name: "시작 연도" }).fill("2010");
  await expect(filters).toHaveText("필터 1개");
  await filters.click();
  await expect(filters).toHaveAttribute("aria-expanded", "false");
  await panel
    .getByRole("searchbox", { name: "논문 검색어" })
    .fill("research supervision");
  await panel.getByRole("button", { name: "검색", exact: true }).click();
  await expect(panel.getByRole("button", { name: title })).toBeVisible();
  await expect(page.locator(".ia-shell")).toHaveAttribute(
    "data-panel-mode",
    "wide",
  );
  await panel.getByRole("button", { name: title }).click();
  await expect(panel.getByRole("heading", { name: title })).toBeVisible();
  await back.click();
  await expect(back).toHaveCount(0);
  await panel.getByRole("button", { name: "자료에 저장" }).click();
  await expect(panel.getByText("저장됨", { exact: true })).toBeVisible();
  expect(materials).toHaveLength(1);
  expect(materials[0]).toMatchObject({
    type: "reference",
    visibility: "private",
    work: { doi },
  });
  expect(
    server.calls.find((call) => call.name === "scholar")?.body,
  ).toMatchObject({
    action: "search",
    query: "research supervision",
    confirmed: true,
    fromYear: 2010,
  });
  await panel.getByRole("button", { name: "자료에서 보기" }).click();
  await expect(
    panel.locator(".materials-peek").getByRole("heading", { name: title }),
  ).toBeVisible();
});

test("DOI 서지를 미리 보고 저장한 다음 APA7 목록과 BibTeX 파일을 만든다", async ({
  page,
}) => {
  const { server, panel, materials } = await openMaterials(page);
  const input = `https://doi.org/${doi}`;
  server.fn("scholar", () => ({
    work: {
      ...work,
      cacheDoi: doi,
      verifiedAt: "2026-12-03T00:00:00Z",
      source: "crossref",
    },
  }));
  await panel.getByRole("button", { name: "DOI로 추가" }).click();
  await panel.getByRole("textbox", { name: "DOI 또는 주소" }).fill(input);
  await panel.getByRole("button", { name: "서지 조회" }).click();
  await expect(
    panel.getByRole("heading", { name: "서지 미리보기" }),
  ).toBeVisible();
  await expect(panel.getByText("Crossref 기준")).toBeVisible();
  expect(materials).toHaveLength(0);
  expect(server.calls.find((call) => call.name === "scholar")?.body).toEqual({
    action: "resolve",
    input,
  });
  await panel.getByRole("button", { name: "자료에 저장" }).click();
  await expect(panel.getByText("저장됨", { exact: true })).toBeVisible();
  await panel.getByRole("button", { name: "뒤로", exact: true }).click();
  await panel
    .getByRole("button", { name: "참고문헌 목록", exact: true })
    .click();
  await expect(panel.getByText("APA7")).toBeVisible();
  await expect(
    panel.getByRole("listitem").filter({ hasText: /Smith, J\. \(2024\)/ }),
  ).toBeVisible();
  const ready = page.waitForEvent("download");
  await panel.getByRole("button", { name: "BibTeX 내려받기" }).click();
  const download = await ready;
  expect(download.suggestedFilename()).toBe("references.bib");
  expect(await readFile((await download.path())!, "utf8")).toContain(doi);
  expect(server.count("scholar")).toBe(1);
});

test("BibTeX 가져오기에서 이미 있는 문헌 한 건을 건너뛴다", async ({
  page,
}) => {
  const initial: Material = {
    id: "3e709fed-50b7-45ee-a772-1f0ed0fb4dbc",
    researchId: RESEARCH_ID,
    createdAt: "2026-11-11T05:52:26.702Z",
    updatedAt: "2026-11-11T05:52:26.702Z",
    createdBy: OWNER.id,
    type: "reference",
    title,
    work: { doi, cslJson },
    visibility: "private",
  };
  const { server, panel, materials } = await openMaterials(page, [initial]);
  await panel.getByRole("button", { name: "참고문헌 가져오기" }).click();
  await panel.locator('input[accept=".bib,.ris"]').setInputFiles({
    name: "example.bib",
    mimeType: "application/x-bibtex",
    buffer: Buffer.from(`@article{existing, title={Duplicate}, doi={${doi}}}
      @article{new, title={A new paper}, author={Else, Emily}, year={2025}}`),
  });
  await expect(panel.getByText("새 1개 · 이미 있음 1개")).toBeVisible();
  await panel.getByRole("button", { name: "나만 보기로 가져오기" }).click();
  await expect(panel.getByText("참고문헌 1개를 가져왔어요.")).toBeVisible();
  expect(server.count("rms_save_record")).toBe(1);
  expect(materials.map(({ title }) => title)).toEqual([title, "A new paper"]);
  expect(materials[1].visibility).toBe("private");
});

test("학술 검색 한도를 넘으면 한국 시간 자정까지 남은 시간을 보여 준다", async ({
  page,
}) => {
  const { server, panel } = await openMaterials(page);
  server.fn("scholar", async (_body, route) => {
    await route.fulfill({
      status: 429,
      headers: { "access-control-allow-origin": "*" },
      json: { code: "limit_exceeded", error: "quota" },
    });
    return HANDLED;
  });
  await panel.getByRole("radio", { name: "논문 찾기" }).click();
  await panel
    .getByRole("searchbox", { name: "논문 검색어" })
    .fill("quota query");
  await panel.getByRole("button", { name: "검색", exact: true }).click();
  await expect(panel.getByRole("alert")).toContainText(
    "오늘의 논문 검색 30회를 모두 사용했어요.",
  );
  await expect(panel.getByRole("alert")).toContainText(
    /한국 시간 자정에 다시 검색할 수 있어요\. \d+분 남았어요\./,
  );
});

test("390px에서 세그먼트와 긴 제목의 결과 카드가 자료 창 안에 들어온다", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { server, panel } = await openMaterials(page);
  const longTitle = "Supervision, feedback and professional development "
    .repeat(10)
    .trim();
  server.fn("scholar", () => ({
    works: [{ ...work, title: longTitle }],
    cached: false,
  }));
  await panel.getByRole("radio", { name: "논문 찾기" }).click();
  await panel
    .getByRole("searchbox", { name: "논문 검색어" })
    .fill("supervision");
  await panel.getByRole("button", { name: "검색", exact: true }).click();
  const card = panel.getByRole("article");
  await expect(card).toBeVisible();
  for (const element of [
    panel,
    ...(await panel.getByRole("radiogroup").all()),
    card,
  ]) {
    await expect
      .poll(() =>
        element.evaluate((node) => node.scrollWidth - node.clientWidth),
      )
      .toBeLessThanOrEqual(1);
    const box = (await element.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(391);
  }
  const heading = card.getByRole("button", { name: longTitle });
  await expect(heading).toHaveCSS("-webkit-line-clamp", "2");
});

test("참고문헌 PDF의 첫 쪽에서 DOI를 찾지 못하면 제목을 확인하고 후보를 선택해 붙인다", async ({
  page,
}) => {
  const pdf = await readFile(
    new URL("../public/demo/research-sample.pdf", import.meta.url),
  );
  const initial: Material = {
    id: "3e709fed-50b7-45ee-a772-1f0ed0fb4dbc",
    researchId: RESEARCH_ID,
    createdAt: "2026-11-11T05:52:26.702Z",
    updatedAt: "2026-11-11T05:52:26.702Z",
    createdBy: OWNER.id,
    type: "reference",
    title: "PDF reference title",
    visibility: "private",
  };
  const { server, materials } = await openMaterials(page, [initial]);
  server.rpc("rms_bootstrap", () => ({
    ...WORKSPACE,
    materials,
    versions: [
      {
        ...initial,
        id: "pdf-version-1",
        materialId: initial.id,
        number: 1,
        fileName: "paper.pdf",
        storagePath: "synthetic/paper.pdf",
        size: pdf.length,
        mimeType: "application/pdf",
      },
    ],
  }));
  server.fn("scholar", () => ({
    candidates: [
      { cslJson, matches: { title: false, firstAuthor: null, year: null } },
    ],
  }));
  await page.route(
    (url) =>
      url.pathname === "/file" &&
      url.searchParams.get("path") === "synthetic/paper.pdf",
    async (route) => {
      const preflight = route.request().method() === "OPTIONS";
      await route.fulfill({
        status: preflight ? 204 : 200,
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-headers": "authorization",
          "access-control-allow-methods": "GET, OPTIONS",
        },
        contentType: "application/pdf",
        ...(preflight ? {} : { body: pdf }),
      });
    },
  );
  await page.goto(`/r/${RESEARCH_ID}/docs/m/${initial.id}`);
  await page.getByRole("button", { name: "서지 정보 찾기" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("textbox", { name: "논문 제목" })).toHaveValue(
    initial.title,
  );
  expect(server.count("scholar")).toBe(0);
  await dialog.getByRole("button", { name: "서지 조회" }).click();
  await dialog.getByRole("button", { name: "이 서지 정보 선택" }).click();
  await expect(
    dialog.getByRole("heading", { name: "서지 미리보기" }),
  ).toBeVisible();
  expect(materials[0].work).toBeUndefined();
  await dialog.getByRole("button", { name: "서지 정보 붙이기" }).click();
  await expect(dialog).toBeHidden();
  expect(server.calls.find(({ name }) => name === "scholar")?.body).toEqual({
    action: "match",
    title: initial.title,
  });
  expect(materials).toHaveLength(1);
  expect(materials[0]).toMatchObject({
    id: initial.id,
    title: initial.title,
    work: { doi },
  });
});
