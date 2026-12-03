import { mkdirSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

// 소개페이지 개편 P0(설계안 5-A): 고른 피드백·방법·할 일·교수 응답이 탭 사이에 유지되고,
// 체험 중에는 AI·저장 호출이 없어야 합니다.
const shots = "test-results/w-shots";

async function noHorizontalOverflow(page: Page) {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1),
  ).toBe(false);
}

for (const [width, theme] of [
  [1440, "light"],
  [390, "dark"],
] as const) {
  test(`홈 체험: 피드백 → 방법 → 할 일 → 원고 → 교수 응답이 이어진다 (${width} ${theme})`, async ({ page }) => {
    mkdirSync(shots, { recursive: true });
    const calls: string[] = [];
    page.on("request", (request) => {
      if (/functions\/v1|\/rest\/v1|\/rpc\//.test(request.url())) calls.push(request.url());
    });
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.getByText("대학원생과 지도교수를 위한 연구 협업")).toBeVisible();
    await page.getByRole("button", { name: "예시로 둘러보기" }).click();
    const demo = page.locator("#demo");
    await expect(demo).toBeFocused();
    const tab = (name: string) => demo.getByRole("tab", { name });

    // 1. 피드백을 고르면 원래 발화가 같이 강조됩니다.
    const feedback = demo.getByRole("button", { name: /비교 기준을 더 분명히 해볼까요\?/ });
    await expect(feedback).toHaveAttribute("aria-pressed", "false");
    await feedback.click({ timeout: 5000 });
    await expect(feedback).toHaveAttribute("aria-pressed", "true");
    await expect(demo.locator(".lp-transcript li[data-active]")).toContainText("02:14");
    await demo.getByRole("button", { name: "이 피드백의 수정 방법 보기" }).click();
    await expect(tab("수정 방법")).toHaveAttribute("aria-selected", "true");

    // 2. 방법을 바꾸면 할 일 초안이 실제로 바뀝니다.
    await expect(demo.getByText("선행연구 5편을 세 기준으로 표에 정리")).toBeVisible();
    await demo.getByRole("radio", { name: /서술 구조부터 정리하기/ }).click();
    await expect(demo.getByText("2장 문단을 기준별 세 문단으로 나누기")).toBeVisible();
    await demo.getByRole("radio", { name: /비교표의 기준부터 정리하기/ }).click();
    await demo.getByRole("button", { name: "이 방법으로 할 일 만들기" }).click();
    await expect(demo.getByRole("status")).toContainText("선행연구의 비교 기준 정리");
    await expect(demo.getByRole("status")).toContainText("12월 2일 미팅 · 02:14");

    // 3. 원고 예시는 고른 방법마다 다릅니다.
    await tab("원고 작성").click();
    await expect(demo).toContainText("준비된 예시예요");
    await expect(demo).toContainText("세 기준으로 비교하였다");
    await tab("수정 방법").click();
    await demo.getByRole("radio", { name: /서술 구조부터 정리하기/ }).click();
    await tab("원고 작성").click();
    await expect(demo).toContainText("세 갈래로 나뉜다");
    await expect(demo).not.toContainText("세 기준으로 비교하였다");

    // 4. 교수 화면: 응답 라벨과 이유 입력
    await tab("교수 검토").click();
    await expect(demo).toContainText("링크를 만든 뒤 복사해서");
    await demo.getByRole("radio", { name: "교수 화면" }).click();
    await expect(demo).toContainText("개인 메모");
    await expect(demo.getByRole("radio", { name: "수정 내용 확인" })).toBeVisible();
    await demo.getByRole("radio", { name: "추가 수정 필요" }).click();
    await demo.getByRole("textbox", { name: "추가로 고칠 이유" }).fill("세 번째 기준을 고른 이유를 더 적어 주세요.");

    // 앞뒤로 옮겨도 선택이 남습니다.
    await tab("미팅 기록").click();
    await expect(feedback).toHaveAttribute("aria-pressed", "true");
    await expect(demo).toContainText("연결된 할 일");
    await tab("교수 검토").click();
    await expect(demo.getByRole("radio", { name: "추가 수정 필요" })).toHaveAttribute("aria-checked", "true");
    await expect(demo.getByRole("textbox", { name: "추가로 고칠 이유" })).toHaveValue("세 번째 기준을 고른 이유를 더 적어 주세요.");

    // 홈의 수정 근거도 같은 방법을 따릅니다.
    await expect(page.locator("#evidence")).toContainText("세 갈래로 나뉜다");
    await expect(page.locator("#review")).toContainText("교수님께 보이는 것");
    await expect(page.getByRole("heading", { name: "다음 미팅의 기록부터 마진에 남겨보세요." })).toBeVisible();

    await noHorizontalOverflow(page);
    expect(calls).toEqual([]);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: `${shots}/intro-home-${width}-${theme}.png`, fullPage: true, animations: "disabled" });
  });
}

for (const view of ["meeting", "ai", "writing", "review"] as const) {
  test(`기능 상세 ${view}: 쪽마다 다른 질문과 대표 조작`, async ({ page }) => {
    mkdirSync(shots, { recursive: true });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`/features?view=${view}`);
    const heading = page.getByRole("heading", { level: 1 });
    const titles = {
      meeting: "미팅의 피드백을 원문과 함께 남겨요.",
      ai: "제안과 가정을 확인하고, 수정 방법을 골라요.",
      writing: "바뀐 문장과 고친 이유를 함께 확인해요.",
      review: "고친 내용을 보내고, 항목마다 응답을 받아요.",
    };
    await expect(heading).toHaveText(titles[view]);
    const stage = page.locator(".lp-tour-stage");
    if (view === "meeting") {
      await stage.getByRole("button", { name: /비교 기준을 더 분명히 해볼까요\?/ }).click();
      await expect(stage.locator(".lp-transcript li[data-active]")).toContainText("02:14");
    }
    if (view === "ai") {
      await stage.getByRole("radio", { name: /서술 구조부터 정리하기/ }).click();
      await expect(stage).toContainText("2장 문단을 기준별 세 문단으로 나누기");
    }
    if (view === "writing") await expect(stage.getByRole("slider")).toBeVisible();
    if (view === "review") {
      await stage.getByRole("radio", { name: "교수 화면" }).click();
      await stage.getByRole("radio", { name: "추가 수정 필요" }).click();
      await expect(stage.getByRole("textbox", { name: "추가로 고칠 이유" })).toBeVisible();
    }
    await expect(page.locator(".lp-tour-steps li")).toHaveCount(5);
    await noHorizontalOverflow(page);
    await page.screenshot({ path: `${shots}/intro-features-${view}.png`, fullPage: true, animations: "disabled" });
  });
}
