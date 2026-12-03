import { describe, expect, it } from "vitest";
import { findPdfPassage } from "./pdf-passage";

describe("findPdfPassage", () => {
  it("줄과 조각에 걸친 문장의 시작·끝을 원문 위치로 돌려줘요", () => {
    expect(
      findPdfPassage(
        ["앞. Most partici-", "pants  revised", "their drafts. 뒤."],
        "Most participants revised\n their drafts.",
      ),
    ).toEqual({
      start: { item: 0, offset: 3 },
      end: { item: 2, offset: 13 },
    });
  });

  it("붙임표 종류와 합자, 유니코드 글자 폭의 차이를 허용해요", () => {
    expect(
      findPdfPassage(
        ["💬 Ｅvidence–based ﬁndings."],
        "Evidence-based findings.",
      ),
    ).toEqual({
      start: { item: 0, offset: 3 },
      end: { item: 0, offset: "💬 Ｅvidence–based ﬁndings.".length },
    });
  });

  it("문장을 찾을 수 없거나 비어 있으면 위치를 돌려주지 않아요", () => {
    expect(
      findPdfPassage(
        ["73% revised their drafts."],
        "68% revised their drafts.",
      ),
    ).toBeNull();
    expect(findPdfPassage(["본문"], " \n-")).toBeNull();
  });
});
