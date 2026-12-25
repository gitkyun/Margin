import { describe, expect, it } from "vitest";
import { pairParagraphs } from "../src/components/VersionCompareSlider";

describe("버전 비교 문단 짝짓기", () => {
  it("같은 문단은 같은 문단끼리, 고친 문단은 고친 문단끼리 나란히 둔다", () => {
    expect(
      pairParagraphs("제목\n첫 문단\n끝", "제목\n고친 첫 문단\n새 문단\n끝"),
    ).toEqual([
      ["제목", "제목"],
      ["첫 문단", "고친 첫 문단"],
      ["", "새 문단"],
      ["끝", "끝"],
    ]);
  });
});
