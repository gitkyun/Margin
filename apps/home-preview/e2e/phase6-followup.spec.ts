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
  await expect(page.getByRole("dialog", { name: "연구 단계 편집" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "날짜를 확인할 단계" }),
  ).toBeVisible();
  await page.goto(base + "/meetings");
  // 다음 미팅이 바로 열리고 회차 목록은 접혀 있어요(D-DS-33). 펼치면 목록 머리의 보기 메뉴에 연구 달력이 있어요.
  await expect(page).toHaveURL(/\/meetings\/[0-9a-f-]{36}/);
  await page.getByRole("button", { name: "회차 목록 펼치기" }).click();
  await page.getByRole("button", { name: "기록 보기 방식" }).click();
  await page.getByRole("menuitem", { name: "연구 달력 보기" }).click();
  await expect(page).toHaveURL(/\/flow\?tab=calendar$/);
  await expect(page.locator(".rms-calendar")).toBeVisible();
});

test("전체 할 일에서 기록 출처로 거르고, 빈 검색을 해제한 뒤 세부 정보를 저장한다", async ({
  page,
}) => {
  const base = await openSample(page);
  await page.goto(base + "/tasks");
  // 시안 A: 찾기 칸은 도구 줄의 돋보기 단추로 열어요.
  await page.getByRole("button", { name: "할 일에서 찾기" }).click();
  await page
    .getByPlaceholder("할 일에서 찾기")
    .fill("일치하지 않는 검색어 4283");
  // 칸 안의 X와 빈 화면의 단추가 같은 일을 해요. 여기서는 글자가 보이는 빈 화면의 단추를 눌러요.
  await page.getByText("검색어 지우기", { exact: true }).click();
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
  await dialog.getByRole("combobox", { name: /^나온 미팅/ }).click();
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
  await page.getByRole("menuitem", { name: "편집" }).click();
  await page.getByRole("button", { name: "할 일 닫기" }).click();
  await expect(task.getByRole("link")).toBeFocused();
  await expect(task.getByRole("link")).toBeInViewport();
});

test("홈의 지난번 말씀을 누르면 홈 위에 그 피드백 상세를 연다", async ({ page }) => {
  const base = await openSample(page);
  const said = page.locator(".hm-said .hm-said-text").first();
  await expect(said).toBeVisible();
  await said.click();
  await expect(page).toHaveURL(new RegExp(`${base}\\?detail=feedback:`));
  await expect(page.locator(".hm-home")).toBeVisible();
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
  const panel = page.getByRole("region", { name: "자료" });
  await panel.getByRole("button", { name: "자료 추가" }).click();
  await page.getByRole("menuitem", { name: "폴더 관리" }).click();
  await panel.getByRole("button", { name: "폴더 만들기" }).click();
  const folder = page.getByRole("dialog", { name: "폴더 만들기" });
  await folder.getByRole("textbox", { name: "폴더 이름" }).fill("대응표 자료");
  await folder.getByRole("button", { name: "저장", exact: true }).click();
  await expect(folder).toBeHidden();
  await panel.getByRole("button", { name: /^대응표 자료 \d+$/ }).click();
  const choosing = page.waitForEvent("filechooser");
  // 12-03: 올리기는 머리 줄 + 메뉴에서 합니다. 고른 폴더가 그대로 기본값입니다.
  await panel.getByRole("button", { name: "자료 추가" }).click();
  await page.getByRole("menuitem", { name: "PDF 올리기" }).click();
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

test("홈 '가져갈 것'과 미팅 준비의 준비함을 같은 순간에 둘 눌러도 앞 체크가 빠지지 않는다", async ({
  page,
}) => {
  const base = await openSample(page);
  const errorToast = page.locator('[data-sonner-toast][data-type="error"]');
  /** 아직 고르지 않은 두 칸을 화면이 다시 그려지기 전에 함께 누르고, 누른 칸의 이름을 돌려줘요. */
  async function checkTwo(boxes: ReturnType<Page["locator"]>) {
    const open = boxes.and(page.locator('[aria-checked="false"]'));
    await expect(open.nth(1)).toBeVisible();
    const names = await open.evaluateAll((els) =>
      els.slice(0, 2).map((el) => el.getAttribute("aria-label") ?? ""),
    );
    await open.evaluateAll((els) => {
      (els[0] as HTMLElement).click();
      (els[1] as HTMLElement).click();
    });
    return names;
  }
  // 홈은 끝내지 않은 일을 앞에 세 개까지만 보여 체크한 줄이 빠질 수 있어, 'n / n 준비함'으로 확인해요.
  const progress = page.getByText(/^\d+ \/ \d+ 준비함$/);
  const count = async () =>
    Number((await progress.textContent())?.match(/^(\d+)/)?.[1] ?? NaN);
  const done = await count();
  const fromHome = await checkTwo(page.locator(".hm-carry [role=checkbox]"));
  await expect(progress).toHaveText(new RegExp(`^${done + 2} / `));
  await expect(errorToast).toHaveCount(0);
  await page.getByRole("link", { name: "미팅 준비하기" }).first().click();
  await expect(page).toHaveURL(/tab=prepare/);
  const prepared = (name: string) =>
    page.locator(".prepare-row").getByRole("checkbox", { name, exact: true });
  for (const name of fromHome)
    await expect(prepared(name)).toHaveAttribute("aria-checked", "true");
  const fromMeeting = await checkTwo(
    page.locator(".prepare-row [role=checkbox]"),
  );
  for (const name of fromMeeting)
    await expect(prepared(name)).toHaveAttribute("aria-checked", "true");
  await expect(errorToast).toHaveCount(0);
  await page.reload();
  for (const name of [...fromHome, ...fromMeeting])
    await expect(prepared(name)).toHaveAttribute("aria-checked", "true");
});

test("회차 목록 보관함은 종류·취소 보기와 섞이지 않고, 다른 보기를 고르면 보관함에서 나온다", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const base = await openSample(page);
  // 예전 주소처럼 보관함과 종류·취소 보기가 함께 있어도 보관함만 보이고, 칩과 목록이 어긋나지 않아요.
  await page.goto(base + "/meetings?archived=1&type=review&cancelled=1");
  await expect(page.locator(".record-list-archived-head")).toBeVisible();
  await expect(page.locator(".record-list-chip")).toHaveCount(0);
  const view = page.getByRole("button", { name: "기록 보기 방식" });
  await expect(view).toHaveAttribute("data-active", "true");
  await view.click();
  await page.getByRole("menuitemradio", { name: /검토 요청/ }).click();
  await expect(page).toHaveURL(/type=review/);
  await expect(page).not.toHaveURL(/archived=/);
  await expect(page.locator(".record-list-archived-head")).toHaveCount(0);
  await expect(page.locator(".record-list-chip")).toHaveCount(1);
  await expect(page.locator(".record-list-chip")).toContainText("검토 요청");
});

test("홈 카드에서 온 ?assignee=me는 처음 범위만 정하고 주소에서 지워진다", async ({ page }) => {
  const base = await openSample(page);
  await page.goto(base + "/tasks?assignee=me&status=active");
  // 필터를 바꾸거나 지운 뒤 새로 고쳐도 홈 카드의 범위가 되살아나지 않게, 읽은 뒤 주소에서 지워요. 다른 값은 그대로 둡니다.
  await expect(page).toHaveURL(new RegExp(`${base}/tasks\\?status=active$`));
  await page.reload();
  await expect(page).toHaveURL(new RegExp(`${base}/tasks\\?status=active$`));
});
