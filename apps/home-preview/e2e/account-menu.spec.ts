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
    await expect(menu).toContainText("프로필 설정");
    await expect(menu).toContainText("AI 기본 설정");
    await expect(menu).toContainText("사용량·플랜");
    await expect(menu).toContainText("Free");
    await expect(menu).toContainText("사용 안내");
    await expect(menu).not.toContainText("화면 설정");
    await expect(menu).toContainText("모든 연구 보기");
    await expect(menu).toContainText("휴지통");
    await expect(menu).toContainText("화면 배치");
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
  const confirmation = page.getByRole("dialog", { name: "로그아웃할까요?" });
  await expect(confirmation).toBeVisible();
  await page.keyboard.up("Enter");
  expect(signOuts).toBe(0);
  await confirmation.getByRole("button", { name: "닫기", exact: true }).last().click();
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
