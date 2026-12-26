import { expect, test } from "@playwright/test";
import { fileURLToPath } from "node:url";

// 미리보기 모드(서버 없이 가상 기록을 이 브라우저에만 저장)로 주요 화면이 열리고 이어지는지 봅니다.
const RESEARCH = "연구 도구 사용 경험";

test("내 연구에서 연구 홈으로 들어가 주요 메뉴를 오간다", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/r");
  await page
    .getByRole("link", { name: new RegExp(RESEARCH) })
    .first()
    .click();
  await expect(page).toHaveURL(/\/r\/[0-9a-f-]{36}$/);
  const menu = page.getByRole("navigation", { name: "주요 메뉴" }).first();
  for (const [name, path, title] of [
    // PC에서는 다음 미팅 기록이 바로 열려요(LST-03, 결정 기록 Q-29 제안).
    ["미팅", "/meetings/[0-9a-f-]{36}", "미팅"],
    ["원고", "/docs\\?kind=writing", "원고"],
    ["홈", "", "홈"],
  ] as const) {
    // 미팅 메뉴는 새 교수 응답이 있으면 이름 뒤에 '새 응답 있음'이 붙어요(점의 화면 낭독 문구).
    await menu
      .getByRole("link", { name: new RegExp(`^${name}( 새 의견 있음)?$`) })
      .click();
    await expect(page).toHaveURL(new RegExp(`/r/[0-9a-f-]{36}${path}$`));
    await expect(page).toHaveTitle(new RegExp(title));
    await expect(
      menu.getByRole("link", { name: new RegExp(`^${name}`) }),
    ).toHaveAttribute("aria-current", "page");
  }
  expect(errors).toEqual([]);
});

test("미팅은 PC에서 다음 미팅으로 바로 열리고, 휴대폰과 걸러 보기에서는 목록이 남는다", async ({
  page,
}) => {
  await page.goto("/r");
  await page
    .getByRole("link", { name: new RegExp(RESEARCH) })
    .first()
    .click();
  await expect(page).toHaveURL(/\/r\/[0-9a-f-]{36}$/);
  const base = new URL(page.url()).pathname;
  await page.goto(`${base}/meetings`);
  await expect(page).toHaveURL(/\/meetings\/[0-9a-f-]{36}$/);
  await expect(page.locator(".record-head")).toBeVisible();
  // 걸러 보기 주소는 옮기지 않아요.
  await page.goto(`${base}/meetings?type=open`);
  await expect(page.locator(".meetings-next")).toBeVisible();
  await expect(page).toHaveURL(/\/meetings\?type=open$/);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${base}/meetings`);
  await expect(page.locator(".record-list")).toBeVisible();
  await expect(page).toHaveURL(/\/meetings$/);
});

test("할 일 목록에 가상 연구의 할 일이 보인다", async ({ page }) => {
  await page.goto("/r");
  await page
    .getByRole("link", { name: new RegExp(RESEARCH) })
    .first()
    .click();
  // 홈에는 '할 일 전체 보기'가 없어요(프레임 993:285). 할 일 화면 주소로 갑니다.
  await page.goto(`${new URL(page.url()).pathname}/tasks`);
  // 연구 홈에도 같은 제목의 링크가 있어서, 할 일 화면에 도착한 뒤 목록 행 안에서 찾아요.
  await expect(page).toHaveURL(/\/tasks$/);
  // IA v2 할 일 화면(T1)의 공통 줄(TaskRow)
  const rows = page.locator(".tasks-groups .task-line");
  await expect(
    // 우선순위가 높은 줄은 제목 뒤에 화면 읽기용 글자가 붙어요.
    rows.getByText("선행연구 비교 기준 정리"),
  ).toBeVisible();
  await expect(
    rows.getByText("인터뷰 질문지 보완", { exact: true }),
  ).toBeVisible();
});

test("할 일 추가는 예전 화면 없이 할 일 목록의 빠른 추가로, 한 건은 상세에서 다룬다(06 §6.3)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/r");
  await page
    .getByRole("link", { name: new RegExp(RESEARCH) })
    .first()
    .click();
  const base = new URL(page.url()).pathname;

  // 예전 추가 주소는 `new=task`로 옮겨 빠른 추가 줄을 엽니다.
  await page.goto(`${base}/tasks?new=1`);
  const input = page.getByRole("textbox", { name: "새 할 일 제목" });
  await expect(input).toBeFocused();
  await expect(page).toHaveURL(/\/tasks$/);
  await input.fill("표 단위 맞추기");
  await input.press("Enter");
  const row = page
    .locator(".tasks-groups .task-line")
    .filter({ hasText: "표 단위 맞추기" });
  await expect(row).toBeVisible();

  // 예전 한 건 전체 화면 주소는 항목 상세로 엽니다.
  await page.goto(`${base}/tasks`);
  await page
    .locator(".tasks-groups .task-line")
    .getByText("선행연구 비교 기준 정리")
    .click();
  await expect(page).toHaveURL(/detail=task%3A/);
  const detailUrl = new URL(page.url());
  const taskId = decodeURIComponent(
    detailUrl.searchParams.get("detail") ?? "",
  ).slice("task:".length);
  await page.goto(`${base}/tasks/${taskId}?full=1`);
  await expect(page).toHaveURL(new RegExp(`/tasks\\?detail=task%3A${taskId}$`));
  const detail = page.getByRole("complementary", { name: "항목 상세" });
  const priority = detail.getByRole("combobox", { name: /^우선순위/ });
  await priority.click();
  await page.getByRole("option", { name: "높음" }).click();
  await expect(priority).toHaveAttribute("aria-label", "우선순위, 높음");
  await expect(
    detail.getByRole("button", { name: "수정 결과 추가" }),
  ).toBeVisible();
});

test("연구 흐름의 예전 시간 조율 탭은 미팅의 시간 조율 보기로 옮기고, 그 자리에서 조율 창을 연다(07 §4)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/r");
  await page
    .getByRole("link", { name: new RegExp(RESEARCH) })
    .first()
    .click();
  const base = new URL(page.url()).pathname;

  await page.goto(`${base}/flow`);
  await expect(
    page.getByRole("heading", { name: "연구 흐름", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("tab", { name: /시간 조율/ })).toHaveCount(0);

  await page.goto(`${base}/flow?tab=schedule`);
  await expect(page).toHaveURL(/\/meetings\?type=poll$/);
  await page.getByRole("link", { name: "시간 조율 시작" }).click();
  const dialog = page.getByRole("dialog", { name: "미팅 시간 조율" });
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(/\/meetings\?type=poll$/);
});

test("미리보기에서는 공동연구자 설정이 열리고, 초대 링크 대신 기존 안내를 보여 준다", async ({
  page,
}) => {
  await page.goto("/r");
  await page.getByRole("button", { name: /더보기$/ }).first().click();
  await page.getByRole("menuitem", { name: "연구 설정" }).click();
  // IA v2: 연구 설정은 그 연구 홈 위의 설정 창(`?settings=`)으로 열립니다.
  await expect(page).toHaveURL(/\/r\/[^/?]+\?settings=research$/);
  const dialog = page.getByRole("dialog", { name: "설정" });
  await dialog.getByRole("button", { name: "함께하는 사람" }).click();
  await expect(page).toHaveURL(/\?settings=people$/);
  await expect(dialog.getByLabel("공동연구자 이메일")).toBeVisible();
  await expect(page.getByText("초대 링크 만들기")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(page).not.toHaveURL(/settings=/);
  // 예전 주소는 새 주소로 넘어갑니다(01 §3.3).
  const base = new URL(page.url()).pathname;
  await page.goto(`${base}/settings?tab=lifecycle`);
  await expect(page).toHaveURL(new RegExp(`${base}\\?settings=danger$`));
  await page.goto(`${base}/settings?tab=아무값`);
  await expect(page).toHaveURL(new RegExp(`${base}\\?settings=research$`));
});

test("없는 주소는 404 안내를, 초대 수락 주소는 미리보기에서 가입 안내로 보낸다", async ({
  page,
}) => {
  await page.goto("/no-such-page");
  await expect(
    page.getByRole("heading", { name: "페이지를 찾을 수 없어요" }),
  ).toBeVisible();
  await page.goto("/join?token=anything");
  await expect(page).toHaveURL(/\/signup$/);
});

test("휴대폰 너비에서 내 연구 화면이 가로로 넘치지 않는다", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/r");
  await expect(page.getByText(RESEARCH).first()).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("일정 단계는 키보드로 순서를 저장하고 편집·현재 단계 설정을 따로 실행한다", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/r");
  await page
    .getByRole("link", { name: new RegExp(RESEARCH) })
    .first()
    .click();
  const home = page.url();
  await page.goto(`${home}/planning`);
  await page
    .getByRole("button", { name: "기본 단계로 시작", exact: true })
    .click();
  const cards = page.locator(".roadmap-sortable .phase-card");
  await expect(cards).toHaveCount(6);
  await expect(
    page.getByRole("button", { name: "현재 단계로 설정", exact: true }).first(),
  ).toBeEnabled();
  const handle = page.getByRole("button", { name: /^연구 설계 끌어서 옮기기/ });
  await handle.press("Alt+ArrowUp");
  await expect(cards.nth(1).getByRole("heading")).toHaveText("연구 설계");
  await expect(handle).toBeEnabled();
  await page.reload();
  await expect(cards.nth(1).getByRole("heading")).toHaveText("연구 설계");
  await cards
    .nth(1)
    .getByRole("button", { name: "현재 단계로 설정", exact: true })
    .click();
  await expect(cards.nth(1)).toHaveClass(/is-current/);
  await expect(
    cards.nth(1).getByRole("button", { name: "현재 단계로 설정", exact: true }),
  ).toHaveCount(0);
  await cards
    .nth(1)
    .getByRole("button", { name: "연구 설계 단계 편집", exact: true })
    .click();
  const dialog = page
    .getByRole("dialog")
    .filter({ has: page.getByRole("textbox", { name: /단계 이름/ }) });
  await dialog
    .getByRole("textbox", { name: /단계 이름/ })
    .fill("연구 설계 수정");
  await dialog.getByRole("button", { name: "단계 저장", exact: true }).click();
  await expect(cards.nth(1).getByRole("heading")).toHaveText("연구 설계 수정");
  await page.goto(home);
  // 시안 A: 홈 머리 오른쪽의 '현재 단계 ›' 링크 하나가 그 단계 카드로 데려가요(다섯 칸 흐름 줄은 뺐어요).
  await page
    .locator(".hm-stage-link")
    .filter({ hasText: "연구 설계 수정" })
    .click();
  await expect(cards.nth(1)).toBeFocused();
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      ),
      `${width}px 넘침`,
    ).toBeLessThanOrEqual(1);
  }
  expect(errors).toEqual([]);
});

test("연결이 끊기면 상단 띠 하나만 연결 끊김으로 바뀐다", async ({
  page,
  context,
}) => {
  await page.goto("/r");
  await page.getByRole("button", { name: /더보기$/ }).first().click();
  await page.getByRole("menuitem", { name: "연구 설정" }).click();
  await page.keyboard.press("Escape");
  await expect(page.locator(".preview-banner")).toHaveCount(1);
  await context.setOffline(true);
  await expect(
    // 미리보기 모드는 실제로 이 브라우저에 저장되므로 그 사실을 알립니다(QA-65).
    page.getByText("인터넷 연결이 끊겼어요. 미리보기 내용은 이 브라우저에 계속 저장돼요."),
  ).toBeVisible();
  await expect(page.locator(".preview-banner")).toHaveCount(1);
  await context.setOffline(false);
  await expect(
    page.getByText("인터넷 연결이 끊겼어요.", { exact: false }),
  ).toHaveCount(0);
});

test("사이드 창을 전환하거나 닫아도 각 창에서 고른 보기가 남는다", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/r");
  await page
    .getByRole("link", { name: /연구 도구 사용 경험/ })
    .first()
    .click();
  const rail = page.getByRole("toolbar", { name: "옆 창 열기" });
  const assistant = rail.getByRole("button", {
    name: "연구 도우미",
    exact: true,
  });
  const log = rail.getByRole("button", { name: "결정", exact: true });
  const panel = page.locator("#margin-panel");
  // 12-02: 연구 도우미 창의 보기 탭은 뺐어요. 결정 창에서 고른 보기가 다른 창을 다녀와도 남는지 봅니다.
  await log.click();
  // 시안 A: 결정 창의 보기는 밑줄 탭(결정 사항, 질문)이에요.
  const questions = panel.getByRole("tab", { name: /^질문/ });
  await questions.click();
  await expect(questions).toHaveAttribute("aria-selected", "true");
  await assistant.click();
  await expect(panel.getByRole("heading", { name: "연구 도우미" })).toBeVisible();
  await expect(questions).toBeHidden();
  await log.click();
  await expect(questions).toHaveAttribute("aria-selected", "true");
  await log.click();
  await expect(questions).toBeHidden();
  await log.click();
  await expect(questions).toHaveAttribute("aria-selected", "true");
});

test("글·자료 창에서 찾아 훑어보고, 준비 중인 미팅에 자료를 가져간다", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/r");
  await page
    .getByRole("link", { name: /연구 도구 사용 경험/ })
    .first()
    .click();
  // 준비 중인 다음 미팅 화면 위에서 창을 엽니다(06 §5).
  await page.locator(".hm-meeting-title a").first().click();
  await expect(page).toHaveURL(/\/meetings\/[^/?]+\?tab=prepare$/);
  const rail = page.getByRole("toolbar", { name: "옆 창 열기" });
  await rail.getByRole("button", { name: "자료", exact: true }).click();
  const panel = page.locator("#margin-panel");
  const list = panel.locator(".materials-panel-rows");
  await expect(list.getByRole("button")).toHaveCount(2);
  const search = panel.getByRole("searchbox", { name: "자료에서 찾기" });
  await search.fill("계획서");
  await expect(list.getByRole("button")).toHaveCount(1);

  // 훑어보기: [열기]는 자료 보기로, 보여 줄 자료에 없는 자료는 [이 미팅에 가져가기]
  await list.getByRole("button", { name: /연구계획서/ }).click();
  const peek = panel.locator(".materials-peek");
  await expect(peek.getByRole("heading", { name: "연구계획서" })).toBeVisible();
  await expect(peek.getByRole("link", { name: "열기" })).toHaveAttribute(
    "href",
    /\/docs\/m\//,
  );
  const take = peek.getByRole("button", { name: "이 미팅에 가져가기" });
  await take.click();
  await expect(
    peek.getByRole("button", { name: "이 미팅에 가져갔어요" }),
  ).toBeDisabled();

  // [← 목록]으로 돌아오면 찾던 말이 남아 있습니다.
  await panel.getByRole("button", { name: "목록", exact: true }).click();
  await expect(search).toHaveValue("계획서");
  await search.fill("");
  // 이미 보여 줄 자료에 든 자료는 처음부터 가져간 상태입니다.
  await list.getByRole("button", { name: /선행연구 비교표/ }).click();
  await expect(
    peek.getByRole("button", { name: "이 미팅에 가져갔어요" }),
  ).toBeDisabled();
});

test("휴대폰에서 주소로 연 자료 층은 그 세그먼트로 열리고 뒤로 가기로 닫는다(02 §6)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/r");
  await page
    .getByRole("link", { name: /연구 도구 사용 경험/ })
    .first()
    .click();
  // 홈의 바로가기 줄은 프레임 993:285에 없어 뺐어요(03 §1). 같은 층을 주소로 엽니다.
  await page.goto(`${new URL(page.url()).pathname}?panel=materials`);
  const segments = page.getByRole("tablist", { name: "옆 창 보기" });
  await expect(segments.getByRole("tab", { name: "자료" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await page.goBack();
  await expect(segments).toBeHidden();
  await expect(page.locator(".mh")).toBeVisible();
});

test("피드백 상세에서 수정 방법을 직접 쓰고, 할 일로 만들고, 선택을 취소했다가 다시 고른다(06 §6.2)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/r");
  await page
    .getByRole("link", { name: /연구 도구 사용 경험/ })
    .first()
    .click();
  // 홈에는 '할 일 전체 보기'가 없어요(프레임 993:285). 할 일 화면 주소로 갑니다.
  await page.goto(`${new URL(page.url()).pathname}/tasks`);
  await expect(page).toHaveURL(/\/tasks$/);
  await page.getByRole("tab", { name: /피드백/ }).click();
  await page
    .getByRole("link", { name: /선행연구 비교 기준 보완/ })
    .first()
    .click();
  const detail = page.getByRole("complementary", { name: "항목 상세" });
  const plans = detail
    .locator(".item-detail-section")
    .filter({ has: page.getByRole("heading", { name: "수정 방법" }) });
  // 예전 피드백 화면으로 가는 통로 대신 상세 안에서 씁니다.
  await expect(
    detail.getByRole("link", { name: "수정 방법 쓰기·제안받기" }),
  ).toHaveCount(0);
  await plans.getByRole("button", { name: "수정 방법 추가" }).click();
  const dialog = page.getByRole("dialog", { name: "수정 방법 작성" });
  await dialog.getByRole("textbox", { name: /제목/ }).fill("비교 기준 열 추가");
  await dialog
    .getByRole("textbox", { name: /어떻게 고칠지/ })
    .fill("표 2에 자료 수집 방법 열을 더한다");
  await dialog.getByRole("button", { name: "저장" }).click();
  const plan = plans.locator(".item-detail-plan").filter({
    hasText: "비교 기준 열 추가",
  });
  await expect(plan).toBeVisible();

  await plan.getByRole("button", { name: "할 일 추가" }).click();
  await expect(plan).toContainText("할 일 1개");
  await expect(
    detail.getByRole("checkbox", { name: /비교 기준 열 추가/ }),
  ).toBeVisible();

  await plan.getByRole("button", { name: "비교 기준 열 추가 메뉴" }).click();
  await page.getByRole("menuitem", { name: "선택 취소" }).click();
  await expect(plans.getByText("선택 취소한 방법 1개")).toBeVisible();
  await plans.getByText("선택 취소한 방법 1개").click();
  await plans.getByRole("button", { name: "다시 선택" }).click();
  await expect(plan).toBeVisible();
});

test("예전 피드백 전체 화면 주소는 항목 상세로 연다", async ({ page }) => {
  await page.goto("/r");
  await page
    .getByRole("link", { name: /연구 도구 사용 경험/ })
    .first()
    .click();
  const base = new URL(page.url()).pathname;
  await page.goto(`${base}/feedback/missing-id?full=1`);
  await expect(page).toHaveURL(
    /\/tasks\?view=feedback&detail=feedback%3Amissing-id$/,
  );
});

test("피드백 입력은 예전 화면으로 가지 않고 그 자리의 창에서 쓰고, 저장하면 상세가 열린다(01 §3.3)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/r");
  await page
    .getByRole("link", { name: /연구 도구 사용 경험/ })
    .first()
    .click();
  const base = new URL(page.url()).pathname;

  // 예전 입력 주소는 연구 홈 위의 창으로 옮겨 열립니다.
  await page.goto(`${base}/feedback?new=1`);
  const dialog = page.getByRole("dialog", { name: "피드백 직접 추가" });
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${base}$`));
  await dialog.getByRole("button", { name: "취소" }).click();
  await expect(dialog).toBeHidden();

  // 할 일 화면 피드백 보기의 [피드백 추가]는 그 화면 위에서 창을 엽니다.
  await page.goto(`${base}/tasks?view=feedback`);
  await page
    .getByRole("main")
    .getByRole("link", { name: "피드백 추가" })
    .click();
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(/\/tasks\?view=feedback$/);
  await dialog.getByRole("textbox", { name: /제목/ }).fill("표 단위 맞추기");
  await dialog
    .getByRole("textbox", { name: /피드백 내용/ })
    .fill("표 2와 표 3의 단위를 같게 적어 주세요.");
  await dialog.getByRole("button", { name: /저장/ }).click();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/detail=feedback%3A/);
  await expect(
    page.getByText("표 2와 표 3의 단위를 같게 적어 주세요.").first(),
  ).toBeVisible();
});

test("수정 결과는 예전 화면으로 가지 않고 그 자리의 창에서 쓰고 고친다(06 §6.6)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/r");
  await page
    .getByRole("link", { name: /연구 도구 사용 경험/ })
    .first()
    .click();
  const base = new URL(page.url()).pathname;

  // ⌘K '수정 결과 작성'과 같은 주소: 지금 화면(홈) 위에서 창이 열리고, 저장하면 그 상세가 열립니다.
  await page.goto(`${base}?new=result`);
  const dialog = page.getByRole("dialog", { name: "수정 결과 작성" });
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${base}$`));
  await dialog.getByRole("textbox", { name: /제목/ }).fill("비교표 연도 열");
  await dialog
    .getByRole("textbox", { name: /수정한 내용/ })
    .fill("비교표에 연도 열을 더했어요");
  await dialog.getByRole("button", { name: /저장/ }).click();
  const detail = page.getByRole("complementary", { name: "항목 상세" });
  await expect(
    detail.getByRole("textbox", { name: "수정 결과 제목" }),
  ).toHaveValue("비교표 연도 열");
  await expect(page).toHaveURL(/detail=result/);

  // 상세의 [편집]은 수정 결과 대화상자를 상세 위에서 엽니다.
  await detail.getByRole("button", { name: "편집" }).click();
  await expect(
    page.getByRole("dialog", { name: "수정 결과 편집" }),
  ).toBeVisible();
});

test("예전 수정 결과 목록은 미팅의 검토 보기에 있는 수정 결과 구획으로 열린다(04 §2.4)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/r");
  await page
    .getByRole("link", { name: /연구 도구 사용 경험/ })
    .first()
    .click();
  const base = new URL(page.url()).pathname;
  await page.goto(`${base}/results`);
  await expect(page).toHaveURL(new RegExp(`${base}/meetings\\?type=review$`));
  const section = page.locator(".record-results");
  await expect(
    section.getByRole("button", { name: /수정 결과 \d+개/ }),
  ).toBeVisible();
  const views = section.getByRole("radiogroup", { name: "수정 결과 보기" });
  await views.getByRole("radio", { name: "요청에 포함" }).click();
  await section.getByRole("button", { name: /선행연구 비교표 보완/ }).click();
  await expect(
    page
      .getByRole("complementary", { name: "항목 상세" })
      .getByRole("textbox", { name: "수정 결과 제목" }),
  ).toHaveValue("선행연구 비교표 보완");
});

test("검토 요청은 예전 화면으로 가지 않고 그 자리의 창에서 만든다(01 §3.3)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/r");
  await page
    .getByRole("link", { name: /연구 도구 사용 경험/ })
    .first()
    .click();
  const base = new URL(page.url()).pathname;
  // 예전 만들기 주소(피드백 상세의 '교수에게 보내기'와 같은 꼴)는 미팅 검토 보기 위의 창으로 엽니다.
  await page.goto(`${base}/reviews?new=1`);
  await expect(page).toHaveURL(new RegExp(`${base}/meetings\\?type=review$`));
  await page.getByRole("button", {name: /수정 결과.*(지난 의견|요청에 담겼어요)/}).click();
  const dialog = page.getByRole("dialog", { name: "교수님께 보내기" });
  await expect(dialog).toBeVisible();
  await dialog
    .getByRole("textbox", { name: "검토 요청 제목" })
    .fill("비교표 검토");
  await dialog.getByText("선행연구 비교표 보완", { exact: true }).click();
  await expect(dialog.getByRole("checkbox", { name: /선행연구 비교표 보완/ })).toBeChecked();
  await dialog.getByRole("button", { name: /공유할 내용 확인/ }).click();
  await expect(page.getByRole("dialog", { name: "공유할 내용 확인" }).locator("dl dt"))
    .toHaveText(["받는 교수님", "파일", "보이는 것"]);
  await page.getByRole("button", { name: /검토 링크 만들기/ }).click();
  await expect(page).toHaveURL(/\/reviews\/[^/?]+/);
});

test("새 연구에서 받은 피드백을 할 일로 옮기고 원고를 고쳐 검토 링크를 만든다", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/r/new");
  const intro = page.getByRole("button", { name: "소개 건너뛰기" });
  const name = page.getByPlaceholder("예: 대학원생의 연구 도구 사용 경험");
  await expect(intro.or(name)).toBeVisible();
  if (await intro.isVisible()) await intro.click();
  await name.fill("검수용 신규 연구");
  await page.getByRole("button", { name: "다음", exact: true }).click();
  await page.getByRole("button", { name: "연구 시작하기" }).click();
  await expect(page).toHaveURL(/\/r\/[0-9a-f-]{36}$/);
  const base = new URL(page.url()).pathname;

  await page.goto(`${base}/meetings?new=written`);
  const written = page.getByRole("dialog", { name: "서면 피드백 붙여넣기" });
  await written
    .getByRole("textbox", { name: "제목" })
    .fill("비교표 미팅 후 받은 의견");
  await written
    .getByRole("textbox", { name: "내용" })
    .fill("비교 기준마다 출처를 적어 주세요.");
  await written.getByRole("button", { name: "저장", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "비교표 미팅 후 받은 의견" }),
  ).toBeVisible();
  // D26: 정리할 것이 남은 서면 피드백은 정리 탭으로 열려요. 피드백 옆 할 일 추가는 기록 탭의 오른쪽 열에 있어요.
  await page.getByRole("tab", { name: "기록", exact: true }).click();
  // 회차 목록과 옆 창이 함께 열린 좁은 본문에서는 구역마다 작은 단추로 접혀 있어요(D9, N27).
  const fold = page
    .getByRole("group", { name: "요약과 피드백" })
    .getByRole("button", { name: /^피드백/ });
  const side = page.getByRole("complementary", { name: "요약과 할 일" });
  const add = side.getByRole("button", { name: "추가", exact: true });
  await expect(fold.or(add).first()).toBeVisible();
  if (await fold.isVisible()) await fold.click();
  // 피드백·할 일·결정·질문은 [추가] 하나에 모여 있어요(N31).
  await add.click();
  await page.getByRole("menuitem", { name: "할 일 추가" }).click();
  const task = side.getByRole("textbox", { name: "새 할 일 제목" });
  // 메뉴가 닫히면 초점이 새로 열린 칸으로 와서 바로 적을 수 있어요.
  await expect(task).toBeFocused();
  await task.fill("비교 기준 출처 확인");
  await task.press("Enter");
  // D28: 기록 탭은 빠르게 더하기만 하고 목록은 정리 탭·할 일 화면에서 봐요. 저장은 할 일 화면에서 확인합니다.
  await expect(task).toHaveValue("");
  await page.goto(`${base}/tasks`);
  await expect(
    page.getByText("비교 기준 출처 확인", { exact: true }).first(),
  ).toBeVisible();

  await page.goto(`${base}/docs?new=doc`);
  const newDoc = page.getByRole("dialog", { name: "새 글" });
  await newDoc
    .getByRole("textbox", { name: "제목", exact: true })
    .fill("비교표 원고");
  await newDoc.getByRole("button", { name: "만들기", exact: true }).click();
  const body = page.locator(".rms-document-editor");
  await body.fill("비교 기준과 출처를 표에 함께 적었습니다.");
  const saveStatus = page.locator(".editor-save");
  await expect(saveStatus).toContainText("저장하지 않은 내용");
  await page.keyboard.press("Control+s");
  await expect(saveStatus).toContainText("저장됨");
  await page.reload();
  await expect(body).toHaveText("비교 기준과 출처를 표에 함께 적었습니다.");
  await expect(saveStatus).toContainText("저장됨");

  // 수정 결과가 없는 연구의 검토 요청은 첫 원고 창으로 열려요(D18 시안 A).
  // 고친 원고를 수정 결과로 보내려면 먼저 수정 결과를 쓰고(⌘K '수정 결과 작성'과 같은 주소), 그다음 검토를 요청해요.
  const docUrl = page.url();
  await page.goto(`${docUrl}${docUrl.includes("?") ? "&" : "?"}new=result`);
  const result = page.getByRole("dialog", { name: "수정 결과 작성" });
  await result.getByRole("textbox", { name: /제목/ }).fill("비교표 출처 보완");
  await result
    .getByRole("textbox", { name: /수정한 내용/ })
    .fill("비교 기준별로 출처를 표에 기재했습니다.");
  await result.getByRole("button", { name: "새 PDF 올리기" }).click();
  await result
    .locator('input[type="file"]')
    .setInputFiles(
      fileURLToPath(
        new URL("../public/demo/research-sample.pdf", import.meta.url),
      ),
    );
  await result.getByRole("button", { name: "올리기", exact: true }).click();
  await expect(result.getByText(/research-sample.pdf · v1/)).toBeVisible();
  await result.getByRole("textbox", { name: "볼 위치" }).fill("첫 페이지 표 1");
  await result.getByRole("button", { name: /저장/ }).click();
  await expect(result).toBeHidden();

  await page.goto(`${docUrl}${docUrl.includes("?") ? "&" : "?"}new=review`);
  await expect(
    page.getByRole("dialog", { name: "무엇을 검토받을까요?" }),
  ).toBeVisible();
  await page.getByRole("button", { name: /수정 결과.*(지난 의견|요청에 담겼어요)/ }).click();
  const send = page.getByRole("dialog", { name: "교수님께 보내기" });
  await send
    .getByRole("textbox", { name: "검토 요청 제목" })
    .fill("비교표 확인 요청");
  await send
    .getByRole("textbox", { name: "교수 계정 이메일" })
    .fill("advisor@example.test");
  const pick = send
    .locator(".review-pick-row")
    .filter({ hasText: "비교표 출처 보완" })
    .getByRole("checkbox");
  await pick.check();
  await expect(pick).toBeChecked();
  await send.getByRole("button", { name: /공유할 내용 확인/ }).click();
  await expect(page.getByRole("dialog", { name: "공유할 내용 확인" }).locator("dl dt"))
    .toHaveText(["받는 교수님", "파일", "보이는 것"]);
  await page.getByRole("button", { name: /검토 링크 만들기/ }).click();
  await expect(page).toHaveURL(/\/reviews\/[^/?]+/);
  await expect(
    page.getByText("비교표 출처 보완", { exact: true }).first(),
  ).toBeVisible();
});

test("미팅 머리의 녹음 시작은 바로 동의 창을 열고, 기록 탭으로 돌아와도 다시 시작하지 않는다", async ({
  page,
}) => {
  await page.goto("/r");
  await page
    .getByRole("link", { name: new RegExp(RESEARCH) })
    .first()
    .click();
  await page
    .getByRole("navigation", { name: "주요 메뉴" })
    .first()
    .getByRole("link", { name: /^미팅/ })
    .click();
  // 미팅을 누르면 다음 미팅이 바로 열려요(D-DS-33).
  await expect(page.getByRole("heading", { name: /제6차 논문 지도/ })).toBeVisible();
  await page.getByRole("button", { name: "녹음 시작" }).first().click();
  const consent = page.getByRole("dialog", { name: "녹음을 시작할까요?" });
  await expect(consent).toBeVisible();
  await consent.getByRole("button", { name: "취소" }).click();
  await expect(consent).toBeHidden();
  await page.getByRole("tab", { name: "준비" }).click();
  await expect(page.getByRole("tab", { name: "준비" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await page.getByRole("tab", { name: "기록" }).click();
  await expect(page.locator(".recording-panel")).toBeVisible();
  await page.waitForTimeout(300);
  await expect(consent).toBeHidden();
});

test("큰 화면에서도 달력의 일정을 눌러 미팅으로 간다", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 2560, height: 1440 });
  await page.goto("/r");
  await page
    .getByRole("link", { name: new RegExp(RESEARCH) })
    .first()
    .click();
  await page.waitForURL(/\/r\/[0-9a-f-]{36}$/);
  await page.goto(`${page.url()}/flow?tab=calendar`);
  await page.locator(".rms-calendar").getByText("제6차 논문 지도").first().click();
  await expect(page).toHaveURL(/\/meetings\/[0-9a-f-]{36}/);
  expect(errors).toEqual([]);
});
