import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  sourceHref,
  sourceIcon,
  sourceKindLabel,
  sourceTarget,
  sourceTitle,
} from "@/lib/ai-source-links";
import { emptyWorkspace, type AIContext } from "@/lib/domain";

// 2026-12-05 검수: 근거 목록이 '#source-1'을 글자로 보이고, 눌러도 기록(할 일)으로 가지 않고,
// 아이콘 자리에 '할' 한 글자가 보였다. 근거마다 실제 기록으로 가는 길·이름·아이콘을 정한다.

const rid = "r1";
const base = { researchId: rid, createdAt: "", updatedAt: "" };
const data = {
  ...emptyWorkspace(),
  tasks: [{ ...base, id: "t1", title: "표 고치기" }],
  feedback: [{ ...base, id: "f1", title: "기준" }],
  questions: [{ ...base, id: "q1", text: "?" }],
  decisions: [{ ...base, id: "d1", text: "!" }],
  meetings: [{ ...base, id: "m1", title: "1차 미팅" }],
  documents: [{ ...base, id: "w1", title: "원고" }],
  materials: [{ ...base, id: "mat1", title: "논문" }],
  versions: [{ ...base, id: "v1", materialId: "mat1" }],
  phases: [{ ...base, id: "p1", title: "자료 수집" }],
  milestones: [{ ...base, id: "ms1", title: "투고" }],
  recordings: [{ ...base, id: "rec1", meetingId: "m1" }],
} as never;

const ctx = (kind: AIContext["kind"], id: string): AIContext => ({
  kind,
  id,
  title: "x",
});

describe("근거 → 기록 잇기", () => {
  it("할 일·피드백·질문·결정은 지금 화면 위 항목 상세로 연다", () => {
    expect(sourceTarget(ctx("tasks", "t1"), data, rid)).toEqual({
      kind: "detail",
      ref: { kind: "task", id: "t1" },
    });
    expect(sourceTarget(ctx("feedback", "f1"), data, rid)).toEqual({
      kind: "detail",
      ref: { kind: "feedback", id: "f1" },
    });
    expect(sourceTarget(ctx("questions", "q1"), data, rid)?.kind).toBe(
      "detail",
    );
    expect(sourceTarget(ctx("decisions", "d1"), data, rid)?.kind).toBe(
      "detail",
    );
  });

  it("미팅·글·자료·버전·단계·녹음은 그 화면 주소로 간다", () => {
    const to = (c: AIContext) => {
      const target = sourceTarget(c, data, rid);
      return target?.kind === "route" ? target.to : null;
    };
    expect(to(ctx("meetings", "m1"))).toBe("/r/r1/meetings/m1?tab=record");
    expect(to(ctx("documents", "w1"))).toBe("/r/r1/docs/w/w1");
    expect(to(ctx("materials", "mat1"))).toBe("/r/r1/docs/m/mat1");
    expect(to(ctx("versions", "v1"))).toBe("/r/r1/docs/m/mat1?ver=v1");
    expect(to(ctx("phases", "p1"))).toBe("/r/r1/flow");
    expect(to(ctx("milestones", "ms1"))).toBe("/r/r1/flow");
    expect(to(ctx("recordings", "rec1"))).toBe("/r/r1/meetings/m1?tab=record");
  });

  it("볼 수 없거나 지운 기록, 첨부 파일은 갈 곳이 없다(보낸 근거 보기로 대신)", () => {
    expect(sourceTarget(ctx("tasks", "gone"), data, rid)).toBeNull();
    expect(sourceTarget(ctx("tasks", "t1"), data, "other")).toBeNull();
    expect(sourceTarget(ctx("attachments", "a1"), data, rid)).toBeNull();
  });

  it("항목 상세 링크는 지금 주소에 detail만 더한다", () => {
    expect(
      sourceHref(
        { kind: "detail", ref: { kind: "task", id: "t1" } },
        "/r/r1/docs",
        "?panel=assistant",
      ),
    ).toBe("/r/r1/docs?panel=assistant&detail=task%3At1");
    expect(sourceHref({ kind: "route", to: "/r/r1/flow" }, "/", "")).toBe(
      "/r/r1/flow",
    );
    expect(sourceHref(null, "/", "")).toBeUndefined();
  });

  it("이름에서 서버가 붙인 종류 머리를 떼고, 종류마다 아이콘이 있다", () => {
    expect(sourceTitle({ kind: "tasks", title: "할 일 · 표 고치기" })).toBe(
      "표 고치기",
    );
    expect(sourceTitle({ kind: "meetings", title: "미팅 · 1차" })).toBe("1차");
    // 다른 종류의 머리는 떼지 않는다
    expect(sourceTitle({ kind: "tasks", title: "미팅 · 1차" })).toBe(
      "미팅 · 1차",
    );
    expect(sourceTitle({ kind: "tasks", title: "  " })).toBe("제목 없음");
    expect(sourceIcon("tasks")).toBe("tasks");
    expect(sourceIcon("meetings")).toBe("calendar");
    expect(sourceIcon("feedback")).toBe("feedback");
    expect(sourceKindLabel("tasks")).toBe("할 일");
  });
});

describe("근거 목록과 근거 누르기가 같은 근거를 쓴다", () => {
  it("답의 근거가 없을 때 지금 입력창의 자료로 대신하지 않는다(번호 어긋남 방지)", () => {
    const page = readFileSync(
      resolve(__dirname, "../src/pages/ResearchAssistant.tsx"),
      "utf8",
    );
    expect(page).not.toMatch(/m\.contexts \?\? conversation\?\.contexts \?\? contexts\b/);
    expect(page).toContain("contexts={messageSources(m)}");
    expect(page).toContain("const list = messageSources(m);");
  });
});
