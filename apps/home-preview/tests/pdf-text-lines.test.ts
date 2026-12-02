import { describe, expect, it } from "vitest";
import { formatPdfTextLines } from "../src/lib/pdf-text-lines";

describe("formatPdfTextLines (MAT-03)", () => {
  it("hasEOL과 y좌표 변화를 기준으로 줄바꿈을 보존한다", () => {
    const text = formatPdfTextLines([
      { str: "1. Introduction", hasEOL: true, transform: [1, 0, 0, 1, 50, 700] },
      { str: "First", hasEOL: false, transform: [1, 0, 0, 1, 50, 680] },
      { str: "sentence.", hasEOL: false, transform: [1, 0, 0, 1, 90, 680] },
      { str: "Second line", hasEOL: false, transform: [1, 0, 0, 1, 50, 660] },
    ]);
    expect(text).toBe("1. Introduction\nFirst sentence.\nSecond line");
  });

  it("텍스트가 없는 스캔 PDF 아이템은 빈 문자열을 돌려준다", () => {
    expect(formatPdfTextLines([])).toBe("");
    expect(formatPdfTextLines([{ str: "   ", hasEOL: true }])).toBe("");
  });
});
