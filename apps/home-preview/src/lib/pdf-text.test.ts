import { expect, it } from "vitest";
import { canReadWithAI, extractPDFText, PDFLimitError } from "./pdf-text";
function doc(pages: string[]) {
  return {
    numPages: pages.length,
    async getPage(page: number) {
      return {
        async getTextContent() {
          return {
            items: pages[page - 1]
              ? [{ str: pages[page - 1], hasEOL: true }]
              : [],
          };
        },
      };
    },
  };
}
it("extracts the body and conclusion, not just the cover", async () => {
  const result = await extractPDFText(
    doc([
      "논문 제목과 저자",
      "연구 방법: 인터뷰 12회",
      "결과: 네 가지 행동 유형",
      "결론: 맥락 비교가 필요하다",
    ]),
  );
  expect(result.text).toContain("[4쪽]");
  expect(result.text).toContain("인터뷰 12회");
  expect(result.text).toContain("네 가지 행동 유형");
});
it("identifies pages it could not read without pretending to have seen figures", async () => {
  const result = await extractPDFText(doc(["표지", "", "본문"]));
  expect(result.unreadablePages).toEqual([2]);
  expect(result.text).toContain("2쪽은 글을 읽을 수 없어 그림과 내용을 확인하지 못했어요.");
});
it("rejects scanned-only or oversized PDFs instead of silently sending partial text", async () => {
  await expect(extractPDFText(doc(["", ""]))).rejects.toThrow("텍스트");
  await expect(
    extractPDFText(doc(["표지", "아".repeat(100)]), 50),
  ).rejects.toThrow("50자 이하");
});
it("defaults to the strictest server attachment limit (QA-27)", async () => {
  const page = "아".repeat(40000);
  await expect(extractPDFText(doc([page, page, page]))).rejects.toThrow(
    "80,000자 이하",
  );
  const ok = await extractPDFText(doc([page]));
  expect(ok.text).toContain("[1쪽]");
});
it("only no-text-layer failures fall back to AI reading; length and page limits do not (2026-12-05 review)", async () => {
  const tooLong = await extractPDFText(doc(["아".repeat(100)]), 50).catch(
    (e: unknown) => e,
  );
  expect(tooLong).toBeInstanceOf(PDFLimitError);
  expect(canReadWithAI(tooLong)).toBe(false);
  const tooMany = await extractPDFText({
    numPages: 501,
    getPage: doc([]).getPage,
  }).catch((e: unknown) => e);
  expect(tooMany).toBeInstanceOf(PDFLimitError);
  expect(canReadWithAI(tooMany)).toBe(false);
  const scanned = await extractPDFText(doc(["", ""])).catch((e: unknown) => e);
  expect(scanned).not.toBeInstanceOf(PDFLimitError);
  expect(canReadWithAI(scanned)).toBe(true);
  expect(canReadWithAI(new Error("broken file"))).toBe(true);
});
