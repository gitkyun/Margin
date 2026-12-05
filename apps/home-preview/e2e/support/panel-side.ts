import { expect, type Page } from "@playwright/test";

/**
 * 사이드 창을 왼쪽으로 옮깁니다. 피그마 프레임 993:726에 맞춰 아이콘 줄의 화면 배치 메뉴를 뺐으므로
 * 설정 › 화면의 '사이드 창 위치'에서 고르고, 창을 닫아 원래 화면으로 돌아옵니다(주소 이동 없이).
 */
export async function placePanelLeft(page: Page) {
  await page
    .getByRole("toolbar", { name: "옆 창 열기" })
    .getByRole("button", { name: "설정", exact: true })
    .click();
  const dialog = page.getByRole("dialog", { name: "설정", exact: true });
  await dialog
    .getByRole("group", { name: "설정 항목" })
    .or(dialog.getByRole("navigation", { name: "설정 항목" }))
    .or(dialog.getByRole("tablist", { name: "설정 항목" }))
    .getByText("화면", { exact: true })
    .click();
  await dialog
    .getByRole("radiogroup", { name: "사이드 창 위치" })
    .getByRole("radio", { name: "왼쪽" })
    .click();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.locator(".ia-shell")).toHaveAttribute("data-panel-side", "left");
}
