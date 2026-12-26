import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import {
  mockServer,
  OWNER,
  RESEARCH_ID,
  signInAs,
  WORKSPACE,
} from "./support/supabase-mock";

const content = (text: string) => ({
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text }] }],
});

test("원고 탭을 바꿨다가 돌아오면 본문을 읽던 위치로 복원한다", async ({
  page,
}) => {
  await signInAs(page, OWNER);
  const server = await mockServer(page);
  const base = {
    researchId: RESEARCH_ID,
    createdBy: OWNER.id,
    createdAt: "2026-11-11T05:52:26.702Z",
    updatedAt: "2026-11-11T05:52:26.702Z",
    type: "manuscript",
    revision: 1,
    visibility: "private",
  };
  const paragraphs = Array.from(
    { length: 50 },
    (_, index) => content(`연구 기록 ${index + 1}`).content[0],
  );
  const first = {
    ...base,
    id: "3e709fed-50b7-45ee-a772-1f0ed0fb4dbc",
    title: "긴 원고",
    content: { type: "doc", content: paragraphs },
    text: paragraphs.map(({ content }) => content[0].text).join("\n"),
  };
  const second = {
    ...base,
    id: "16d5aef6-b539-4ff5-8432-48adb3f267dd",
    title: "짧은 원고",
    content: content("다른 원고의 본문"),
    text: "다른 원고의 본문",
  };
  server.rpc("rms_bootstrap", () => ({
    ...WORKSPACE,
    documents: [first, second],
  }));
  const prefix = `/r/${RESEARCH_ID}/docs/w/`;
  await page.goto(prefix + second.id);
  const tabs = page.getByRole("navigation", { name: "열어 둔 글과 자료" });
  await expect(tabs.getByRole("link", { name: second.title })).toBeVisible();
  await page.goto(prefix + first.id);
  await expect(page.locator(".rms-document-editor > p")).toHaveCount(50);
  const workspace = page.locator("#main-content");
  const scrollTop = () => workspace.evaluate((element) => element.scrollTop);
  await workspace.evaluate((element) => {
    element.scrollTop = 650;
  });
  await expect.poll(scrollTop).toBe(650);
  const tabBounds = await tabs.locator(".doc-tabs-row").boundingBox();
  const toolbarBounds = await page.locator(".editor-toolbar").boundingBox();
  // 넓은 화면은 탭과 서식이 한 줄이라(D-DS-33) 옆에, 좁은 화면은 아래에 있어요. 어느 쪽이든 겹치지 않습니다.
  expect(
    toolbarBounds!.x >= tabBounds!.x + tabBounds!.width ||
      toolbarBounds!.y >= tabBounds!.y + tabBounds!.height,
  ).toBe(true);
  await tabs.getByRole("link", { name: second.title }).click();
  await expect(page.getByRole("textbox", { name: "문서 제목" })).toHaveValue(
    second.title,
  );
  await expect.poll(scrollTop).toBe(0);
  await tabs.getByRole("link", { name: first.title }).click();
  await expect(page.getByRole("textbox", { name: "문서 제목" })).toHaveValue(
    first.title,
  );
  await expect.poll(scrollTop).toBe(650);
});

test("공유 범위가 바뀐 원고의 비공개 초안은 공유 버전으로 저장하지 않는다", async ({
  page,
}) => {
  await signInAs(page, OWNER);
  const server = await mockServer(page);
  const original = {
    id: "3e709fed-50b7-45ee-a772-1f0ed0fb4dbc",
    researchId: RESEARCH_ID,
    createdBy: OWNER.id,
    createdAt: "2026-11-11T05:52:26.702Z",
    updatedAt: "2026-11-11T05:52:26.702Z",
    type: "manuscript",
    title: "검수 원고",
    revision: 1,
    visibility: "private",
    content: content("서버에 저장된 내용"),
    text: "서버에 저장된 내용",
  };
  let latest = original;
  server.rpc("rms_bootstrap", () => ({ ...WORKSPACE, documents: [latest] }));
  server.rpc("rms_save_record", () => {
    latest = {
      ...original,
      visibility: "shared",
      revision: 2,
      updatedAt: "2026-11-11T06:00:00Z",
    };
    return { error: "문서가 변경되었습니다.", code: "40001", status: 409 };
  });

  await page.goto(`/r/${RESEARCH_ID}/docs/w/${original.id}`);
  await page.locator(".rms-document-editor").fill("내가 작성한 비공개 초안");
  await page.keyboard.press("Control+s");
  const dialog = page.getByRole("dialog", {
    name: "다른 창이나 공동연구자가 먼저 저장했어요",
  });
  await expect(
    dialog.getByRole("button", { name: "내 초안을 비공개로 저장" }),
  ).toBeVisible();
  const downloaded = page.waitForEvent("download");
  await dialog
    .getByRole("button", { name: "초안 내려받고 최신 내용 열기" })
    .click();
  expect((await downloaded).suggestedFilename()).toBe("검수 원고.json");
  await expect(dialog).toBeHidden();
  await expect(page.locator(".rms-document-editor")).toHaveText(
    "서버에 저장된 내용",
  );
  const writes = server.calls.filter((call) => call.name === "rms_save_record");
  expect(
    writes.map((call) => (call.body as { p_kind: string }).p_kind),
  ).toEqual(["documents"]);
});

test("원고 복원 응답이 유실되면 새로고침 뒤 같은 요청 번호로 다시 시도한다", async ({
  page,
}) => {
  await signInAs(page, OWNER);
  const server = await mockServer(page);
  const base = {
    researchId: RESEARCH_ID,
    createdBy: OWNER.id,
    createdAt: "2026-11-11T05:52:26.702Z",
    updatedAt: "2026-11-11T05:52:26.702Z",
  };
  const documentId = "16d5aef6-b539-4ff5-8432-48adb3f267dd";
  let doc = {
    ...base,
    id: documentId,
    type: "manuscript",
    title: "현재 제목",
    revision: 2,
    visibility: "private",
    content: content("본문"),
    text: "본문",
  };
  const version = {
    ...base,
    id: "f4b80a87-a722-4961-b6a2-2def04e67a85",
    documentId,
    title: "이전 제목",
    content: content("본문"),
    text: "본문",
    number: 1,
    snapshotVisibility: undefined as string | undefined,
  };
  const versions = new Map([[version.id, version]]);
  server.rpc("rms_bootstrap", () => ({
    ...WORKSPACE,
    documents: [doc],
    documentVersions: [...versions.values()],
  }));
  const committed = new Set<string>();
  const writes = () =>
    server.calls.filter((call) => call.name === "rms_restore_document_version");
  server.rpc("rms_restore_document_version", (input) => {
    const { p_input } = input as { p_input: { requestKey: string } };
    if (committed.has(p_input.requestKey)) return doc;
    committed.add(p_input.requestKey);
    const scope = { snapshotVisibility: doc.visibility };
    versions.set("backup", {
      ...version,
      ...scope,
      id: "backup",
      title: doc.title,
      number: 2,
    });
    doc = {
      ...doc,
      title: version.title,
      revision: 3,
      updatedAt: "2026-11-11T06:00:00Z",
    };
    versions.set("restored", {
      ...version,
      ...scope,
      id: "restored",
      number: 3,
    });
    return { error: "응답을 받지 못했어요.", code: "PGRST000", status: 503 };
  });

  await page.goto(
    `/r/${RESEARCH_ID}/docs/w/${documentId}?compare=${version.id}`,
  );
  const restore = page.getByRole("button", { name: "이 버전 복원" });
  await expect(page.getByText("이전 제목 → 현재 제목")).toBeVisible();
  await restore.click();
  await expect(
    page.getByText("복원 결과를 확인하지 못했어요. 다시 시도해 주세요."),
  ).toBeVisible();
  await expect(page.getByRole("textbox", { name: "문서 제목" })).toHaveValue(
    "현재 제목",
  );
  await page.reload();
  await restore.click();
  await expect(restore).toBeHidden();
  await expect(page.getByRole("textbox", { name: "문서 제목" })).toHaveValue(
    "이전 제목",
  );
  expect([...versions.values()].map((item) => item.title)).toEqual([
    "이전 제목",
    "현재 제목",
    "이전 제목",
  ]);
  expect(writes()).toHaveLength(2);
  expect(writes()[1].body).toEqual(writes()[0].body);
  expect(
    server.calls.filter((call) => call.name === "rms_save_record"),
  ).toHaveLength(0);
});

test("자료 창과 전체 목록에서 폴더·스크롤·행 초점으로 돌아온다", async ({
  page,
}) => {
  await signInAs(page, OWNER);
  const server = await mockServer(page);
  const base = {
    researchId: RESEARCH_ID,
    createdBy: OWNER.id,
    createdAt: "2026-11-11T05:52:26.702Z",
    updatedAt: "2026-11-11T05:52:26.702Z",
    visibility: "private",
  };
  const folder = { ...base, id: "test-folder", title: "테스트 폴더" };
  const materials = Array.from({ length: 45 }, (_, index) => ({
    ...base,
    id: `sample-${index}`,
    title: `표본 자료 ${String(index).padStart(2, "0")}`,
    type: "reference",
    folderId: folder.id,
  }));
  server.rpc("rms_bootstrap", () => ({
    ...WORKSPACE,
    folders: [folder],
    materials,
  }));
  const docs = `/r/${RESEARCH_ID}/docs`;
  await page.goto(docs + "?panel=materials");
  const panel = page.locator(".materials-panel");
  await panel.getByRole("combobox", { name: /^폴더,/ }).click();
  await page.getByRole("option", { name: folder.title }).click();
  const row = panel.getByRole("button", { name: /표본 자료 30/ });
  const panelScroll = () =>
    panel.locator("xpath=..").evaluate((element) => element.scrollTop);
  const position = await row.evaluateHandle((element) => {
    const snapshot = { top: 0 };
    // Playwright가 클릭을 준비하면서 화면을 스크롤할 수 있어요.
    element.addEventListener(
      "click",
      () => {
        snapshot.top = element.closest(".materials-panel")!.parentElement!.scrollTop;
      },
      { capture: true, once: true },
    );
    return snapshot;
  });
  await row.click();
  const { top: beforePeek } = await position.jsonValue();
  await position.dispose();
  expect(beforePeek).toBeGreaterThan(0);
  const back = panel.getByRole("button", { name: "목록", exact: true });
  await expect(back).toBeFocused();
  await expect.poll(panelScroll).toBe(0);
  await back.click();
  await expect(row).toBeFocused();
  await expect.poll(panelScroll).toBe(beforePeek);
  await expect(panel.getByRole("combobox", { name: /폴더/ })).toHaveText(
    folder.title,
  );

  await page.goto(docs + "?folder=test-folder&q=%ED%91%9C%EB%B3%B8");
  const link = page.locator('[data-docs-row-key="material:sample-30"]');
  await link.scrollIntoViewIfNeeded();
  const listScroll = () =>
    page.locator("#main-content").evaluate((element) => element.scrollTop);
  const beforeOpen = await listScroll();
  expect(beforeOpen).toBeGreaterThan(0);
  await link.click();
  await page
    .getByRole("navigation", { name: "열어 둔 글과 자료" })
    .getByRole("link", { name: "목록", exact: true })
    .click();
  await expect(page).toHaveURL(/folder=test-folder&q=/);
  await expect(link).toBeFocused();
  await expect.poll(listScroll).toBe(beforeOpen);
});

test("PDF 탭으로 돌아오면 고른 버전과 쪽을 다시 연다", async ({ page }) => {
  await signInAs(page, OWNER);
  const server = await mockServer(page);
  const pdf = readFileSync(
    new URL("../public/demo/research-sample.pdf", import.meta.url),
  );
  await page.route(
    (url) =>
      url.pathname === "/file" &&
      url.searchParams.get("path")?.startsWith("synthetic/") === true,
    (route) =>
      route.fulfill({
        status: route.request().method() === "OPTIONS" ? 204 : 200,
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-headers": "authorization",
          "access-control-allow-methods": "GET, OPTIONS",
        },
        contentType: "application/pdf",
        ...(route.request().method() === "OPTIONS" ? {} : { body: pdf }),
      }),
  );
  const base = {
    researchId: RESEARCH_ID,
    createdBy: OWNER.id,
    createdAt: "2026-11-11T05:52:26.702Z",
    updatedAt: "2026-11-11T05:52:26.702Z",
    visibility: "private",
  };
  const document = {
    ...base,
    id: "pdf-neighbor",
    title: "옆 원고",
    type: "manuscript",
    content: content("본문"),
    text: "본문",
    revision: 1,
  };
  const material = {
    ...base,
    id: "pdf-material",
    title: "두 버전 PDF",
    type: "reference",
  };
  const versions = [1, 2].map((number) => ({
    ...base,
    id: `pdf-v${number}`,
    materialId: material.id,
    number,
    fileName: `표본-${number}.pdf`,
    storagePath: `synthetic/${number}.pdf`,
    size: pdf.length,
    mimeType: "application/pdf",
  }));
  server.rpc("rms_bootstrap", () => ({
    ...WORKSPACE,
    documents: [document],
    materials: [material],
    versions,
  }));
  const docs = `/r/${RESEARCH_ID}/docs`;
  await page.goto(docs + "/w/" + document.id);
  const tabs = page.getByRole("navigation", { name: "열어 둔 글과 자료" });
  await expect(tabs.getByRole("link", { name: document.title })).toBeVisible();
  await page.goto(docs + "/m/" + material.id + "?ver=pdf-v1&page=2");
  const pageInput = page.getByRole("textbox", { name: "이동할 쪽" });
  await expect(pageInput).toHaveValue("2");
  // PDF 도구 줄에는 파일 이름이 없고, 제목 줄의 버전 칸에서 지금 버전을 보여요(D-DS-20).
  await expect(page.getByRole("radio", { name: "버전 1" })).toBeChecked();
  await tabs.getByRole("link", { name: document.title }).click();
  await expect(
    tabs.getByRole("link", { name: material.title }),
  ).toHaveAttribute("href", /ver=pdf-v1&page=2$/);
  await tabs.getByRole("link", { name: material.title }).click();
  await expect(pageInput).toHaveValue("2");
  await expect(page.getByRole("radio", { name: "버전 1" })).toBeChecked();
});
