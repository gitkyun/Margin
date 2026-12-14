// @vitest-environment jsdom
import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type {
  AIResult,
  CitationCheck,
  CitationSupport,
  Material,
  MaterialVersion,
} from "@/lib/domain";
import { claimHash } from "@/lib/scholar/support-check";
import { SupportSection } from "./SupportSection";

const base = {
  researchId: "r1",
  createdAt: "2026-12-09T00:00:00Z",
  updatedAt: "2026-12-09T00:00:00Z",
  createdBy: "u1",
  visibility: "private",
} as const;

const material: Material = {
  ...base,
  id: "m1",
  title: "Sample Study",
  type: "reference",
  work: {
    doi: "10.1000/sample",
    cslJson: { title: "Sample Study" },
  } as Material["work"],
};

const version: MaterialVersion = {
  ...base,
  id: "v1",
  materialId: "m1",
  number: 1,
  fileName: "sample.pdf",
  storagePath: "u1/r1/sample.pdf",
  size: 100,
  mimeType: "application/pdf",
};

const claimText = "피드백을 받은 학생의 68%가 초안을 수정했다(Kim, 2024).";

const mocks = vi.hoisted(() => ({
  getDocument: vi.fn(),
  executeAI: vi.fn(),
  openFile: vi.fn(),
}));
vi.mock("@/lib/pdf-js", () => ({
  loadPdfJs: async () => ({ getDocument: mocks.getDocument }),
}));
vi.mock("@/lib/repository", () => ({
  executeAI: mocks.executeAI,
}));
vi.mock("@/lib/workspace", () => ({
  useWorkspace: () => ({
    mode: "connected",
    data: { materials: [material], versions: [version] },
    openFile: mocks.openFile,
  }),
}));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

function makeRow(support?: CitationSupport): CitationCheck {
  return {
    ...base,
    id: "check-1",
    documentId: "doc-1",
    versionId: null,
    entryText: "Kim, A. (2024). Sample Study.",
    entryHash: "hash-1",
    entryIndex: 0,
    bib: { verdict: "match", doi: "10.1000/sample", fields: [] },
    checkedAt: "2026-12-09T00:00:00Z",
    ...(support ? { support } : {}),
  };
}

function makeSupport(
  scope: "full" | "partial",
  unreadablePages?: number[],
): CitationSupport {
  return {
    materialId: material.id,
    versionId: version.id,
    scope,
    ...(unreadablePages ? { unreadablePages } : {}),
    model: "gemini-4-hydrogen",
    checkedAt: "2026-12-09T00:00:00Z",
    claims: [
      {
        text: claimText,
        hash: claimHash(claimText),
        verdict: "supported",
        subclaims: [
          {
            text: "학생의 68%가 초안을 수정했다",
            status: "supported",
            note: "",
            evidence: [
              {
                index: 1,
                page: 1,
                text: "In total, 68% of participants revised their drafts.",
              },
            ],
          },
        ],
      },
    ],
  };
}

function mockPdf(pages: string[]) {
  const doc = {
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
  mocks.getDocument.mockReturnValue({
    promise: Promise.resolve(doc),
    destroy: vi.fn().mockResolvedValue(undefined),
  });
}

function Harness({ initial }: { initial: CitationCheck }) {
  const [row, setRow] = useState(initial);
  return (
    <SupportSection
      row={row}
      title="Sample Study"
      doi="10.1000/sample"
      claims={[claimText]}
      stale={false}
      phone={false}
      onOpenEvidence={vi.fn()}
      onChecked={async (support) => setRow((prev) => ({ ...prev, support }))}
    />
  );
}

it("혼합 PDF로 근거 대조를 실행하면 서버가 full을 돌려줘도 원문 범위를 일부로 표시하고 누락 쪽 정보를 보여 준다", async () => {
  mockPdf(["In total, 68% of participants revised their drafts.", ""]);
  mocks.openFile.mockResolvedValue(new Blob(["%PDF-1.4"]));
  const aiResult: AIResult = {
    candidates: [],
    model: "gemini-4-hydrogen",
    createdAt: "2026-12-09T00:00:00Z",
    support: {
      scope: "full",
      sentenceCount: 1,
      claims: [
        {
          claimId: "c1",
          verdict: "supported",
          subclaims: [
            {
              text: "학생의 68%가 초안을 수정했다",
              status: "supported",
              note: "",
              evidence: [
                {
                  index: 1,
                  page: 1,
                  text: "In total, 68% of participants revised their drafts.",
                },
              ],
            },
          ],
        },
      ],
    },
  };
  mocks.executeAI.mockResolvedValue(aiResult);

  render(<Harness initial={makeRow()} />);
  fireEvent.click(screen.getByRole("button", { name: "근거 대조" }));

  await screen.findByText("AI 판단 · 근거 1문장 · 원문 범위: 일부");
  expect(screen.queryByText(/원문 범위: 전문/)).toBeNull();
  expect(
    screen.getByText(
      "2쪽은 글을 읽을 수 없어 그림과 내용을 확인하지 못했어요.",
    ),
  ).toBeTruthy();
});

it("정상 PDF 근거 대조 결과는 원문 범위를 전문으로 표시하고 누락 쪽 안내를 보이지 않는다", () => {
  render(<Harness initial={makeRow(makeSupport("full"))} />);

  expect(
    screen.getByText("AI 판단 · 근거 1문장 · 원문 범위: 전문"),
  ).toBeTruthy();
  expect(screen.queryByText(/그림과 내용을 확인하지 못했어요/)).toBeNull();
});

it("글자·문장 수 상한으로 잘린 PDF 근거 대조 결과는 누락 쪽 안내 없이 원문 범위를 일부로 표시한다", () => {
  render(<Harness initial={makeRow(makeSupport("partial"))} />);

  expect(
    screen.getByText("AI 판단 · 근거 1문장 · 원문 범위: 일부"),
  ).toBeTruthy();
  expect(screen.queryByText(/그림과 내용을 확인하지 못했어요/)).toBeNull();
});
