// @vitest-environment jsdom

import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { formatApa7 } from "@/lib/scholar";
import { ThemeProvider } from "@/lib/theme";
import { FormattedReferenceRow } from "./ReferenceLibrary";
import { newReference, previewImport } from "./reference-data";
import { WorkCard, type ReferenceWork } from "./WorkCard";

afterEach(cleanup);

const title = "A long paper title with several words ".repeat(12).trim();
const work: ReferenceWork = {
  title,
  cslJson: { title, DOI: "10.1234/example" },
  authors: [
    { family: "Lee" },
    { family: "Park" },
    { family: "Ito" },
    { family: "Smith" },
    { family: "Kim" },
  ],
  year: 2024,
  journal: "Test Journal",
  abstractExcerpt: "This is the first sentence. This is the second sentence.",
};

test("긴 제목은 상세를 열 수 있고 저자는 앞 세 명과 나머지 수로 표시한다", () => {
  render(
    <ThemeProvider>
      <WorkCard work={work} onDetail={() => {}} />
    </ThemeProvider>,
  );
  expect(screen.getByRole("button", { name: title })).toBeDefined();
  expect(screen.getByText(/Lee, Park, Ito 외 2명/)).toBeDefined();
  expect(screen.getByText("공개 원문 없음")).toBeDefined();
  expect(screen.queryByRole("link", { name: "원문 열기" })).toBeNull();
  expect(screen.getByText(/This is the first sentence/)).toBeDefined();
  expect(screen.queryByText(/This is the second sentence/)).toBeNull();
});

test("저장된 논문은 추가 저장 대신 기존 자료를 연다", () => {
  const saved = newReference("research", work.title, work);
  render(
    <ThemeProvider>
      <WorkCard
        work={work}
        saved={saved}
        onSave={() => {}}
        onViewSaved={() => {}}
      />
    </ThemeProvider>,
  );
  expect(screen.getByText("저장됨")).toBeDefined();
  expect(screen.getByRole("button", { name: "자료에서 보기" })).toBeDefined();
  expect(screen.queryByRole("button", { name: "자료에 저장" })).toBeNull();
});

test("가져오기 미리보기는 저장 자료와 파일 내부의 중복을 함께 센다", () => {
  const existing = newReference("research", title, work);
  const fresh = { title: "Another title", DOI: "10.1234/other" };
  const result = previewImport(
    [
      { title, DOI: "https://doi.org/10.1234/EXAMPLE" },
      fresh,
      { ...fresh, DOI: "10.1234/OTHER" },
    ],
    [existing],
  );
  expect(result).toEqual({ fresh: [fresh], duplicates: 2 });
});

test("DOI가 없는 항목을 APA7로 대체한 경우 해당 행에 이유를 표시한다", () => {
  const entry = formatApa7({ title: "A paper" });
  render(
    <ThemeProvider>
      <ol>
        <FormattedReferenceRow entry={{ ...entry, fallback: "missing_doi" }} />
      </ol>
    </ThemeProvider>,
  );
  const row = within(screen.getByRole("listitem"));
  expect(row.getByText("A paper")).toBeDefined();
  expect(row.getByText("DOI가 없어 APA7로 표시했어요")).toBeDefined();
});
