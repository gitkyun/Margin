import { test, expect, type Page } from "@playwright/test";
import {
  mockServer,
  signInAs,
  OWNER,
  GUEST,
  WORKSPACE,
  RESEARCH_ID,
} from "./support/supabase-mock";

// 07 기획안 3-1: 미팅·수정 결과 없이 첫 원고 PDF로 검토를 요청하고, 교수님이 그 링크로 가입해 응답한다.
const file = {
  ...WORKSPACE.versions[0],
  fileName: "2장 이론적 배경.pdf",
  size: 1340416,
};
const request = {
  ...WORKSPACE.reviews[0],
  firstManuscript: true,
  title: file.fileName,
  professorId: GUEST.id,
  professorEmail: GUEST.email,
};
const path = "/reviews/" + request.id;
const empty = {
  ...WORKSPACE,
  meetings: [],
  results: [],
  reviews: [],
  reviewItems: [],
  rounds: [],
  responses: [],
  comments: [],
  versions: [file],
};
const received = {
  ...empty,
  researches: [],
  members: [],
  reviews: [request],
  reviewItems: [
    {
      ...WORKSPACE.reviewItems[0],
      requestId: request.id,
      resultId: null,
      title: file.fileName,
    },
  ],
  rounds: [
    {
      ...WORKSPACE.rounds[0],
      number: 1,
      requestId: request.id,
      itemId: WORKSPACE.reviewItems[0].id,
      title: file.fileName,
      description: "",
      feedbackExcerpt: "",
      location: "",
      versionId: file.id,
      fileName: file.fileName,
      storagePath: file.storagePath,
    },
  ],
};

async function capture(page: Page, label: string) {
  if (!process.env.MARGIN_REVIEW_CAPTURE) return;
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: `${process.env.MARGIN_REVIEW_CAPTURE}/${label}.png`,
    animations: "disabled",
  });
}

for (const [width, height] of [
  [390, 844],
  [1440, 900],
  [3840, 2160],
]) {
  for (const theme of ["light", "dark"]) {
    test(`미팅과 수정 결과 없이 PDF로 검토를 요청한다 ${width} ${theme}`, async ({
      page,
      baseURL,
    }) => {
      await page.setViewportSize({ width, height });
      await page
        .context()
        .addCookies([{ name: "margin-theme", value: theme, url: baseURL! }]);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await signInAs(page, OWNER);
      const server = await mockServer(page);
      server.rpc("rms_bootstrap", () => empty);
      server.rpc("rms_create_manuscript", () => request);
      // 어두운 화면 쪽은 복사가 막힌 브라우저로 둡니다(고를 수 있는 주소가 남아야 해요).
      await page.addInitScript((blocked) => {
        Object.defineProperty(navigator, "clipboard", {
          value: {
            writeText: async (url: string) => {
              if (blocked) throw new Error("denied");
              sessionStorage.setItem("test-copy", url);
            },
          },
        });
      }, theme === "dark");
      await page.goto(`/r/${RESEARCH_ID}/meetings`);
      // D17: 미팅이 0건이어도 미팅 목록에 ‘검토 요청’이 있어요(시안 A: 목록 맨 아래).
      await page
        .locator(".record-list-foot")
        .getByRole("button", { name: "검토 요청", exact: true })
        .click({ timeout: 8000 });
      const dialog = page.locator(".manuscript-dialog");
      await expect(dialog.getByText("처음 검토받을 원고")).toBeVisible();
      const shot = (stage: string) =>
        capture(page, `${width}-${theme}-${stage}`);
      await shot("select");
      await dialog.getByText(file.fileName).click();
      await dialog.getByRole("button", { name: "다음", exact: true }).click();
      await expect(
        dialog.getByText(
          "이 이메일로 로그인한 교수님만 PDF 전체를 볼 수 있어요.",
        ),
      ).toBeVisible();
      await dialog
        .getByRole("textbox", { name: "받는 교수님 이메일" })
        .fill(GUEST.email);
      await shot("confirm");
      expect(
        await dialog.evaluate((node) => node.scrollWidth - node.clientWidth),
      ).toBeLessThanOrEqual(1);
      await dialog.getByRole("button", { name: "링크 만들고 복사" }).click();
      const url = baseURL + path;
      if (theme === "dark") {
        await expect(dialog.getByText("링크는 만들었어요")).toBeVisible();
        await expect(
          dialog.getByRole("textbox", { name: "검토 링크" }),
        ).toHaveValue(url);
      } else {
        await expect(dialog.getByText("링크를 복사했어요")).toBeVisible();
        expect(
          await page.evaluate(() => sessionStorage.getItem("test-copy")),
        ).toBe(url);
      }
      await shot("shared");
      expect(server.count("rms_create_manuscript")).toBe(1);
      expect(
        server.calls.find((call) => call.name === "rms_create_manuscript")
          ?.body,
      ).toEqual({
        p_input: {
          researchId: RESEARCH_ID,
          professorEmail: GUEST.email,
          requestKey: expect.any(String),
          versionId: file.id,
        },
      });
      await dialog.getByRole("button", { name: "공유 중지" }).click();
      await page
        .getByRole("alertdialog")
        .getByRole("button", { name: "공유 중지" })
        .click();
      await expect(dialog.getByText("공유를 중지했어요")).toBeVisible();
      expect(server.count("rms_set_sharing")).toBe(1);
      await expect(
        dialog.getByRole("button", { name: "링크 다시 복사" }),
      ).toHaveCount(0);
    });
  }
}

test("교수님은 지정 이메일로 가입하면 연구 만들기를 거치지 않고 같은 첫 원고에 응답한다", async ({
  page,
}) => {
  const server = await mockServer(page);
  server.account(GUEST);
  let linked = false;
  server.rpc("rms_join", () => true);
  server.rpc("rms_manuscript_hint", () => "g•••@example.test");
  server.rpc("rms_claim_manuscript", () => {
    linked = true;
    return "claimed";
  });
  server.rpc("rms_bootstrap", () =>
    linked ? received : { ...empty, researches: [], versions: [] },
  );
  await page.goto(path);
  // 로그인 전에는 파일 이름·본문을 보여 주지 않고, 받는 주소만 가려서 알려 줘요(07 3-1의 6).
  await expect(page.getByText("검토하려면 로그인해 주세요")).toBeVisible();
  await expect(page.getByText(file.fileName)).toHaveCount(0);
  await expect(page.getByText("g•••@example.test")).toBeVisible();
  expect(server.count("rms_bootstrap")).toBe(0);
  // 위쪽 ‘시작하기’로 가입해도 연구 만들기 대신 이 검토로 돌아와요.
  await expect(
    page.locator(".lp-nav-actions").getByRole("link", { name: /시작하기/ }),
  ).toHaveAttribute("href", `/signup?next=${encodeURIComponent(path)}`);
  await page
    .locator(".auth-panel")
    .getByRole("link", { name: "가입하기", exact: true })
    .click();
  await expect(page.getByText("검토할 계정 만들기")).toBeVisible();
  await page.getByLabel("이름", { exact: true }).fill(GUEST.name);
  await page.getByLabel("이메일", { exact: true }).fill(GUEST.email);
  await page.getByLabel("비밀번호", { exact: true }).fill("correct-horse-1!");
  await page.getByRole("button", { name: "가입하기" }).click();
  await expect(page).toHaveURL(new RegExp(path + "$"));
  const form = page.locator(".review-response-form");
  await expect(form.getByText("원고 확인", { exact: true })).toBeVisible();
  await capture(page, "professor");
  await form.getByText("수정 의견 있음", { exact: true }).click();
  // 의견에는 이유가 꼭 있어야 해요(07 3-1의 9).
  await form.getByRole("button", { name: "검토 의견 저장" }).click();
  expect(server.count("rms_respond")).toBe(0);
  await form
    .getByRole("textbox", { name: "수정 의견" })
    .fill("4쪽 표의 출처를 적어 주세요.");
  await form.getByRole("button", { name: "검토 의견 저장" }).click();
  await expect.poll(() => server.count("rms_respond")).toBe(1);
});

test("이미 로그인한 교수님이 로그인 화면의 ‘계속하기’로 들어와도 첫 원고를 이 계정에 잇는다", async ({
  page,
}) => {
  await signInAs(page, GUEST);
  const server = await mockServer(page);
  server.account(GUEST);
  server.rpc("rms_join", () => true);
  let linked = false;
  server.rpc("rms_claim_manuscript", () => {
    linked = true;
    return "claimed";
  });
  server.rpc("rms_bootstrap", () =>
    linked ? received : { ...empty, researches: [], versions: [] },
  );
  // 로그인 화면에서 기록을 먼저 불러오므로, 검토 주소로는 앱 안 이동만 일어나요.
  await page.goto(`/login?next=${encodeURIComponent(path)}`);
  await page.getByRole("link", { name: "계속하기" }).click();
  await expect(page).toHaveURL(new RegExp(path + "$"));
  await expect(
    page.locator(".review-response-form").getByText("원고 확인", { exact: true }),
  ).toBeVisible();
  expect(server.count("rms_claim_manuscript")).toBe(1);
});

test("다른 이메일로 로그인하면 원고를 열지 않고 받는 주소를 확인해 달라고 안내한다", async ({
  page,
}) => {
  await signInAs(page, OWNER);
  const server = await mockServer(page);
  server.account(OWNER);
  server.rpc("rms_join", () => true);
  server.rpc("rms_claim_manuscript", () => "mismatch");
  server.rpc("rms_bootstrap", () => empty);
  await page.goto(path);
  await expect(
    page.getByText("이 검토는 다른 이메일로 요청됐어요"),
  ).toBeVisible();
  await expect(
    page.getByText("학생에게 받는 주소를 확인해 달라고 해 주세요."),
  ).toBeVisible();
  await expect(page.getByText(file.fileName)).toHaveCount(0);
  expect(server.count("rms_claim_manuscript")).toBe(1);
});

// 07 기획안 3-2: 고친 PDF와 바뀐 곳으로 같은 항목의 다음 차수를 만들고, 양쪽 화면이 같은 말로 차수를 보여 준다.
const fixedMaterial = {
  ...WORKSPACE.materials[0],
  id: "5d3b0b3e-0f1e-4c33-9a59-2f3c3b7a1d01",
  title: "2장 이론적 배경_고침",
};
const fixed = {
  ...file,
  id: "6a1f8f8e-3b9e-4b1c-8f0d-0c7c2f3e9a02",
  materialId: fixedMaterial.id,
  number: 1,
  fileName: "2장 이론적 배경_고침.pdf",
  createdAt: "2026-12-12T01:00:00.000Z",
  updatedAt: "2026-12-12T01:00:00.000Z",
};
const firstRound = received.rounds[0];
const opinion = {
  ...WORKSPACE.responses[0],
  roundId: firstRound.id,
  userId: GUEST.id,
  result: "changes_requested",
  comment: "4쪽 표 2에 비교 대상을 적어 주세요.",
  page: 4,
};
const secondRound = {
  ...firstRound,
  id: "7c2e1d0a-9b8f-4e6d-8c5b-4a3f2e1d0c03",
  number: 2,
  description: "표 2에 비교 대상과 선정 기준을 넣었어요.",
  location: "4쪽 표 2",
  versionId: fixed.id,
  fileName: fixed.fileName,
  storagePath: fixed.storagePath,
  createdAt: "2026-12-13T01:00:00.000Z",
};
const sentFirst = {
  ...WORKSPACE,
  results: [],
  reviews: [request],
  reviewItems: received.reviewItems,
  rounds: [firstRound],
  responses: [opinion],
  comments: [],
  materials: [...WORKSPACE.materials, fixedMaterial],
  versions: [file, fixed],
};

test("학생은 고친 PDF와 바뀐 곳으로 2차 검토를 만들고 같은 링크를 다시 복사한다", async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await signInAs(page, OWNER);
  const server = await mockServer(page);
  let rechecked = false;
  server.rpc("rms_bootstrap", () =>
    rechecked ? { ...sentFirst, rounds: [firstRound, secondRound] } : sentFirst,
  );
  server.rpc("rms_recheck_manuscript", () => {
    rechecked = true;
    return secondRound;
  });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (url: string) =>
          sessionStorage.setItem("test-copy", url),
      },
    });
  });
  await page.goto(path);
  await page.getByRole("button", { name: "2차 검토 요청" }).click();
  const dialog = page.getByRole("dialog", { name: "2차 검토 요청" });
  // 지난 차수에 보낸 파일은 다시 고를 수 없어요.
  await expect(
    dialog.getByRole("radio", { name: new RegExp(`^${file.fileName}`) }),
  ).toBeDisabled();
  await expect(dialog.getByText("1차에 보낸 파일")).toBeVisible();
  await dialog.getByText(fixed.fileName).click();
  await dialog.getByRole("button", { name: "요청하고 링크 복사" }).click();
  await expect(
    dialog.getByText("바뀐 곳을 적어 주세요.", { exact: true }),
  ).toBeVisible();
  expect(server.count("rms_recheck_manuscript")).toBe(0);
  await dialog
    .getByRole("textbox", { name: /바뀐 곳/ })
    .fill(secondRound.description);
  await dialog
    .getByRole("textbox", { name: /먼저 볼 위치/ })
    .fill(secondRound.location);
  await capture(page, "recheck-student");
  await dialog.getByRole("button", { name: "요청하고 링크 복사" }).click();
  await expect(
    page.getByText(
      "2차 검토를 요청했어요. 링크를 복사했어요. 교수님께 다시 전달해 주세요.",
    ),
  ).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem("test-copy"))).toBe(
    baseURL + path,
  );
  expect(
    server.calls.find((call) => call.name === "rms_recheck_manuscript")?.body,
  ).toEqual({
    p_input: {
      requestId: request.id,
      itemId: received.reviewItems[0].id,
      afterRoundId: firstRound.id,
      versionId: fixed.id,
      description: secondRound.description,
      location: secondRound.location,
      requestKey: expect.any(String),
    },
  });
  await expect(page.getByLabel("검토, 2차 검토 · 최신")).toBeVisible();
  const position = page.locator(".review-file-heading .review-location");
  await expect(position.locator("span")).toHaveText(["먼저 볼 위치", "4쪽 표 2"]);
  await expect(position.getByRole("button", { name: "4쪽, PDF 4쪽으로 이동" })).toBeVisible();
  await expect(page.getByText(secondRound.description)).toBeVisible();
});

test("교수님은 같은 링크에서 2차를 보고 ‘수정 내용 확인 / 추가 수정 필요’로 답하며, 1차 의견은 남아 있다", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signInAs(page, GUEST);
  const server = await mockServer(page);
  server.rpc("rms_claim_manuscript", () => "claimed");
  server.rpc("rms_bootstrap", () => ({
    ...received,
    rounds: [firstRound, secondRound],
    responses: [opinion],
    versions: [file, fixed],
  }));
  await page.goto(path);
  await expect(page.getByLabel("검토, 2차 검토 · 최신")).toBeVisible();
  const position = page.locator(".review-file-heading .review-location");
  await expect(position.locator("span")).toHaveText(["먼저 볼 위치", "4쪽 표 2"]);
  await expect(position.getByRole("button", { name: "4쪽, PDF 4쪽으로 이동" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "바뀐 곳" })).toBeVisible();
  const form = page.locator(".review-response-form");
  await expect(form.getByText("수정 내용 확인", { exact: true })).toBeVisible();
  await capture(page, "recheck-professor");
  await form.getByText("추가 수정 필요", { exact: true }).click();
  await form.getByRole("button", { name: "검토 의견 저장" }).click();
  expect(server.count("rms_respond")).toBe(0);
  await form
    .getByRole("textbox", { name: "추가로 수정할 내용" })
    .fill("표 2의 출처도 적어 주세요.");
  await form.getByRole("button", { name: "검토 의견 저장" }).click();
  await expect(page.getByText("2차 검토에 의견을 남겼어요.")).toBeVisible();
  expect(
    server.calls.find((call) => call.name === "rms_respond")?.body,
  ).toMatchObject({
    p_input: { roundId: secondRound.id, result: "changes_requested" },
  });
  // 1차 파일과 의견은 그대로 남아 있어요(07 3-2의 4).
  await page.goto(
    `${path}?item=${received.reviewItems[0].id}&round=${firstRound.id}`,
  );
  await expect(page.locator(".review-earlier-note")).toBeVisible();
  await expect(page.getByText(opinion.comment)).toBeVisible();
});
