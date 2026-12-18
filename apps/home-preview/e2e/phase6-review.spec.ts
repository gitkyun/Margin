import { expect, test } from "@playwright/test";
import {
  GUEST,
  mockServer,
  OWNER,
  RESEARCH_ID,
  signInAs,
  WORKSPACE,
} from "./support/supabase-mock";

test("좁은 피드백 상세에서 긴 녹음의 눈금과 반복 재생 버튼을 확인한다", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await signInAs(page, OWNER);
  const server = await mockServer(page);
  const feedback = WORKSPACE.feedback.find((item) => item.meetingId)!;
  const recording = {
    id: "16d5aef6-b539-4ff5-8432-48adb3f267dd",
    researchId: RESEARCH_ID,
    meetingId: feedback.meetingId,
    createdBy: OWNER.id,
    createdAt: feedback.createdAt,
    updatedAt: feedback.updatedAt,
    title: "미팅 음성",
    fileName: "meeting.webm",
    storagePath: `${OWNER.id}/meeting.webm`,
    mimeType: "audio/webm",
    size: 1000,
    duration: 180,
    visibility: "private",
  };
  server.rpc("rms_bootstrap", () => ({
    ...WORKSPACE,
    feedback: [{
      ...feedback,
      audioSource: {
        meetingId: feedback.meetingId,
        recordingId: recording.id,
        startMs: 1000,
        endMs: 160000,
      },
    }],
    recordings: [recording],
  }));
  await page.goto(`/r/${RESEARCH_ID}/feedback?detail=feedback:${feedback.id}`);
  const detail = page.getByRole("complementary", { name: "항목 상세" });
  const toggle = detail.getByRole("button", { name: "반복 재생" });
  await expect(toggle).toBeVisible();
  const labels = detail.locator(".clip-ruler-label:visible");
  await expect(labels).toHaveCount(3);
  const gaps = await labels.evaluateAll((elements) =>
    elements.slice(1).map((label, index) =>
      label.getBoundingClientRect().left - elements[index].getBoundingClientRect().right,
    ),
  );
  expect(Math.min(...gaps)).toBeGreaterThan(0);
  await expect(detail.getByText("/ 2:40.5", { exact: false })).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(detail.getByRole("link", { name: "전체 녹음으로 이동" }))
    .toHaveAttribute("href", new RegExp(`#audio-${recording.id}$`));
});

test("지정 교수 겸 공동편집자는 답장을 쓰고 발신 도구는 보지 않는다", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signInAs(page, GUEST);
  const server = await mockServer(page);
  const review = {
    ...WORKSPACE.reviews[0],
    professorId: GUEST.id,
    professorEmail: GUEST.email,
  };
  server.rpc("rms_bootstrap", () => ({
    ...WORKSPACE,
    reviews: [review],
    members: [
      {
        id: "00000000-0000-4000-8000-0000000000ab",
        researchId: RESEARCH_ID,
        userId: GUEST.id,
        role: "editor",
        name: GUEST.name,
        email: GUEST.email,
        status: "active",
      },
    ],
  }));
  await page.goto("/reviews/" + review.id);
  const response = page.locator(".review-response-form");
  await expect(response).toBeVisible();
  await expect(
    page.getByRole("button", { name: "공유 설정", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "링크 복사", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "다시 확인 요청", exact: true }),
  ).toHaveCount(0);
  await response.getByText("추가 수정 필요", { exact: true }).click();
  const reason = response.getByRole("textbox", { name: "추가로 수정할 내용" });
  await reason.fill("비교 기준의 출처를 보완해 주세요.");
  await response.getByRole("button", { name: "검토 의견 저장" }).click();
  // 수정 의견을 남기면 몇 차 검토에 남겼는지 알려 줘요(07 3-1-9).
  await expect(
    page.getByText("1차 검토에 의견을 남겼어요."),
  ).toBeVisible();
  expect(
    server.calls.find((call) => call.name === "rms_respond")?.body,
  ).toMatchObject({
    p_input: {
      result: "changes_requested",
      comment: "비교 기준의 출처를 보완해 주세요.",
    },
  });
  expect(server.count("rms_set_sharing")).toBe(0);
  expect(server.count("rms_recheck")).toBe(0);

  review.status = "stopped";
  await page.reload();
  await expect(
    page.getByText("이 검토를 열 수 없어요", { exact: true }),
  ).toBeVisible();
  await expect(response).toHaveCount(0);
});
