import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

async function openSample(page: Page) {
  await page.goto("/r");
  await page
    .getByRole("link", { name: /연구 도구 사용 경험/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/r\/[0-9a-f-]{36}$/);
  return new URL(page.url()).pathname;
}

test("예전 월별 보기 주소에서 날짜가 없는 단계를 편집하고 미팅에서 달력으로 들어간다", async ({
  page,
}) => {
  const base = await openSample(page);
  await page.goto(base + "/flow?tab=roadmap&view=timeline");
  await page.getByRole("button", { name: "기본 단계로 시작" }).click();
  await expect(
    page.getByRole("heading", { name: "날짜를 확인할 단계" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "연구 설계", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "연구 단계" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "날짜를 확인할 단계" }),
  ).toBeVisible();
  await page.goto(base + "/meetings");
  await page.getByRole("link", { name: "연구 달력 보기" }).click();
  await expect(page).toHaveURL(/\/flow\?tab=calendar$/);
  await expect(page.locator(".rms-calendar")).toBeVisible();
});

test("전체 할 일에서 기록 출처로 거르고, 빈 검색을 해제한 뒤 세부 정보를 저장한다", async ({
  page,
}) => {
  const base = await openSample(page);
  await page.goto(base + "/tasks");
  await page
    .getByPlaceholder("할 일에서 찾기")
    .fill("일치하지 않는 검색어 4283");
  await page.getByRole("button", { name: "필터 해제" }).click();
  await expect(page.getByPlaceholder("할 일에서 찾기")).toHaveValue("");
  await page
    .getByRole("button", { name: "할 일 추가", exact: true })
    .first()
    .click();
  await page
    .getByRole("textbox", { name: "새 할 일 제목" })
    .fill("대응표 출처 확인");
  await page.getByRole("button", { name: "할 일 세부 정보" }).click();
  const dialog = page.getByRole("dialog", { name: "할 일 추가" });
  await expect(dialog.getByRole("textbox", { name: /제목/ })).toHaveValue(
    "대응표 출처 확인",
  );
  await dialog.getByRole("combobox", { name: /^출처 기록/ }).click();
  await page.getByRole("option", { name: "제6차 논문 지도" }).click();
  await dialog.getByRole("button", { name: "저장", exact: true }).click();
  await expect(dialog).toBeHidden();
  const task = page
    .locator(".task-line")
    .filter({ hasText: "대응표 출처 확인" });
  await expect(task).toContainText("제6차 논문 지도");
  await task.getByRole("link").click();
  await expect(
    page
      .getByRole("complementary", { name: "항목 상세" })
      .getByRole("link", { name: /제6차 논문 지도/ }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(task.getByRole("link")).toBeFocused();
  await expect(task.getByRole("link")).toBeInViewport();

  await task.getByRole("button", { name: "대응표 출처 확인 메뉴" }).click();
  await page.getByRole("menuitemradio", { name: "마감일·내용 고치기" }).click();
  await page.getByRole("button", { name: "할 일 닫기" }).click();
  await expect(task.getByRole("link")).toBeFocused();
  await expect(task.getByRole("link")).toBeInViewport();
});

test("홈의 지난 미팅을 누르면 해당 미팅의 기록을 연다", async ({ page }) => {
  await openSample(page);
  await page.getByRole("tab", { name: "최근 미팅" }).click();
  await page.getByRole("link", { name: /제5차 논문 지도/ }).click();
  await expect(page).toHaveURL(/\/meetings\/[0-9a-f-]{36}\?tab=record$/);
  await expect(page.getByRole("heading", { name: "제5차 논문 지도" })).toBeVisible();
  await expect(page.locator("#meeting-recording")).toBeVisible();
});

test("옛 홈 알림에서 상단 전체 알림 창을 열고 홈으로 돌아온다", async ({
  page,
}) => {
  const base = await openSample(page);
  await page.goto(base + "?tab=alerts");
  await page.getByRole("link", { name: "알림 전체 보기" }).click();
  const sheet = page.getByRole("dialog", { name: "알림", exact: true });
  await expect(sheet).toBeVisible();
  await expect(page).toHaveURL(/\?tab=alerts$/);
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(page.getByRole("tab", { name: /알림/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );
});

test("완료한 할 일을 같은 탭에서 새로고침한 뒤 완료 직전 상태로 되돌린다", async ({
  page,
}) => {
  const base = await openSample(page);
  await page.goto(base + "/tasks");
  const title = "인터뷰 질문지 보완";
  const task = page.locator(".task-line").filter({ hasText: title });
  await task.getByRole("checkbox", { name: `${title} 완료` }).click();
  await expect(
    page.getByText("할 일을 완료했어요", { exact: true }),
  ).toBeVisible();
  await page.goto(base + "/tasks?status=done");
  await task.getByRole("link").click();
  const detail = page.getByRole("complementary", { name: "항목 상세" });
  await detail.getByRole("checkbox", { name: "완료" }).click();
  await expect(detail.getByRole("combobox", { name: /상태/ })).toHaveText(
    /시작 전/,
  );
});

test("자료 창에서 PDF를 여러 개 고르면 같은 업로드 확인 창으로 들어간다", async ({
  page,
}) => {
  const base = await openSample(page);
  await page.goto(base + "?panel=materials");
  const panel = page.getByRole("region", { name: "글·자료" });
  await panel.getByRole("button", { name: "자료 추가" }).click();
  await page.getByRole("menuitemradio", { name: "폴더 관리" }).click();
  await panel.getByRole("button", { name: "폴더 만들기" }).click();
  const folder = page.getByRole("dialog", { name: "폴더 만들기" });
  await folder.getByRole("textbox", { name: "폴더 이름" }).fill("대응표 자료");
  await folder.getByRole("button", { name: "저장", exact: true }).click();
  await expect(folder).toBeHidden();
  await panel.getByRole("button", { name: /^대응표 자료 \d+$/ }).click();
  const choosing = page.waitForEvent("filechooser");
  // 12-03: 올리기는 머리 줄 + 메뉴에서 합니다. 고른 폴더가 그대로 기본값입니다.
  await panel.getByRole("button", { name: "자료 추가" }).click();
  await page.getByRole("menuitemradio", { name: "PDF 올리기" }).click();
  const chooser = await choosing;
  expect(chooser.isMultiple()).toBe(true);
  const buffer = readFileSync(
    new URL("../public/demo/research-sample.pdf", import.meta.url),
  );
  await chooser.setFiles(
    ["첫 자료.pdf", "둘째 자료.pdf"].map((name) => ({
      name,
      mimeType: "application/pdf",
      buffer,
    })),
  );
  const staged = page.getByRole("dialog", { name: "파일 2개 추가" });
  await expect(staged).toBeVisible();
  await expect(staged.getByRole("combobox", { name: /폴더.*대응표 자료/ }).first()).toBeVisible();
  await staged.getByRole("button", { name: "2개 추가" }).click();
  await expect(panel.getByRole("button", { name: /첫 자료/ })).toBeVisible();
  await expect(panel.getByRole("button", { name: /둘째 자료/ })).toBeVisible();
  await expect(page).toHaveURL(new RegExp(base + "$"));
});
