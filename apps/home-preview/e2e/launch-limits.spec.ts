import { test, expect, type Page } from "@playwright/test";
import {
  mockServer,
  signInAs,
  OWNER,
  WORKSPACE,
  RESEARCH_ID,
} from "./support/supabase-mock";

// 출시 점검(2026-12-18): 저장 실패 뒤 복원, 긴 원고·메모 한도, 모르는 서버 오류 문구
const DOCUMENT = {
  id: "00000000-0000-4000-8000-00000000d0c1",
  researchId: RESEARCH_ID,
  createdAt: "2026-12-01T00:00:00Z",
  updatedAt: "2026-12-01T00:00:00Z",
  title: "학위논문 초고",
  type: "manuscript",
  content: {
    type: "doc",
    content: Array.from({ length: 60 }, (_, i) => ({
      type: "paragraph",
      content: [{ type: "text", text: `문단 ${i}` }],
    })),
  },
  text: "문단",
  visibility: "private",
  createdBy: OWNER.id,
};

async function openEditor(page: Page, refuse: () => boolean) {
  await signInAs(page, OWNER);
  const server = await mockServer(page);
  let stored: Record<string, unknown> = DOCUMENT;
  server.rpc("rms_bootstrap", () => ({ ...WORKSPACE, documents: [stored] }));
  server.rpc("rms_save_record", (body) => {
    if (refuse())
      return { error: "unexpected failure", code: "XX000", status: 500 };
    stored = {
      ...(body as { p_value: Record<string, unknown> }).p_value,
      updatedAt: new Date().toISOString(),
    };
    return stored;
  });
  await page.goto(`/r/${RESEARCH_ID}/docs/w/${DOCUMENT.id}`);
  await page.locator(".ProseMirror").click();
  return { server, text: () => String(stored.text) };
}

test("저장에 실패한 글은 새로고침하면 다시 입력하지 않아도 저장된다", async ({
  page,
}) => {
  let refuse = true;
  const editor = await openEditor(page, () => refuse);
  await page.keyboard.type("잃으면 안 되는 문장");
  const alert = page.locator(".editor-save-error");
  await expect(alert).toContainText("예상하지 못한 문제로");
  await expect(alert).not.toContainText("unexpected failure");
  refuse = false;
  await page.reload();
  await expect.poll(editor.text).toContain("잃으면 안 되는 문장");
  await expect(alert).toHaveCount(0);
});

test("15만 자를 넘긴 글은 보내지 않고, 쓰는 자리에서 이유를 보여 준다", async ({
  page,
}) => {
  const editor = await openEditor(page, () => false);
  await page.keyboard.press("ControlOrMeta+End");
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.setData("text/plain", "긴글".repeat(80000));
    document.querySelector(".ProseMirror")!.dispatchEvent(
      new ClipboardEvent("paste", {
        clipboardData: data,
        bubbles: true,
        cancelable: true,
      }),
    );
  });
  const alert = page.locator(".editor-save-error");
  await expect(alert).toContainText("150,000자까지 저장할 수 있어요");
  await page
    .locator("#main-content")
    .evaluate((node) => node.scrollTo(0, node.scrollHeight));
  await expect(alert).toBeInViewport();
  expect(editor.server.count("rms_save_record")).toBe(0);
});

test("5만 자를 넘긴 미팅 메모는 이유를 화면 안에 보여 주고, 줄이면 저장한다", async ({
  page,
}) => {
  await signInAs(page, OWNER);
  const server = await mockServer(page);
  server.rpc("rms_bootstrap", () => WORKSPACE);
  server.rpc("rms_save_record", (body) => (body as { p_value: unknown }).p_value);
  await page.goto(
    `/r/${RESEARCH_ID}/meetings/${WORKSPACE.meetings[0].id}?tab=record`,
  );
  const memo = page.locator(".meeting-memo");
  await memo.fill("메모".repeat(26000));
  const alert = page.locator(".memo-save-error");
  await expect(alert).toContainText("지금 52,000자예요");
  await expect(alert).toBeInViewport();
  expect(server.count("rms_save_record")).toBe(0);
  await memo.fill("짧은 메모");
  await expect.poll(() => server.count("rms_save_record")).toBe(1);
  await expect(alert).toHaveCount(0);
});

test("휴대폰 달력은 해를 넘기는 기간에도 다음 화살표가 화면 안에 있다", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2026-12-18T03:00:00Z"));
  await page.setViewportSize({ width: 390, height: 844 });
  await signInAs(page, OWNER);
  const server = await mockServer(page);
  server.rpc("rms_bootstrap", () => WORKSPACE);
  await page.goto(`/r/${RESEARCH_ID}/flow?tab=calendar`);
  const next = page.locator(".rms-calendar button").nth(1);
  await expect(next).toBeVisible();
  const box = (await next.boundingBox())!;
  expect(box.x + box.width).toBeLessThanOrEqual(390);
});
