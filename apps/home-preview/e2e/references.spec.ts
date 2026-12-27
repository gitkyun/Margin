import { mkdir, readFile } from "node:fs/promises";
import { expect, test, type Locator, type Page } from "@playwright/test";
import type { Material, MaterialVersion } from "../src/lib/domain";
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

// 자료 추가·목록 진입은 옆 창 머리의 + 메뉴에 모여 있습니다(12-03 재디자인).
async function addMenu(page: Page, panel: Locator, item: string) {
  await panel.getByRole("button", { name: "자료 추가" }).click();
  await page.getByRole("menuitem", { name: item, exact: true }).click();
  // 메뉴가 닫히며 초점을 돌려줄 때까지 기다려야 다음 입력이 새 보기로 갑니다.
  await expect(page.getByRole("menu")).toBeHidden();
}

async function openMaterials(
  page: Page,
  initial: Material[] = [],
  initialVersions: MaterialVersion[] = [],
) {
  await signInAs(page, OWNER);
  const server = await mockServer(page);
  const materials = [...initial];
  const versions = [...initialVersions];
  server.rpc("rms_bootstrap", () => ({
    ...WORKSPACE,
    researches: WORKSPACE.researches.map((research) => ({
      ...research,
      citationStyle: "apa7",
    })),
    materials,
    versions,
  }));
  server.rpc("rms_save_record", (body) => {
    const { p_kind, p_value } = body as {
      p_kind: string;
      p_value: Material | MaterialVersion;
    };
    if (p_kind === "versions") {
      expect("materialId" in p_value).toBe(true);
      const version = { ...(p_value as MaterialVersion), createdBy: OWNER.id };
      versions.push(version);
      return version;
    }
    expect(p_kind).toBe("materials");
    const value = { ...(p_value as Material), createdBy: OWNER.id };
    const index = materials.findIndex(({ id }) => id === value.id);
    if (index < 0) materials.push(value);
    else materials[index] = value;
    return value;
  });
  await page.goto(`/r/${RESEARCH_ID}/docs?panel=materials`);
  const panel = page.locator(".materials-panel");
  await expect(
    panel.getByRole("tab", { name: "자료 목록", exact: true }),
  ).toBeVisible();
  return { server, panel, materials, versions };
}

test("학술 검색에 한글을 입력하면 안내하고 서버를 호출하지 않는다", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { server, panel } = await openMaterials(page);
  server.fn("scholar", () => ({ works: [], cached: false }));
  await panel.getByRole("tab", { name: "논문 찾기" }).click();

  const input = panel.getByRole("searchbox", { name: "논문 검색어" });
  const search = panel.getByRole("button", { name: "검색", exact: true });
  await input.fill("박사과정 지도 피드백");
  await search.click();
  const notice = panel
    .getByRole("alert")
    .filter({ hasText: "논문은 영어 제목이나 키워드, DOI로 검색해 주세요." });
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
  await panel.getByRole("tab", { name: "논문 찾기" }).click();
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
  await addMenu(page, panel, "DOI로 추가");
  await panel.getByRole("textbox", { name: "DOI 또는 링크" }).fill(input);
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
  await addMenu(page, panel, "참고문헌 목록");
  await expect(panel.getByText("APA7")).toBeVisible();
  await expect(
    panel.getByRole("listitem").filter({ hasText: /Smith, J\. \(2024\)/ }),
  ).toBeVisible();
  await panel.getByRole("button", { name: "내려받기", exact: true }).click();
  const ready = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: "BibTeX 내려받기" }).click();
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
  await addMenu(page, panel, "참고문헌 가져오기");
  await panel.locator('input[accept=".bib,.ris"]').setInputFiles({
    name: "example.bib",
    mimeType: "application/x-bibtex",
    buffer: Buffer.from(`@article{existing, title={Duplicate}, doi={${doi}}}
      @article{new, title={A new paper}, author={Else, Emily}, year={2025}}`),
  });
  await expect(panel.getByText("새 항목 1개 · 이미 있음 1개")).toBeVisible();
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
  await panel.getByRole("tab", { name: "논문 찾기" }).click();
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
  await panel.getByRole("tab", { name: "논문 찾기" }).click();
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
  await expect(heading).toHaveCSS("-webkit-line-clamp", "3");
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

function referencesPdf(lines: string[]) {
  const escape = (line: string) => line.replace(/[()\\]/g, "\\$&");
  const content = [
    "BT /F1 11 Tf 50 750 Td 16 TL",
    ...lines.map((line) => `(${escape(line)}) Tj T*`),
    "ET",
  ].join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((object, index) => {
    const offset = pdf.length;
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets)
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf);
}

const fileCors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, content-type",
  "access-control-allow-methods": "POST, PUT, GET, OPTIONS",
};

for (const { width, height, theme } of [
  { width: 1440, height: 900, theme: "light" },
  { width: 390, height: 844, theme: "dark" },
]) {
  test(`열린 원문을 자료 PDF로 저장하고 업로드 PDF에서 선택한 참고문헌을 가져온다 (${width} ${theme})`, async ({
    page,
    context,
  }, testInfo) => {
    await page.setViewportSize({ width, height });
    await context.addCookies([
      {
        name: "margin-theme",
        value: theme,
        url: testInfo.project.use.baseURL!,
      },
    ]);
    const source: Material = {
      id: "ed3d8cea-f0a5-4b32-a766-9621809d674a",
      title: "Uploaded paper with a reference list",
      type: "reference",
      researchId: RESEARCH_ID,
      createdAt: "2026-12-03T00:00:00Z",
      updatedAt: "2026-12-03T00:00:00Z",
      createdBy: OWNER.id,
      visibility: "private",
    };
    const paper = referencesPdf([
      "Paper",
      "References",
      "Lee, J. (2021). A citation with a DOI. Journal. doi: 10.1234/keep",
      "Stone, A. (2023). Another extended reference title. Journal.",
    ]);
    const sourceVersion: MaterialVersion = {
      ...source,
      id: "pdf-reference-source",
      materialId: source.id,
      number: 1,
      fileName: "references.pdf",
      mimeType: "application/pdf",
      storagePath: "synthetic/reference-source.pdf",
      size: paper.length,
    };
    const oa = {
      url: "https://journals.plos.org/example.pdf",
      license: "cc-by",
      source: "unpaywall",
      version: "publishedVersion",
    };
    const existing =
      width === 390
        ? [
            {
              ...source,
              id: "6ab86c8b-baa0-45d8-ade8-fbb00c468759",
              title,
              externalUrl: `https://doi.org/${doi}`,
              work: {
                cslJson,
                doi,
                oa: { ...oa, source: "openalex" as const },
              },
            },
          ]
        : [];
    const { server, panel, materials, versions } = await openMaterials(
      page,
      [source, ...existing],
      [sourceVersion],
    );
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    server.fn("scholar", async (body, route) => {
      const request = body as Record<string, unknown>;
      if (request.action === "search")
        return { works: [{ ...work, oa }], cached: false };
      if (request.action === "fetch_oa") {
        expect(request).toEqual({ action: "fetch_oa", doi });
        await route.fulfill({
          headers: {
            ...fileCors,
            "content-type": "application/pdf",
            "access-control-expose-headers": "x-scholar-oa",
            "x-scholar-oa": encodeURIComponent(JSON.stringify(oa)),
          },
          body: paper,
        });
        return HANDLED;
      }
      expect(request.action).toBe("reference_lookup");
      if (request.doi) {
        expect(request).toEqual({
          action: "reference_lookup",
          doi: "10.1234/keep",
        });
        return {
          item: {
            type: "article-journal",
            title: "A citation with a DOI",
            DOI: request.doi,
          },
        };
      }
      expect(request).toEqual({
        action: "reference_lookup",
        title: "Another extended reference title",
        year: 2023,
      });
      return { item: { type: "article-journal", title: request.title } };
    });
    const fileWrites: string[] = [];
    await page.route(
      (url) => url.pathname.startsWith("/upload/") || url.pathname === "/file",
      async (route) => {
        const request = route.request();
        const pathname = new URL(request.url()).pathname;
        if (request.method() === "OPTIONS")
          return route.fulfill({ status: 204, headers: fileCors });
        if (pathname === "/file")
          return route.fulfill({
            headers: fileCors,
            contentType: "application/pdf",
            body: paper,
          });
        fileWrites.push(pathname);
        if (pathname === "/upload/start") {
          expect(request.postDataJSON()).toMatchObject({
            size: paper.length,
            mimeType: "application/pdf",
          });
          return route.fulfill({
            headers: fileCors,
            json: { uploadId: "mock-open-pdf", partSize: 100000 },
          });
        }
        if (pathname === "/upload/part") {
          expect(request.postDataBuffer()).toEqual(paper);
          return route.fulfill({
            headers: fileCors,
            json: { partNumber: 1, etag: "mock-etag" },
          });
        }
        expect(pathname).toBe("/upload/complete");
        return route.fulfill({ headers: fileCors, json: { ok: true } });
      },
    );

    await panel.getByRole("tab", { name: "논문 찾기" }).click();
    await panel
      .getByRole("searchbox", { name: "논문 검색어" })
      .fill("research supervision");
    await panel.getByRole("button", { name: "검색", exact: true }).click();
    const fetchButton = panel.getByRole("button", {
      name: "공개 원문 가져오기",
      exact: true,
    });
    // 원문 가져오기는 목록이 아니라 한 편을 연 곳(논문 정보, 저장한 자료의 훑어보기)에 있습니다.
    if (existing.length) {
      await panel.getByRole("button", { name: "자료에서 보기" }).click();
      await expect(
        panel.locator(".materials-peek").getByRole("heading", { name: title }),
      ).toBeVisible();
    } else {
      await panel.getByRole("article").getByRole("button", { name: title }).click();
      await expect(panel.getByRole("heading", { name: "논문 정보" })).toBeVisible();
    }
    await expect(fetchButton).toBeVisible();
    await mkdir("test-results/w-shots", { recursive: true });
    await page.screenshot({
      path: `test-results/w-shots/w3-oa-${width}-${theme}.png`,
      animations: "disabled",
    });
    await fetchButton.click();
    await expect.poll(() => versions.length).toBe(2);
    const acquired = materials.find((item) => item.title === title)!;
    expect(acquired.id).toBe(existing[0]?.id ?? acquired.id);
    expect(materials.filter((item) => item.title === title)).toHaveLength(1);
    expect(acquired.work?.oa).toMatchObject({
      ...oa,
      acquiredFileName: versions[1].fileName,
    });
    expect(versions[1]).toMatchObject({
      materialId: acquired.id,
      mimeType: "application/pdf",
      size: paper.length,
    });
    expect(fileWrites).toEqual([
      "/upload/start",
      "/upload/part",
      "/upload/complete",
    ]);
    await expect(fetchButton).toBeHidden();
    await panel
      .getByRole("button", { name: existing.length ? "목록" : "뒤로", exact: true })
      .click();

    await panel.getByRole("tab", { name: "자료 목록", exact: true }).click();
    await addMenu(page, panel, "참고문헌 가져오기");
    await panel.getByRole("combobox", { name: /참고문헌을 찾을 PDF/ }).click();
    await expect(
      page.getByRole("option", { name: title, exact: true }),
    ).toHaveCount(0);
    await page.getByRole("option", { name: source.title }).click();
    await panel.getByRole("button", { name: "PDF에서 참고문헌 찾기" }).click();
    await expect(panel.getByText("새 항목 2개 · 이미 있음 0개")).toBeVisible();
    await page.screenshot({
      path: `test-results/w-shots/w3-import-${width}-${theme}.png`,
      animations: "disabled",
    });
    expect(
      await panel.evaluate(
        (element) => element.scrollWidth - element.clientWidth,
      ),
    ).toBeLessThanOrEqual(1);
    await panel
      .getByRole("checkbox", { name: "Another extended reference title" })
      .click();
    await panel.getByRole("button", { name: "나만 보기로 가져오기" }).click();
    await expect(panel.getByText("참고문헌 1개를 가져왔어요.")).toBeVisible();
    expect(materials.map((item) => item.title)).toEqual([
      source.title,
      title,
      "A citation with a DOI",
    ]);
  });
}
