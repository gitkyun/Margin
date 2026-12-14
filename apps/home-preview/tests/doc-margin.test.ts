import { describe, expect, it } from "vitest";
import {
  blockPlace,
  docBlocks,
  documentFeedback,
  documentTasks,
  isHandled,
  marginGroups,
  taskPlace,
} from "@/lib/doc-margin";
import type { Feedback, Task } from "@/lib/domain";

const task = (id: string, extra: Partial<Task> = {}): Task =>
  ({
    id,
    researchId: "r",
    ownerId: "u",
    createdAt: `2026-11-1${id.length}T00:00:${id}0Z`,
    updatedAt: "",
    title: id,
    description: "",
    status: "todo",
    dueDate: null,
    priority: "normal",
    feedbackIds: [],
    ...extra,
  }) as Task;

const feedback = (id: string, status: Feedback["status"]): Feedback =>
  ({ id, title: id, body: "", status, notes: "" }) as Feedback;

describe("documentTasks", () => {
  it("이 글을 고칠 할 일만, 보관한 것은 빼고 만든 순서로", () => {
    const list = [
      task("2", { documentId: "d" }),
      task("1", { documentId: "d" }),
      task("3", { documentId: "other" }),
      task("4", { documentId: "d", archivedAt: "x" }),
    ];
    expect(documentTasks(list, "d").map((t) => t.id)).toEqual(["1", "2"]);
  });
});

const heading = (text: string) => ({
  type: "heading",
  attrs: { level: 2 },
  content: [{ type: "text", text }],
});
const paragraph = (text: string) => ({
  type: "paragraph",
  content: [{ type: "text", text }],
});
const doc = {
  type: "doc",
  content: [
    paragraph("들어가는 말"),
    heading("1. 서론"),
    paragraph("연구 배경을 적었다."),
    heading("2. 방법"),
    paragraph("표 2에 비교 대상과   선정 기준을 넣었다."),
    paragraph("참여자는 12명이다."),
    heading("2. 방법"),
    paragraph("부록의 방법 설명."),
  ],
};
const blocks = docBlocks(doc);

describe("docBlocks", () => {
  it("맨 위 덩어리마다 종류·글자(띄어쓰기 하나로)·속한 제목 자리", () => {
    expect(blocks[0]).toEqual({
      kind: "text",
      text: "들어가는 말",
      section: -1,
    });
    expect(blocks[3]).toEqual({ kind: "heading", text: "2. 방법", section: 3 });
    expect(blocks[4]).toEqual({
      kind: "text",
      text: "표 2에 비교 대상과 선정 기준을 넣었다.",
      section: 3,
    });
  });
});

describe("taskPlace(04 결정안 3절)", () => {
  it("고른 문단이 있으면 그 문단, 없으면 고른 제목", () => {
    expect(
      taskPlace(
        { sectionAnchor: "2. 방법", sectionExcerpt: "참여자는 12명" },
        blocks,
      ),
    ).toEqual({ block: 5 });
    expect(taskPlace({ sectionAnchor: "1. 서론" }, blocks)).toEqual({
      block: 1,
    });
    expect(taskPlace({}, blocks)).toEqual({ block: null });
  });
  it("같은 제목이 여러 개면 발췌로 고르고, 발췌가 없으면 다시 지정을 권한다", () => {
    expect(
      taskPlace(
        { sectionAnchor: "2. 방법", sectionExcerpt: "부록의 방법" },
        blocks,
      ),
    ).toEqual({ block: 7 });
    expect(taskPlace({ sectionAnchor: "2. 방법" }, blocks)).toEqual({
      block: 3,
      relink: "duplicate",
    });
  });
  it("문단이나 제목을 잃으면 다시 지정을 권한다", () => {
    expect(
      taskPlace(
        { sectionAnchor: "1. 서론", sectionExcerpt: "지운 문단" },
        blocks,
      ),
    ).toEqual({ block: 1, relink: "paragraph" });
    expect(taskPlace({ sectionAnchor: "사라진 제목" }, blocks)).toEqual({
      block: null,
      relink: "heading",
    });
  });
});

describe("blockPlace(D22 휴대폰 메모)", () => {
  it("고른 문단은 그 제목과 발췌로 저장돼 같은 문단으로 돌아온다", () => {
    blocks.forEach((block, index) => {
      if (block.kind !== "text" || !block.text) return;
      expect(taskPlace(blockPlace(blocks, index), blocks).block).toBe(index);
    });
  });
  it("제목을 고르면 그 제목, 아무것도 고르지 않으면 글 맨 위", () => {
    const heading = blocks.findIndex((block) => block.kind === "heading");
    expect(blockPlace(blocks, heading)).toEqual({
      sectionAnchor: blocks[heading].text,
      sectionExcerpt: undefined,
    });
    expect(blockPlace(blocks, null)).toEqual({});
    expect(blockPlace(blocks, 999)).toEqual({});
  });
});

describe("marginGroups", () => {
  it("문단·제목 자리로 묶고 글 순서대로, 위치가 없으면 맨 위에 모은다", () => {
    const tasks = [
      task("a", { sectionAnchor: "2. 방법", sectionExcerpt: "참여자는 12명" }),
      task("b"),
      task("c", { sectionAnchor: "1. 서론" }),
      task("d", { sectionAnchor: "사라진 제목" }),
      task("e", { sectionAnchor: "2. 방법", sectionExcerpt: "참여자는 12명" }),
    ];
    const groups = marginGroups(tasks, blocks);
    expect(
      groups.map((g) => [g.block, g.tasks.map((x) => [x.task.id, x.relink])]),
    ).toEqual([
      [
        null,
        [
          ["b", undefined],
          ["d", "heading"],
        ],
      ],
      [1, [["c", undefined]]],
      [
        5,
        [
          ["a", undefined],
          ["e", undefined],
        ],
      ],
    ]);
  });
  it("할 일이 없으면 빈 목록", () => {
    expect(marginGroups([], blocks)).toEqual([]);
  });
});

describe("documentFeedback", () => {
  it("처음 나온 순서로 번호를 붙이고 같은 피드백은 한 번만", () => {
    const fb = [feedback("f1", "recorded"), feedback("f2", "unprocessed")];
    const items = documentFeedback(
      [
        task("1", { feedbackIds: ["f2"] }),
        task("2", { feedbackIds: ["f1", "f2", "gone"] }),
      ],
      fb,
    );
    expect(items.map((i) => [i.feedback.id, i.number])).toEqual([
      ["f2", 1],
      ["f1", 2],
    ]);
  });
});

describe("isHandled", () => {
  it("수정 결과 있음·보류·고치지 않음만 다룸", () => {
    expect(isHandled("recorded")).toBe(true);
    expect(isHandled("held")).toBe(true);
    expect(isHandled("unchanged")).toBe(true);
    expect(isHandled("unprocessed")).toBe(false);
    expect(isHandled("in_progress")).toBe(false);
  });
});
