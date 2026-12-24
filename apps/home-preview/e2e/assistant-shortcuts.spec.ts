import { mkdirSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import {
  OWNER,
  RESEARCH_ID,
  WORKSPACE,
  mockServer,
  signInAs,
} from "./support/supabase-mock";

const OLDER_DOC = {
  id: "00000000-0000-4000-8000-000000000101",
  researchId: RESEARCH_ID,
  createdBy: OWNER.id,
  createdAt: "2026-11-01T00:00:00Z",
  updatedAt: "2026-11-05T00:00:00Z",
  type: "manuscript",
  title: "예전 초고",
  revision: 1,
  visibility: "private",
  text: "예전 원고 본문입니다.",
  content: {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [{ type: "text", text: "예전 원고 본문입니다." }],
      },
    ],
  },
};

const LATEST_DOC = {
  id: "00000000-0000-4000-8000-000000000102",
  researchId: RESEARCH_ID,
  createdBy: OWNER.id,
  createdAt: "2026-11-10T00:00:00Z",
  updatedAt: "2026-12-02T12:00:00Z",
  type: "manuscript",
  title: "최근 고친 원고",
  revision: 2,
  visibility: "private",
  text: "본문에서 선행 연구를 인용했어요 (Lee, 2024).",
  content: {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [
          {
            type: "text",
            text: "본문에서 선행 연구를 인용했어요 (Lee, 2024).",
          },
        ],
      },
    ],
  },
};

const MODELS = [
  {
    id: "gemini-3.8-flash",
    label: "Gemini 3.8 Flash",
    provider: "google",
    description: "일반 대화와 기록 정리에 추천해요.",
    recommended: true,
    thinking: ["high", "medium", "low"],
  },
];

const CREDITS = {
  total: 0,
  complete: 0,
  failed: 0,
  running: 0,
  cancelled: 0,
  limit: 100,
  windowHours: 24,
  perMinuteLimit: 6,
  credits: {
    balance: 19990,
    allowance: 20000,
    reserved: 0,
    used: 10,
    grant: 0,
    resetsAt: "2026-12-01T00:00:00Z",
    ledger: [],
  },
};

const SHOTS_DIR = "test-results/w-shots";

async function setup(
  page: Page,
  baseURL: string,
  options: {
    width: number;
    height: number;
    theme: "light" | "dark";
    documents?: (typeof LATEST_DOC)[];
  },
) {
  mkdirSync(SHOTS_DIR, { recursive: true });
  await page.setViewportSize({ width: options.width, height: options.height });
  await page.emulateMedia({
    colorScheme: options.theme,
    reducedMotion: "reduce",
  });
  await page
    .context()
    .addCookies([{ name: "margin-theme", value: options.theme, url: baseURL }]);

  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 160)));
  page.on("console", (m) => {
    if (m.type() === "error" && !/Failed to load resource/.test(m.text()))
      errors.push(m.text().slice(0, 160));
  });

  await signInAs(page, OWNER);
  const server = await mockServer(page);
  const documents = options.documents ?? [OLDER_DOC, LATEST_DOC];
  let aiPostCount = 0;
  let scholarCount = 0;

  server.rpc("rms_bootstrap", () => ({
    ...WORKSPACE,
    documents,
    citationChecks: [],
  }));
  server.rpc("rms_ai_usage", () => CREDITS);
  server.rpc(
    "rms_save_record",
    (body) => (body as { p_value: unknown }).p_value,
  );
  server.fn("ai-assist", async (_body, route) => {
    if (route.request().method() === "GET") return { models: MODELS };
    aiPostCount += 1;
    return { runId: "unexpected", candidates: [], answer: "unexpected" };
  });
  server.fn("scholar", async () => {
    scholarCount += 1;
    return { works: [] };
  });

  return {
    errors,
    server,
    aiPostCount: () => aiPostCount,
    scholarCount: () => scholarCount,
  };
}

const composer = (page: Page) => page.locator("[data-kokonut-composer]");
const composerInput = (page: Page) =>
  composer(page).getByRole("textbox", { name: "연구 도우미에게 질문" });

async function openAssistantTab(page: Page, phone: boolean) {
  if (phone) {
    const tab = page
      .locator(".ia-layer-head")
      .getByRole("tab", { name: "연구 도우미" });
    if (await tab.isVisible().catch(() => false)) {
      await tab.click();
    } else {
      await page.getByRole("button", { name: "연구 도우미" }).click();
    }
  } else {
    const railButton = page
      .getByRole("toolbar", { name: "옆 창 열기" })
      .getByRole("button", { name: "연구 도우미" });
    const pressed = await railButton.getAttribute("aria-pressed");
    if (pressed !== "true") await railButton.click();
  }
  await expect(composerInput(page)).toBeVisible();
}

for (const profile of [
  { name: "1440-light", width: 1440, height: 900, theme: "light" as const, phone: false },
  { name: "390-dark", width: 390, height: 844, theme: "dark" as const, phone: true },
]) {
  test(`도우미 /논문 찾기·/인용 점검 바로가기 (${profile.name})`, async ({
    page,
    baseURL,
  }) => {
    const ctx = await setup(page, baseURL!, profile);
    await page.goto(`/r/${RESEARCH_ID}?panel=assistant`);
    await expect(composerInput(page)).toBeVisible();

    if (profile.phone) {
      await expect(page.locator(".ia-panel-frame[data-layer]")).toBeVisible();
    }

    // 1. `/` 목록에 두 바로가기가 이름으로 보이고, 설명은 낭독과 아래 한 줄이 맡는다.
    await composerInput(page).fill("/");
    const paperOption = page.getByRole("option", { name: /^논문 찾기/ });
    const citationOption = page.getByRole("option", { name: /^인용 점검/ });
    await paperOption.scrollIntoViewIfNeeded();
    await expect(paperOption).toBeVisible();
    await expect(paperOption).toHaveAttribute(
      "aria-description",
      "자료 탭에서 영어 검색어로 논문을 찾아요",
    );
    await citationOption.scrollIntoViewIfNeeded();
    await expect(citationOption).toBeVisible();
    await expect(citationOption).toHaveAttribute(
      "aria-description",
      "글 편집 화면의 인용 탭을 열어요",
    );
    await page.screenshot({
      path: `${SHOTS_DIR}/shortcuts-menu-${profile.name}.png`,
    });

    // 2. `/논문 찾기` + 영어 검색어: 자료 탭의 논문 찾기가 열리고 검색어가 채워지지만 검색·AI는 실행하지 않는다.
    await composerInput(page).fill("/논문 찾기 attention mechanism");
    await expect(paperOption).toBeVisible();
    await paperOption.click();

    const materialsRegion = page.getByRole("region", { name: "자료" });
    await expect(materialsRegion).toBeVisible();
    const scholarInput = materialsRegion.getByRole("searchbox", {
      name: "논문 검색어",
    });
    await expect(scholarInput).toBeVisible();
    await expect(scholarInput).toHaveValue("attention mechanism");
    if (profile.phone) {
      await expect(page.locator(".ia-panel-frame[data-layer]")).toBeVisible();
    }
    await page.screenshot({
      path: `${SHOTS_DIR}/shortcut-paper-search-${profile.name}.png`,
    });

    expect(ctx.aiPostCount()).toBe(0);
    expect(ctx.scholarCount()).toBe(0);

    // 입력창 내용이 지워지지 않았는지 확인 + 한글 검색어로 다시 실행
    await openAssistantTab(page, profile.phone);
    await expect(composerInput(page)).toHaveValue(
      "/논문 찾기 attention mechanism",
    );

    await composerInput(page).fill("/논문 찾기 생성형 인공지능");
    await expect(paperOption).toBeVisible();
    await paperOption.click();
    await expect(scholarInput).toBeVisible();
    await expect(scholarInput).toHaveValue("생성형 인공지능");
    await expect(
      materialsRegion.getByText(
        "논문은 영어 제목이나 키워드, DOI로 검색해 주세요.",
      ),
    ).toBeVisible();
    expect(ctx.aiPostCount()).toBe(0);
    expect(ctx.scholarCount()).toBe(0);

    // 3. 홈(글 편집 화면 아님)에서 `/인용 점검`: 가장 최근 고친 글 편집 화면으로 이동해 인용 탭을 연다.
    await openAssistantTab(page, profile.phone);
    await composerInput(page).fill("/인용 점검");
    await expect(citationOption).toBeVisible();
    await citationOption.click();

    await expect(page).toHaveURL(
      new RegExp(`/r/${RESEARCH_ID}/docs/w/${LATEST_DOC.id}$`),
    );
    const citationRegion = page
      .locator("#margin-panel")
      .getByRole("region", { name: "인용", exact: true });
    await expect(citationRegion).toBeVisible();
    if (profile.phone) {
      await expect(page.locator(".ia-panel-frame[data-layer]")).toBeVisible();
    }
    await page.screenshot({
      path: `${SHOTS_DIR}/shortcut-citations-${profile.name}.png`,
    });
    expect(ctx.aiPostCount()).toBe(0);

    // 입력창 내용이 유지되는지 확인 + 이미 글 편집 화면인 상태에서 `/인용 점검` 재실행
    await openAssistantTab(page, profile.phone);
    await expect(composerInput(page)).toHaveValue("/인용 점검");
    await composerInput(page).fill("/인용");
    await expect(citationOption).toBeVisible();
    await citationOption.click();
    await expect(page).toHaveURL(
      new RegExp(`/r/${RESEARCH_ID}/docs/w/${LATEST_DOC.id}$`),
    );
    await expect(citationRegion).toBeVisible();
    expect(ctx.aiPostCount()).toBe(0);
    expect(ctx.errors).toEqual([]);
  });
}

test("글이 하나도 없으면 /인용 점검은 토스트만 보이고 AI를 부르지 않는다", async ({
  page,
  baseURL,
}) => {
  const ctx = await setup(page, baseURL!, {
    width: 1440,
    height: 900,
    theme: "light",
    documents: [],
  });
  await page.goto(`/r/${RESEARCH_ID}?panel=assistant`);
  await expect(composerInput(page)).toBeVisible();

  await composerInput(page).fill("/인용 점검");
  await page.getByRole("option", { name: /^인용 점검/ }).click();

  await expect(
    page.getByText("인용을 점검할 글이 아직 없어요.", { exact: true }),
  ).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`/r/${RESEARCH_ID}$`));
  await expect(composerInput(page)).toHaveValue("/인용 점검");
  expect(ctx.aiPostCount()).toBe(0);
  expect(ctx.errors).toEqual([]);
});
