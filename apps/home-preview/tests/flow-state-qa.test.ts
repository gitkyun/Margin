import { describe, expect, it } from "vitest";
import { friendlyError, friendlyErrorWith } from "../src/lib/supabase";
import { microphoneErrorMessage } from "../src/lib/recording-errors";
import { offlineBannerText } from "../src/lib/offline-copy";
import { commentDisplayText } from "../src/lib/comment-display";
import { reviewNotifications } from "../src/lib/notifications";
import { feedbackTask, reviewFeedbackIds } from "../src/lib/review-task";
import {
  inHiddenReview,
  requestedResultItems,
  resultCounts,
} from "../src/lib/results-section";
import { unchangedSinceRound } from "../src/lib/recheck-change";
import { reviewListProgress } from "../src/lib/review-progress";
import { recordItems } from "../src/lib/record-view";
import {
  entryFromSelection,
  stripChatHeader,
  titleFromText,
} from "../src/lib/memo-selection";
import { LIST_PAGE, pageGroups } from "../src/lib/list-page";
import { newResultDraft } from "../src/pages/student/result-draft";
import {
  serializeStatus,
  serializeSuggestion,
} from "../src/pages/reviews/suggestion";
import {
  emptyWorkspace,
  type AppUser,
  type Feedback,
  type RevisionResult,
  type Task,
  type WorkspaceData,
} from "../src/lib/domain";

const time = "2026-12-05T01:00:00.000Z";
const student: AppUser = {
  id: "student",
  email: "s@example.test",
  name: "학생",
};
const professor: AppUser = {
  id: "prof",
  email: "p@example.test",
  name: "교수",
};

function result(
  id: string,
  patch: Partial<RevisionResult> = {},
): RevisionResult {
  return {
    id,
    researchId: "research",
    title: "비교표 수정 결과",
    description: "기준 열을 추가했어요.",
    feedbackIds: ["fb1"],
    taskIds: [],
    kind: "document",
    versionId: "v2",
    location: "1쪽",
    createdAt: time,
    updatedAt: time,
    ...patch,
  };
}

/** 학생 연구 · 검토 요청 하나 · 항목 하나 · 1차 응답(추가 수정 필요) */
function reviewData(): WorkspaceData {
  const data = emptyWorkspace();
  data.researches.push({
    id: "research",
    ownerId: student.id,
    name: "연구",
    description: "",
    createdAt: time,
    updatedAt: time,
  });
  data.results.push(result("result1"));
  data.reviews.push({
    id: "request",
    researchId: "research",
    title: "비교표 검토",
    professorId: professor.id,
    professorEmail: professor.email,
    status: "shared",
    createdAt: time,
    updatedAt: time,
  });
  data.reviewItems.push({
    id: "item",
    requestId: "request",
    resultId: "result1",
    title: "비교표 수정 결과",
  });
  data.rounds.push({
    id: "round1",
    requestId: "request",
    itemId: "item",
    number: 1,
    title: "비교표 수정 결과",
    description: "기준 열을 추가했어요.",
    feedbackExcerpt: "",
    versionId: "v2",
    location: "1쪽",
    createdAt: time,
  });
  data.responses.push({
    id: "response1",
    roundId: "round1",
    userId: professor.id,
    result: "changes_requested",
    comment: "기준을 하나 더 보완해 주세요.",
    createdAt: time,
    updatedAt: time,
  });
  return data;
}

describe("QA-40 영어 원문 오류를 한국어로 바꾼다", () => {
  it("저장 공간 부족은 이유·방법·입력 보존을 알린다", () => {
    const message = friendlyError(new Error("Quota exceeded"));
    expect(message).toMatch(/^브라우저 저장 공간이 가득 차서/u);
    expect(message).toContain("입력한 내용은 그대로 있어요.");
    const named = new Error("The quota has been exceeded.");
    named.name = "QuotaExceededError";
    expect(friendlyError(named)).toMatch(/^브라우저 저장 공간/u);
  });
  it("모르는 영어 원문은 기본 문구로, 한국어 문구는 그대로 둔다", () => {
    expect(friendlyError(new Error("Something odd happened"))).toBe(
      "예상하지 못한 문제로 요청을 마치지 못했어요. 잠시 뒤 다시 시도해 주세요. 입력한 내용은 그대로 있어요.",
    );
    expect(friendlyError("TypeError: x is undefined")).toMatch(
      /^예상하지 못한 문제로/u,
    );
    expect(friendlyError(new Error("제목을 입력해 주세요."))).toBe(
      "제목을 입력해 주세요.",
    );
  });
  it("화면별 보존 안내를 붙일 때 같은 말을 두 번 하지 않는다", () => {
    const message = friendlyErrorWith(
      new Error("Quota exceeded"),
      "입력한 메모는 그대로 있어요.",
    );
    expect(message).not.toContain("입력한 내용은 그대로 있어요.");
    expect(message.endsWith("입력한 메모는 그대로 있어요.")).toBe(true);
  });
  it("마이크 오류를 권한·장치 없음·사용 중으로 나눈다", () => {
    const error = (name: string, message: string) =>
      Object.assign(new Error(message), { name });
    expect(
      microphoneErrorMessage(
        error("NotFoundError", "Requested device not found"),
      ),
    ).toMatch(/^마이크를 찾지 못했어요/u);
    expect(
      microphoneErrorMessage(
        error("NotReadableError", "Could not start audio source"),
      ),
    ).toMatch(/^다른 앱이 마이크를 쓰고 있어/u);
    expect(
      microphoneErrorMessage(error("NotAllowedError", "Permission denied")),
    ).toMatch(/^마이크 권한이 꺼져 있어요/u);
    expect(microphoneErrorMessage(error("Error", "Unknown failure"))).toMatch(
      /^예상하지 못한 문제로 녹음을 시작하지 못했어요/u,
    );
    expect(
      microphoneErrorMessage(new Error("이 브라우저에서는 녹음할 수 없어요.")),
    ).toBe("이 브라우저에서는 녹음할 수 없어요.");
  });
});

describe("QA-65 미리보기의 연결 끊김 문구", () => {
  it("미리보기는 계속 저장된다고 알리고, 연결 모드는 다시 저장을 안내한다", () => {
    expect(offlineBannerText(true)).toContain("이 브라우저에 계속 저장돼요");
    expect(offlineBannerText(true)).not.toContain("다시 저장해 주세요");
    expect(offlineBannerText(false)).toContain("연결되면 다시 저장해 주세요");
  });
});

describe("QA-31 제안·핀 꼬리표를 보이지 않게 한다", () => {
  const suggestion = serializeSuggestion(
    { quote: "참여자들은", replacement: "연구 참여자는", reason: "용어 통일" },
    "[p.1 @ 42%,18%]",
  );
  it("수정 제안은 한 줄 요약으로, 처리 답글은 문장으로 바꾼다", () => {
    expect(commentDisplayText(suggestion)).toBe(
      "수정 제안: 참여자들은 → 연구 참여자는",
    );
    expect(commentDisplayText(serializeStatus("applied"))).toBe(
      "수정 제안을 반영했어요.",
    );
    expect(
      commentDisplayText(serializeStatus("declined", "앞 장과 겹쳐요")),
    ).toBe("수정 제안을 반영하지 않았어요. 이유: 앞 장과 겹쳐요");
  });
  it("위치 표시만 빼고 댓글 글은 그대로 둔다. 깨진 제안도 꼬리표·JSON을 숨긴다", () => {
    expect(commentDisplayText("[p.3 @ 10%,20%] 이 표를 고쳐 주세요")).toBe(
      "이 표를 고쳐 주세요",
    );
    expect(commentDisplayText("그냥 댓글이에요")).toBe("그냥 댓글이에요");
    const broken = commentDisplayText(
      '[p.1 @ 1%,2%][suggest]\n수정 제안: a → b\n{"quote":"a"',
    );
    expect(broken).toBe("수정 제안: a → b");
  });
  it("알림의 댓글 발췌에 꼬리표가 남지 않는다", () => {
    const data = reviewData();
    data.comments.push({
      id: "c1",
      roundId: "round1",
      userId: professor.id,
      authorName: "교수",
      body: suggestion,
      resolved: false,
      createdAt: time,
    });
    const event = reviewNotifications(data, student).find(
      (entry) => entry.id === "comment:c1",
    );
    expect(event?.excerpt).toBe("수정 제안: 참여자들은 → 연구 참여자는");
    expect(event?.excerpt).not.toMatch(/\[suggest|"quote"|@ 42%/u);
  });
});

describe("QA-30 교수 응답에서 만든 할 일을 피드백에 잇는다", () => {
  it("차수의 항목 → 수정 결과 → 피드백 id를 찾는다", () => {
    const data = reviewData();
    data.feedback.push({ id: "fb1" } as never);
    expect(reviewFeedbackIds(data, "item")).toEqual(["fb1"]);
    expect(reviewFeedbackIds(data, "missing")).toEqual([]);
  });
  it("공용 할 일 값은 피드백 id와 정리한 설명을 담는다", () => {
    const task = feedbackTask("research", {
      title: "  ‘비교표’ 추가 수정  ",
      description: "기준을 보완해 주세요.",
      feedbackIds: ["fb1"],
    });
    expect(task).toMatchObject({
      researchId: "research",
      title: "‘비교표’ 추가 수정",
      description: "기준을 보완해 주세요.",
      feedbackIds: ["fb1"],
      status: "todo",
      visibility: "private",
    });
    expect("documentId" in task).toBe(false);
  });
});

describe("QA-32 공유가 중지돼 볼 수 없는 요청을 '요청 전'으로 보지 않는다", () => {
  it("숨은 요청에 담긴 수정 결과를 알아보고 '요청에 포함'으로 센다", () => {
    const data = emptyWorkspace();
    data.results.push(result("hidden"), result("fresh"));
    data.hiddenReviewResults = [{ resultId: "hidden", status: "stopped" }];
    expect(inHiddenReview(data.hiddenReviewResults, ["hidden"])).toBe(true);
    expect(inHiddenReview(data.hiddenReviewResults, ["fresh"])).toBe(false);
    expect(inHiddenReview(undefined, ["hidden"])).toBe(false);
    expect(
      resultCounts(data.results, requestedResultItems(data), "research"),
    ).toEqual({ pending: 1, requested: 1, archived: 0 });
  });
});

describe("QA-41 바뀐 것 없는 다시 확인 요청", () => {
  it("같은 버전·같은 설명이면 경고 대상, 하나라도 다르면 아니다", () => {
    const round = { versionId: "v2", description: "기준 열을 추가했어요." };
    expect(unchangedSinceRound(round, result("r"))).toBe(true);
    expect(
      unchangedSinceRound(
        round,
        result("r", { description: " 기준 열을  추가했어요. " }),
      ),
    ).toBe(true);
    expect(unchangedSinceRound(round, result("r", { versionId: "v3" }))).toBe(
      false,
    );
    expect(
      unchangedSinceRound(
        round,
        result("r", { description: "출처를 달았어요." }),
      ),
    ).toBe(false);
    expect(unchangedSinceRound(undefined, result("r"))).toBe(false);
  });
});

describe("QA-42 검토 목록은 최근 차수 기준으로 센다", () => {
  it("1차 응답 뒤 2차를 만들면 응답 0/1, 결과는 차수별로 갈린다", () => {
    const data = reviewData();
    expect(reviewListProgress(data, "request")).toEqual({
      answered: 1,
      total: 1,
      state: "changes",
    });
    data.rounds.push({ ...data.rounds[0], id: "round2", number: 2 });
    expect(reviewListProgress(data, "request")).toEqual({
      answered: 0,
      total: 1,
      state: "waiting",
    });
    data.responses.push({
      ...data.responses[0],
      id: "response2",
      roundId: "round2",
      result: "confirmed",
      comment: "",
    });
    expect(reviewListProgress(data, "request").state).toBe("confirmed");
  });
});

describe("QA-64 기록 옆 '피드백·할 일' 수는 피드백도 센다", () => {
  it("피드백만 있어도 남은 수와 전체 수에 들어간다", () => {
    const feedback = (id: string, status: Feedback["status"]): Feedback =>
      ({
        id,
        researchId: "research",
        meetingId: "m1",
        title: id,
        body: "",
        notes: "",
        status,
        createdAt: time,
        updatedAt: time,
      }) as Feedback;
    const task = {
      id: "t1",
      researchId: "research",
      title: "할 일",
      description: "",
      status: "done",
      dueDate: null,
      priority: "normal",
      feedbackIds: ["f1"],
      createdAt: time,
      updatedAt: time,
    } as Task;
    const items = recordItems(
      { id: "m1" },
      {
        feedback: [feedback("f1", "unprocessed"), feedback("f2", "recorded")],
        decisions: [],
        questions: [],
        tasks: [task],
      },
    );
    expect(items.openFeedback).toBe(1);
    expect(items.remaining + items.openFeedback).toBe(1);
    expect(items.tasks.length + items.feedback.length).toBe(3);
  });
});

describe("QA-60 카톡 머리를 제목에서 뺀다", () => {
  it("말한 사람·시각 머리를 빼고 본문은 그대로 둔다", () => {
    expect(
      stripChatHeader("[김교수] [오후 3:13] 비교 기준을 더 분명하게"),
    ).toBe("비교 기준을 더 분명하게");
    expect(stripChatHeader("[나] [3:20 PM] 네 교수님")).toBe("네 교수님");
    expect(stripChatHeader("[오후 3:14] 표 3의 출처")).toBe("표 3의 출처");
    expect(stripChatHeader("[p.3] 그대로")).toBe("[p.3] 그대로");
    expect(stripChatHeader("[김교수] [오후 3:13]")).toBe(
      "[김교수] [오후 3:13]",
    );
    const draft = entryFromSelection(
      "[김교수] [오후 3:13] 비교 기준을 더 분명하게 해 주세요.\n연구 목적으로 나눠 보세요.",
    );
    expect(draft?.title).toBe("비교 기준을 더 분명하게 해 주세요.");
    expect(draft?.body.startsWith("[김교수] [오후 3:13]")).toBe(true);
    expect(
      titleFromText("[김교수] [오후 3:14] 표 3을 APA 7판으로\n둘째 줄"),
    ).toBe("표 3을 APA 7판으로");
  });
  it("이미 머리가 붙은 피드백에서 만든 수정 결과 제목도 정리한다", () => {
    const draft = newResultDraft("research", {
      feedback: {
        id: "f",
        title: "[김교수] [오후 3:13] 비교 기준",
      } as Feedback,
    });
    expect(draft.title).toBe("비교 기준 수정 결과");
  });
});

describe("QA-63 긴 목록은 50줄씩 그린다", () => {
  it("묶음을 건너 앞에서부터 50줄만 남기고 나머지 수를 알려 준다", () => {
    const groups = [
      { key: "a", tasks: Array.from({ length: 3 }, (_, i) => `a${i}`) },
      { key: "b", tasks: Array.from({ length: 120 }, (_, i) => `b${i}`) },
      { key: "c", tasks: ["c0"] },
    ];
    const page = pageGroups(groups, (group) => group.tasks, LIST_PAGE);
    expect(page.total).toBe(124);
    expect(page.hidden).toBe(74);
    expect(page.groups.map((entry) => entry.group.key)).toEqual(["a", "b"]);
    expect(page.groups[1].items).toHaveLength(47);
    const more = pageGroups(groups, (group) => group.tasks, LIST_PAGE * 3);
    expect(more.hidden).toBe(0);
    expect(more.groups.map((entry) => entry.items.length)).toEqual([3, 120, 1]);
  });
});

describe("리뷰 지적 보완 (2026-12-05)", () => {
  it("볼 수 없는 피드백 id는 할 일 연결에서 뺍니다", () => {
    const ids = reviewFeedbackIds(
      {
        reviewItems: [{ id: "item1", resultId: "res1" }],
        results: [{ id: "res1", feedbackIds: ["fb-mine", "fb-hidden"] }],
        feedback: [{ id: "fb-mine" }],
      } as never,
      "item1",
    );
    expect(ids).toEqual(["fb-mine"]);
  });

  it("오전·오후가 없는 시각 표시는 사람이 쓴 제목으로 보고 그대로 둡니다", () => {
    expect(stripChatHeader("[14:00] 교수님 면담")).toBe("[14:00] 교수님 면담");
    expect(stripChatHeader("[중요] [10:30] 발표 준비")).toBe("[중요] [10:30] 발표 준비");
    expect(stripChatHeader("[김교수] [오후 3:13] 비교 기준")).toBe("비교 기준");
  });
});
