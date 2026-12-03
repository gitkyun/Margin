import { describe, expect, it } from "vitest";
import { splitPdfReferences, pdfReferenceQueries } from "./pdf-references";

describe("PDF reference lists", () => {
  it("reads wrapped APA authors and titles without sending the full citation", () => {
    const text = [
      "[1쪽]",
      "Intro",
      "References",
      "Smith, J., &",
      "Jones, A. (2020). A carefully wrapped",
      "paper title. Example Journal, 1(2).",
      "Doe, J. (2021). Second title. Journal. https://doi.org/10.1234/second.",
      "Appendix A",
      "Other, J. (2022). Not a reference.",
    ].join("\n");
    expect(splitPdfReferences(text)).toHaveLength(2);
    expect(pdfReferenceQueries(text)).toEqual({
      entries: 2,
      queries: [
        { doi: "10.1234/second" },
        { title: "A carefully wrapped paper title", year: 2020 },
      ],
    });
  });

  it("reads numbered IEEE entries with line and page breaks", () => {
    const text = [
      "VI. BIBLIOGRAPHY",
      "[1] A. Lee, “A long",
      "",
      "[12쪽]",
      "title: a subtitle,” Journal, vol. 1, 2024.",
      "[2] J. Doe, “Article title,” Journal, 2019, doi: 10.1234/",
      "article.",
    ].join("\n");
    expect(pdfReferenceQueries(text)).toEqual({
      entries: 2,
      queries: [
        { doi: "10.1234/article" },
        { title: "A long title: a subtitle", year: 2024 },
      ],
    });
  });

  it("deduplicates DOI candidates and only queries English titles without a DOI", () => {
    expect(
      pdfReferenceQueries(
        "참고 문헌\n[1]A. Lee, “한국어 논문 제목,” 2020.\n[2] 10.1234/work\n[3] 10.1234/Work",
      ),
    ).toEqual({ entries: 3, queries: [{ doi: "10.1234/work" }] });
    expect(
      splitPdfReferences("The references can be found elsewhere."),
    ).toEqual([]);
  });
});
