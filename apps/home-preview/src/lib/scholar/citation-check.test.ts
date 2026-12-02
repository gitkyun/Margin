import { describe, expect, it, vi } from "vitest";
import {
  compareReference,
  isCurrentCheck,
  readManuscript,
  runCitationChecks,
  summarizeChecks,
} from "./citation-check";
import { requestScholar, ScholarRequestError } from "./client";

vi.mock("./client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./client")>()),
  requestScholar: vi.fn(),
}));

describe("참고문헌과 본문 인용", () => {
  it("한영 APA 목록의 여러 저자와 들여쓴 줄을 읽는다", () => {
    const result = readManuscript(
      [
        "두 결과를 비교했다 (Lee & Kim, 2021; 박가영, 2022).",
        "참고문헌",
        "Lee, J., & Kim, S. (2021). Reading together.",
        "    Learning Reports, 7(2), 42–51. https://doi.org/10.1234/one",
        "박가영. (2022). 자료 읽기.",
      ].join("\n"),
      "apa7",
    );
    expect(result.references).toHaveLength(2);
    expect(result.references[0].item).toMatchObject({
      title: "Reading together",
      DOI: "10.1234/one",
      page: "42–51",
      author: [
        { family: "Lee", given: "J." },
        { family: "Kim", given: "S." },
      ],
    });
    expect(result.citations).toHaveLength(2);
    expect(result.unmatchedCitations).toEqual([]);
    expect(result.uncitedReferences).toEqual([]);
  });

  it("마지막 영어 제목부터 목록을 찾아 번호가 건너뛴 항목을 대조한다", () => {
    const result = readManuscript(
      [
        "참고문헌",
        "초안에서 설명한 실험 [2, 4].",
        "## References:",
        '[2] J. Lee, "실험 기록," 2019.',
        '[3] A. Kim, "Other work," 2022.',
      ].join("\n"),
      "ieee",
    );
    expect(result.references.map(({ number }) => number)).toEqual([2, 3]);
    expect(result.unmatchedCitations).toMatchObject([{ number: 4 }]);
    expect(result.uncitedReferences[0].item.title).toBe("Other work");
  });

  it("양식 미지정이면 시카고 저자-연도와 번호를 모두 찾는다", () => {
    const result = readManuscript(
      "연구 결과 (Smith 2020). 추가 검토 [1].\nBibliography\nSmith, John. 2020. 실험 방법. Academic Press.",
      "none",
    );
    expect(result.references[0].item.title).toBe("실험 방법");
    expect(result.citations.map(({ kind }) => kind)).toEqual([
      "author-year",
      "number",
    ]);
    expect(result.unmatchedCitations).toEqual([]);
  });

  it("자료 유형 표시가 있는 소프트웨어·데이터셋·웹페이지를 제외한다", () => {
    const result = readManuscript(
      "본문 [1].\n인용 문헌\n1. Lee, J. (2024). Analysis tool [Computer software].\n2. Kim, H. (2023). 설문 [데이터셋].\n3. Park, J. (2022). 연구 사이트 [웹페이지].",
      "acm",
    );
    expect(result.references.map(({ excluded }) => excluded)).toEqual([
      true,
      true,
      true,
    ]);
    expect(result.uncitedReferences).toHaveLength(2);
  });

  it("본문에 참고문헌이라는 말만 있으면 목록으로 읽지 않는다", () => {
    const result = readManuscript(
      "참고문헌은 아직 없어요. Lee (2024) 참고.\nWritten references will follow.",
    );
    expect(result.hasHeading).toBe(false);
    expect(result.references).toEqual([]);
    expect(result.unmatchedCitations).toMatchObject([
      { author: "Lee", year: 2024 },
    ]);
  });
});

it("연도 차이의 양쪽 값과 서지 판정별 개수를 남긴다", () => {
  const entered = { title: "Book", issued: { "date-parts": [[2020]] } };
  const found = { ...entered, issued: { "date-parts": [[2021]] } };
  const mismatch = compareReference(entered, found, "crossref");
  expect(mismatch).toEqual({
    verdict: "mismatch",
    source: "crossref",
    doi: undefined,
    fields: [{ field: "year", entered: "2020", found: "2021" }],
  });
  expect(
    summarizeChecks([
      mismatch,
      compareReference(entered, entered, "doi"),
      { verdict: "unverified", fields: [] },
    ]),
  ).toEqual({
    match: 1,
    mismatch: 1,
    unverified: 1,
    "not-found": 0,
    excluded: 0,
  });
});

it("권과 쪽이 없는 학회 약칭을 읽고 이름만 다르면 서지 일치로 집계한다", () => {
  const [{ item }] = readManuscript(
    "참고문헌\nLee, J. (2023). Reading together. ACL.",
  ).references;
  expect(item["container-title"]).toBe("ACL.");
  const journal = "Proceedings of the 61st Annual Meeting of the Association for Computational Linguistics";
  const found = { ...item, "container-title": journal };
  const check = compareReference(item, found, "crossref");
  expect(check).toMatchObject({
    verdict: "match",
    fields: [{ field: "journal", entered: "ACL.", found: journal, status: "variant" }],
  });
  expect(summarizeChecks([check])).toMatchObject({ match: 1, mismatch: 0 });
});

it("줄바꿈과 간격은 허용하고 항목 문장이 바뀌면 이전 결과를 무효화한다", () => {
  const first = readManuscript(
    "참고문헌\nLee, J. (2024). 읽기.\n   Journal, 2, 4-8.",
  ).references[0];
  const check = { entryHash: first.hash, entryText: first.text };
  expect(
    isCurrentCheck(
      check,
      readManuscript(
        "본문 추가\n참고문헌\nLee, J. (2024). 읽기.   Journal, 2, 4-8.",
      ).references,
    ),
  ).toBe(true);
  expect(
    isCurrentCheck(
      check,
      readManuscript("참고문헌\nLee, J. (2025). 읽기. Journal, 2, 4-8.")
        .references,
    ),
  ).toBe(false);
});

it("DOI 없이 대조하는 항목은 한 건, DOI 조회는 두 건까지 보내고 중단하면 대기열을 비운다", async () => {
  const entries = readManuscript(
    "References\n" +
      [1, 2, 3, 4, 5]
        .map(
          (i) =>
            `[${i}] Lee, J. (2024). 읽기 ${i}.` +
            (i <= 3 ? ` https://doi.org/10.1234/${i}` : ""),
        )
        .join("\n"),
  ).references;
  const abort = new AbortController();
  vi.mocked(requestScholar).mockImplementation(
    (_, _request, signal) =>
      new Promise((_, reject) => {
        signal?.addEventListener(
          "abort",
          () => reject(new ScholarRequestError("unavailable", "")),
          { once: true },
        );
      }),
  );
  const onResult = vi.fn();
  const run = runCitationChecks(entries, "connected", abort.signal, onResult);
  expect(requestScholar).toHaveBeenCalledTimes(3);
  const requests = vi
    .mocked(requestScholar)
    .mock.calls.map(([, request]) => request);
  expect(requests.filter(({ action }) => action === "resolve")).toHaveLength(2);
  expect(requests.filter(({ action }) => action === "match")).toHaveLength(1);
  abort.abort();
  await run;
  expect(onResult).not.toHaveBeenCalled();
  expect(requestScholar).toHaveBeenCalledTimes(3);
  vi.mocked(requestScholar).mockReset();
});
