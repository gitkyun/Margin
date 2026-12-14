import { expect, test, type Page } from "@playwright/test";
import {
  OWNER,
  RESEARCH_ID,
  WORKSPACE,
  mockServer,
  signInAs,
} from "./support/supabase-mock";

async function openAccountMenu(page: Page, width = 1440, height = 900) {
  await page.setViewportSize({ width, height });
  await signInAs(page, OWNER);
  const server = await mockServer(page);
  server.rpc("rms_bootstrap", () => WORKSPACE);
  await page.goto(`/r/${RESEARCH_ID}`);
  const trigger = page.locator(".kokonut-profile-trigger");
  await expect(trigger).toBeVisible();
  await trigger.click();
  await expect(page.locator(".kokonut-profile-panel")).toBeVisible();
  return server;
}

test("계정 메뉴가 768px/900px 높이에서 잘리지 않고 지시된 항목만 보인다", async ({
  page,
}) => {
  for (const height of [900, 768]) {
    await openAccountMenu(page, 1280, height);
    const menu = page.locator(".kokonut-profile-panel");
    // 12-02 재설계: 설정·사용 안내·의견 보내기 셋만(연구 목록·휴지통·AI·사용량·화면 배치는 설정과 목록 화면에)
    await expect(menu).toContainText("설정");
    await expect(menu).toContainText("사용 안내");
    await expect(menu).toContainText("마진에 의견 보내기");
    await expect(menu).toContainText("Free");
    await expect(menu).not.toContainText("휴지통");
    await expect(menu).not.toContainText("모든 연구 보기");
    const logoutBtn = menu.getByRole("menuitem", { name: /로그아웃/ });
    await expect(logoutBtn).toBeInViewport();
    await page.keyboard.press("Escape");
  }
});

test("계정 메뉴 인라인 테마 전환이 실제 테마를 바꾼다", async ({ page }) => {
  await openAccountMenu(page);
  const menu = page.locator(".kokonut-profile-panel");
  await menu.getByRole("menuitemradio", { name: "다크" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await menu.getByRole("menuitemradio", { name: "라이트" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("길게 눌러 로그아웃이 마우스와 키보드(동작 줄이기 포함)로 동작한다", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openAccountMenu(page);
  const logoutBtn = page
    .locator(".kokonut-profile-panel")
    .getByRole("menuitem", { name: /로그아웃/ });

  // 짧게 눌렀다 떼면 로그아웃되지 않는다
  await logoutBtn.dispatchEvent("pointerdown", { button: 0, pointerId: 1 });
  await page.waitForTimeout(200);
  await logoutBtn.dispatchEvent("pointerup");
  await expect(page).toHaveURL(new RegExp(`/r/${RESEARCH_ID}`));

  // 키보드로 길게 누르면 로그인 화면으로 이동한다
  await logoutBtn.focus();
  await page.keyboard.down("Enter");
  await page.waitForTimeout(1300);
  await page.keyboard.up("Enter");
  await expect(page).toHaveURL(/\/login/);
});

test("원고가 저장되지 않았을 때 확인을 닫으면 로그아웃 요청을 보내지 않는다", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await signInAs(page, OWNER);
  const server = await mockServer(page);
  const id = "19ba8f48-fc98-43cd-9eb8-00732e50a161";
  const at = "2026-11-11T05:00:00.000Z";
  server.rpc("rms_bootstrap", () => ({
    ...WORKSPACE,
    documents: [{
      id, researchId: RESEARCH_ID, createdBy: OWNER.id, createdAt: at, updatedAt: at,
      type: "manuscript", title: "저장 확인용 원고", revision: 1, visibility: "private",
      content: { type: "doc", content: [{ type: "paragraph" }] }, text: "",
    }],
  }));
  let signOuts = 0;
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/auth/v1/logout") signOuts += 1;
  });
  await page.goto(`/r/${RESEARCH_ID}/docs/w/${id}`);
  await page.getByRole("textbox", { name: "문서 제목" }).fill("");
  await page.locator(".rms-document-editor").fill("저장 확인 전까지 원고에 남을 내용");
  await page.locator(".kokonut-profile-trigger").click();
  const action = page.locator(".kokonut-profile-panel").getByRole("menuitem", { name: /로그아웃/ });
  await action.focus();
  await page.keyboard.down("Enter");
  const confirmation = page.getByRole("dialog", { name: "저장하지 못한 내용이 있어요" });
  await expect(confirmation).toBeVisible();
  await page.keyboard.up("Enter");
  expect(signOuts).toBe(0);
  await confirmation.getByRole("button", { name: "로그아웃 취소", exact: true }).click();
  await expect(confirmation).toBeHidden();
  await expect(page.locator(".kokonut-profile-trigger")).toBeFocused();
  await expect(page.locator(".rms-document-editor")).toHaveText("저장 확인 전까지 원고에 남을 내용");
  expect(signOuts).toBe(0);
});

test("서버 로그아웃이 실패해도 기기 세션이 종료되면 로그인 화면으로 이동한다", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openAccountMenu(page);
  await page.route("**/auth/v1/logout*", (route) =>
    route.fulfill({ status: 400, json: { msg: "로그아웃 테스트 오류" } }),
  );
  const action = page.getByRole("menuitem", { name: /로그아웃/ });
  await action.focus();
  await page.keyboard.down("Enter");
  await expect(page.getByText(/로그아웃하지 못했어요/)).toBeVisible();
  await page.keyboard.up("Enter");
  await expect(page).toHaveURL(/\/login/);
});

test("키보드로 연 계정 메뉴는 첫 항목에 초점이 가고 ↓·Esc가 동작한다 (2026-12-05 QA-02)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signInAs(page, OWNER);
  const server = await mockServer(page);
  server.rpc("rms_bootstrap", () => WORKSPACE);
  await page.goto(`/r/${RESEARCH_ID}`);
  const trigger = page.locator(".kokonut-profile-trigger");
  await expect(trigger).toBeVisible();
  // .focus()로 항목에 바로 초점을 주지 않고, 사용자처럼 단추에서 Enter로 엽니다.
  await trigger.focus();
  await page.keyboard.press("Enter");
  const menu = page.getByRole("menu", { name: "계정 메뉴" });
  await expect(menu).toBeVisible();
  await expect(menu.getByRole("menuitem", { name: "설정" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(menu.getByRole("menuitem", { name: "사용 안내" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();
});
