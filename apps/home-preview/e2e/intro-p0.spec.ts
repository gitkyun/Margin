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

test("미팅 예시를 재생하면 받아쓴 글이 음성에 맞춰 열린다", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const demo = page.locator(".lp-voice");
  const glass = demo.locator(".lp-voice-glass");
  await demo.scrollIntoViewIfNeeded();
  const closedWidth = (await glass.boundingBox())!.width;
  await demo.getByRole("button", { name: "재생", exact: true }).click();
  await expect(demo.getByRole("heading", { name: "예시에서 받아쓴 글" })).toBeVisible();
  expect((await glass.boundingBox())!.width).toBeGreaterThan(closedWidth);
  await expect(demo.locator(".lp-voice-transcript li")).toHaveCount(1);
  await demo.locator("audio").evaluate((audio) => { audio.currentTime = 13; });
  await expect(demo.locator(".lp-voice-transcript li")).toHaveCount(3);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(demo.locator(".lp-voice-transcript li").last()).toBeVisible();
  await noHorizontalOverflow(page);
});

test("명시적으로 마이크를 켜면 브라우저가 준 받아쓰기 결과를 보여 준다", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "SpeechRecognition", {
      value: class {
        onstart?: () => void;
        onresult?: (event: object) => void;
        onend?: () => void;
        start() {
          this.onstart?.();
          this.onresult?.({ results: [{ isFinal: true, 0: { transcript: "비교 기준을 적어 주세요." } }] });
          document.documentElement.dataset.microphoneStarted = "true";
        }
        stop() { this.onend?.(); }
        abort() { this.onend?.(); }
      },
    });
  });
  await page.goto("/");
  const demo = page.locator(".lp-voice");
  await demo.getByText("내 목소리로 해보기").click();
  await expect(page.locator("html")).not.toHaveAttribute("data-microphone-started", "true");
  await demo.getByRole("button", { name: "마이크 켜기" }).click();
  await expect(demo.getByText("비교 기준을 적어 주세요.")).toBeVisible();
  await demo.getByRole("button", { name: "받아쓰기 멈추기" }).click();
  await expect(demo.getByRole("status")).toContainText("받아쓰기를 마쳤어요.");
});

test("첫 화면은 데스크톱에서 예시를 옆에, 휴대폰에서는 먼저 누를 수 있게 보여 준다", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const copy = page.locator(".lp-hero-copy");
  const stage = page.locator(".lp-hero-stage");
  const feedback = stage.getByRole("button", { name: /비교 기준을 더 분명히 해볼까요\?/ });
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(feedback).toBeInViewport();
  expect((await stage.boundingBox())!.x).toBeGreaterThan((await copy.boundingBox())!.x);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(feedback).toBeInViewport();
  expect((await stage.boundingBox())!.y).toBeGreaterThan((await copy.boundingBox())!.y);
  await feedback.click();
  await expect(stage.locator(".lp-transcript li[data-active]")).toContainText("02:14");
  await stage.getByRole("tab", { name: "미팅 기록" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(stage.getByRole("tab", { name: "수정 방법" })).toBeFocused();
  await expect(stage.getByRole("tab", { name: "수정 방법" })).toHaveAttribute("aria-selected", "true");
  await noHorizontalOverflow(page);
});

test("휴대폰에서 손잡이를 끌지 않고 원고 버전을 읽을 수 있다", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/features?view=writing");
  const stage = page.locator(".lp-tour-stage");
  const before = stage.getByRole("radio", { name: "이전 버전" });
  const after = stage.getByRole("radio", { name: "수정 버전" });
  await expect(before).toHaveAttribute("aria-checked", "true");
  await expect(stage.getByText("기준 없이 나열한 문단")).toBeVisible();
  await after.click();
  await expect(after).toHaveAttribute("aria-checked", "true");
  await expect(stage.getByText(/세 기준으로 비교하였다/)).toBeVisible();
  await expect(stage.getByText("기준 없이 나열한 문단")).toBeHidden();
});

test("휴대폰 메뉴를 Escape로 닫으면 메뉴 버튼으로 돌아간다", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const menu = page.getByRole("button", { name: "메뉴", exact: true });
  await menu.click();
  const nav = page.getByRole("navigation", { name: "서비스 탐색" });
  await expect(nav.getByRole("button", { name: "주요 기능" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await expect(menu).toBeFocused();
});

for (const [lang, colorScheme] of [["ko", "light"], ["ja", "dark"]] as const) {
  test(`공개 화면의 푸터 설정이 카드 안에 들어간다 (${lang})`, async ({ page }) => {
    await page.addInitScript((language) => localStorage.setItem("margin-lang", language), lang);
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await page.evaluate(() => document.fonts.ready);
    const settings = page.locator(".lp-footer-settings");
    for (const width of [360, 390, 767, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await settings.scrollIntoViewIfNeeded();
      const outside = await settings.evaluate((group) => {
        const card = group.closest(".lp-footer-inner")!.getBoundingClientRect();
        return Array.from(group.querySelectorAll("button"), (button) => {
          const bounds = button.getBoundingClientRect();
          return bounds.left < card.left || bounds.right > card.right
            ? button.textContent?.trim()
            : null;
        }).filter(Boolean);
      });
      expect(outside, `${width}px / ${lang}`).toEqual([]);
    }
  });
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
    await expect(page.getByText("논문 지도를 위한 연구 공간")).toBeVisible();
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
    await expect(tab("수정 방법")).toBeFocused();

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
    await expect(page.getByRole("heading", { name: "다음 미팅을 마진에서 준비해요" })).toBeVisible();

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
      meeting: "교수님이 하신 말을 다시 찾아요",
      ai: "내 원고에 맞는 수정 방법을 골라요",
      writing: "어떤 문장을 왜 고쳤는지 남겨요",
      review: "고친 항목마다 교수님 답을 받아요",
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
