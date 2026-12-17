import { describe, expect, it } from "vitest";
import {
  fitResponseWidth,
  maxResponseWidth,
  shouldStackReviewColumns,
} from "./column-width";

// 출시 점검(2026-12-18): 큰 화면 배율을 넣어도 문서와 응답이 나란히 보이던 폭에서는 계속 나란히 둡니다.
describe("큰 화면의 검토 두 열", () => {
  it("1920(옆 창 접음)과 2560(옆 창 엶)에서는 나란히 둔다", () => {
    expect(shouldStackReviewColumns(1040, true, 1.25)).toBe(false);
    expect(shouldStackReviewColumns(1100, true, 1.667)).toBe(false);
    expect(shouldStackReviewColumns(825, true, 1.25)).toBe(true);
  });
  it("저장한 폭이 넓어도 읽기 열 최소 폭을 지키는 만큼만 넓힌다", () => {
    expect(fitResponseWidth(560, 1040, 1.25)).toBe(maxResponseWidth(1040, 1.25));
    expect(maxResponseWidth(1040, 1.25) * 1.25).toBeLessThanOrEqual(1040 - 560);
  });
});
