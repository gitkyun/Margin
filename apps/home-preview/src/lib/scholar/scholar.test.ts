import { describe, expect, it } from "vitest";
import {
  type CslItem,
  compareBibFields,
  containsHangul,
  dedupeKey,
  extractDoi,
  findInTextCitations,
  formatApa7,
  formatIeee,
  isLikelyDuplicate,
  matchCitationsToReferences,
  normalizeDoi,
  parseBibTeX,
  parseRIS,
  toBibTeX,
  toCslJson,
  toRIS,
} from ".";

const paper: CslItem = {
  id: "lee2023",
  title: "인용 연구 {A} & Data",
  type: "article-journal",
  author: [
    { family: "Lee", given: "Ji-Min" },
    { family: "김", given: "민수" },
    { literal: "Research and Design Lab" },
  ],
  issued: { "date-parts": [[2023]] },
  "container-title": "Journal of Design",
  volume: "7",
  issue: "2",
  page: "10-22",
  DOI: "10.1234/abcd",
  URL: "https://example.test/paper",
};

describe("한글 검색어 판별", () => {
  it.each(["박사과정 지도 피드백", "doctoral 지도", "한", "ㅎ", "ﾾ", "힣"])(
    "한글이 섞인 검색어를 찾는다 (%s)",
    (query) => expect(containsHangul(query)).toBe(true),
  );

  it.each(["doctoral supervision", "DOI: 10.1234/abcd", "arXiv:2401.12345", "論文"])(
    "한글이 없는 검색어와 식별자는 통과한다 (%s)",
    (query) => expect(containsHangul(query)).toBe(false),
  );
});

describe("학술 식별자", () => {
  it("normalizes labels, resolver URLs, case, and escaped DOI characters", () => {
    expect(normalizeDoi(" DOI: 10.1234/AbCD ")).toBe(paper.DOI);
    expect(
      normalizeDoi("https://dx.doi.org/10.1234/AB%2FCD?source=example"),
    ).toBe("10.1234/ab/cd");
    expect(normalizeDoi("https://paper.test/10.1234/abcd")).toBeUndefined();
    expect(normalizeDoi("10.1234/../test")).toBeUndefined();
    expect(normalizeDoi("10.1234/")).toBeUndefined();
  });

  it("extracts identifiers from first-page text without trailing punctuation", () => {
    expect(extractDoi("국문 제목\nDOI: (10.1234/ABC(2)).\nPublished")).toBe(
      "10.1234/abc(2)",
    );
    expect(extractDoi("See https://doi.org/10.1234/ABCD, more text.")).toBe(
      paper.DOI,
    );
    expect(extractDoi("연구 제목(2023)")).toBeUndefined();
  });

  it("uses DOI first and checks title, first author and a year within one year", () => {
    const copy = { ...paper, DOI: undefined };
    const variant = {
      ...copy,
      title: "인용 연구 A data.",
      author: [{ family: "LEE", given: "J." }],
    };
    const preprint = { ...variant, issued: { "date-parts": [[2022]] } };
    expect(dedupeKey(paper)).toBe(paper.DOI);
    expect(dedupeKey({ doi: paper.DOI, cslJson: copy })).toBe(paper.DOI);
    expect(dedupeKey({ title: "제목만 있는 자료" })).toBe("");
    expect(
      isLikelyDuplicate(paper, { ...paper, DOI: "10.1234/different" }),
    ).toBe(false);
    expect(dedupeKey(copy)).toBe(dedupeKey(variant));
    expect(
      isLikelyDuplicate(paper, { DOI: "https://doi.org/10.1234/ABCD" }),
    ).toBe(true);
    expect(isLikelyDuplicate(paper, preprint)).toBe(true);
    expect(
      isLikelyDuplicate(paper, {
        ...preprint,
        issued: { "date-parts": [[2021]] },
      }),
    ).toBe(false);
    expect(
      isLikelyDuplicate(paper, { ...variant, author: [{ family: "Kim" }] }),
    ).toBe(false);
    expect(isLikelyDuplicate({}, {})).toBe(false);
  });
});

describe("서지 가져오기와 내보내기", () => {
  it("round-trips multiple mixed-language BibTeX records without key collisions", () => {
    const output = toBibTeX([paper, { ...paper, title: "두 번째 자료" }]);
    const [first, second] = parseBibTeX(output);
    expect(first).toEqual(paper);
    expect(second).toEqual({
      ...paper,
      id: "lee2023-2",
      title: "두 번째 자료",
    });
  });

  it("reads common BibTeX delimiters, string macros, and nested braces", () => {
    const [entry] = parseBibTeX(`
      @string{venue = "Design " # {Conference}}
      @inproceedings(example,
        title = "Evaluating {XR}, in context",
        author = {Jean van Lee and {연구와 설계 연구소}},
        booktitle = venue,
        year = 2022
      )
    `);
    expect(entry).toMatchObject({
      id: "example",
      type: "paper-conference",
      title: "Evaluating XR, in context",
      author: [
        { family: "Lee", given: "Jean van" },
        { literal: "연구와 설계 연구소" },
      ],
      "container-title": "Design Conference",
      issued: { "date-parts": [[2022]] },
    });
  });

  it("round-trips RIS and reads alternate title, author and date tags", () => {
    expect(parseRIS(toRIS([paper]))).toEqual([paper]);
    expect(
      parseRIS(
        "TY  - JOUR\r\nT1  - 한글 제목\r\nA1  - 김, 민수\r\nJF  - 저널\r\nY1  - 2021/02/01\r\nER  - ",
      ),
    ).toMatchObject([
      {
        title: "한글 제목",
        author: [{ family: "김", given: "민수" }],
        "container-title": "저널",
        issued: { "date-parts": [[2021]] },
      },
    ]);
  });

  it("exports a CSL JSON array", () => {
    expect(
      JSON.parse(toCslJson([paper, { title: "DOI가 없는 자료" }])),
    ).toEqual([paper, { title: "DOI가 없는 자료" }]);
  });
});

describe("참고문헌 서식", () => {
  it("uses APA family names first, preserves Hangul and marks journal italics structurally", () => {
    const result = formatApa7(paper);
    expect(result.text).toBe(
      "Lee, J.-M., 김민수, & Research and Design Lab. (2023). 인용 연구 {A} & Data. Journal of Design, 7(2), 10–22. https://doi.org/10.1234/abcd",
    );
    expect(result.parts.filter((part) => part.italic)).toEqual([
      { text: "Journal of Design, 7", italic: true },
    ]);
    expect(
      formatApa7({ title: "Anonymous", "container-title": "Journal" }).text,
    ).toBe("Anonymous. (n.d.). Journal.");
  });

  it("lists APA's first 19 and final author above twenty, and uses IEEE et al. above six", () => {
    const author = Array.from({ length: 21 }, (_, index) => ({
      family: "Author" + (index + 1),
      given: "Jin",
    }));
    expect(formatApa7({ ...paper, author }).text).toContain(
      "Author19, J., … Author21, J.",
    );
    expect(
      formatApa7({ ...paper, author: author.slice(0, 20) }).text,
    ).toContain("& Author20, J.");
    expect(
      formatIeee({ ...paper, author: author.slice(0, 6) }, 8).text,
    ).toMatch(/^\[8\] J\. Author1, .* and J\. Author6,/);
    expect(formatIeee({ ...paper, author: author.slice(0, 7) }).text).toMatch(
      /^\[1\] J\. Author1 et al\.,/,
    );
    expect(
      formatIeee(paper).parts.some(
        (part) => part.italic && part.text === "Journal of Design",
      ),
    ).toBe(true);
  });
});

describe("본문 인용과 서지 대조", () => {
  it("finds parenthetical and narrative author-year mentions at verifiable offsets", () => {
    const text =
      "앞선 연구(김민수, 2023)와 (Lee et al., 2022; Kim, 2021)를 보았다. Lee (2022)가 설명했다.";
    const citations = findInTextCitations(text, "apa7");
    expect(
      citations.map(
        (citation) =>
          citation.kind === "author-year" && [citation.author, citation.year],
      ),
    ).toEqual([
      ["김민수", 2023],
      ["Lee", 2022],
      ["Kim", 2021],
      ["Lee", 2022],
    ]);
    expect(
      citations.every(
        ({ text: quote, start, end }) => text.slice(start, end) === quote,
      ),
    ).toBe(true);
    expect(findInTextCitations("(Lee 2023, 12)", "chicago")).toMatchObject([
      { author: "Lee", year: 2023 },
    ]);
    expect(
      findInTextCitations("(Lee & Kim, 2023) and Lee and Kim (2023)", "apa7"),
    ).toMatchObject([
      { author: "Lee", coauthor: "Kim" },
      { author: "Lee", coauthor: "Kim" },
    ]);
  });

  it("expands numeric ranges and comma-separated references at their original offsets", () => {
    const text = "결과 [3], [1–3], [2, 5], invalid [0].";
    const citations = findInTextCitations(text, "ieee");
    expect(
      citations.map(
        (citation) => citation.kind === "number" && citation.number,
      ),
    ).toEqual([3, 1, 2, 3, 2, 5]);
    expect(
      citations.every(
        ({ text: quote, start, end }) => text.slice(start, end) === quote,
      ),
    ).toBe(true);
  });

  it("returns matched, unmatched, and uncited records for both citation conventions", () => {
    const korean = { ...paper, author: [{ family: "김", given: "민수" }] };
    const references = [paper, korean, { title: "uncited" }];
    const authorYear = matchCitationsToReferences(
      findInTextCitations("(김민수, 2023; Lee, 2020)", "apa7"),
      references,
    );
    expect(authorYear.matches.map((match) => match.referenceIndex)).toEqual([
      1,
    ]);
    expect(authorYear.unmatchedCitations).toHaveLength(1);
    expect(authorYear.uncitedReferences).toEqual([paper, references[2]]);
    const numeric = matchCitationsToReferences(
      findInTextCitations("[1–2, 4]", "ieee"),
      references,
    );
    expect(numeric.matches.map((match) => match.referenceIndex)).toEqual([
      0, 1,
    ]);
    expect(numeric.unmatchedCitations).toHaveLength(1);
    expect(numeric.uncitedReferences).toEqual([references[2]]);
    expect(
      matchCitationsToReferences(findInTextCitations("(Lee, 2023)", "apa7"), [
        paper,
        paper,
      ]).matches,
    ).toEqual([]);
  });

  it("distinguishes matches, formatting variants, missing fields and conflicting fields", () => {
    const entered = {
      ...paper,
      type: "manuscript",
      title: "인용 연구 A data.",
      author: [{ family: "LEE", given: "J.-M." }, ...paper.author!.slice(1)],
      issued: { "date-parts": [[2022]] },
      "container-title": undefined,
      page: "10–22",
      DOI: "https://doi.org/10.1234/ABCD",
    };
    expect(compareBibFields(entered, paper)).toEqual({
      title: "variant",
      authors: "variant",
      year: "variant",
      journal: "missing",
      pages: "variant",
      doi: "variant",
    });
    expect(compareBibFields(paper, paper)).toEqual({
      title: "match",
      authors: "match",
      year: "match",
      journal: "match",
      pages: "match",
      doi: "match",
    });
    expect(
      compareBibFields(
        {
          ...paper,
          author: [{ family: "Lee", given: "John" }],
          issued: { "date-parts": [[2022]] },
          DOI: "10.1234/different",
        },
        paper,
      ),
    ).toMatchObject({
      authors: "mismatch",
      doi: "mismatch",
      year: "mismatch",
    });
  });

  it.each([
    ["Advances in Neural Information Processing Systems", "neural information processing systems"],
    ["Proceedings of the 2021 CHI Conference on Human Factors in Computing Systems", "CHI '21"],
    ["Proceedings of the 61st Annual Meeting of the Association for Computational Linguistics (Volume 1: Long Papers)", "ACL"],
    ["Proceedings of the 2024 12th Annual Conference on Digital Games Research", "Digital Games Research"],
    ["Proceedings of the 2024 Annual Conference on Digital Games Research International", "Digital Games Research"],
    ["J. Educ. Psychol.", "Journal of Educational Psychology"],
    ["J Educ Psychol", "Journal of Educational Psychology"],
    ["NeurIPS", "NIPS"],
    ["ICML", "Proceedings of the 40th International Conference on Machine Learning"],
    ["JNE", "Journal of Numerical Engineering"],
    ["한국 교육 (공학) 학회지", "한국교육공학논문지"],
  ])("recognizes %s and %s as venue variants in either order", (a, b) => {
    const entered = { "container-title": a };
    const found = { "container-title": b };
    expect(compareBibFields(entered, found).journal).toBe("variant");
    expect(compareBibFields(found, entered).journal).toBe("variant");
  });

  it.each([
    ["Journal of Applied Psychology", "Journal of Educational Psychology"],
    ["J. Educ. Psychol.", "Journal of Experimental Psychology"],
    ["Journal of Applied Psychology", "Journal of Applied Psychology Research"],
    ["J. E. P.", "Journal of Educational Psychology"],
    ["ACL", "NAACL"],
    ["ACL", "Applied Computing Letters"],
    ["neural information processing systems", "Proceedings of the Neural Information Processing Systems Workshop"],
    ["한국교육학회지", "한국환경교육논문지"],
    ["Vision Research", "Revision Research"],
  ])("keeps %s and %s distinct", (a, b) => {
    expect(compareBibFields({ "container-title": a }, { "container-title": b }).journal)
      .toBe("mismatch");
  });
});
