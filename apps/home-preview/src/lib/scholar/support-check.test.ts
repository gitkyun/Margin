import { afterEach, describe, expect, it, vi } from "vitest";
import type { AIResult, Material, MaterialVersion } from "@/lib/domain";
import { readManuscript, type BibCheck } from "./citation-check";
import {
  checkSupport,
  citationNeedsReview,
  claimHash,
  contradictsSource,
  findSourcePdf,
  pdfMaterials,
  withoutReferenceList,
} from "./support-check";

const mocks = vi.hoisted(() => ({
  getDocument: vi.fn(),
  executeAI: vi.fn(),
}));
vi.mock("@/lib/pdf-js", () => ({
  loadPdfJs: async () => ({ getDocument: mocks.getDocument }),
}));
vi.mock("@/lib/repository", () => ({
  executeAI: mocks.executeAI,
}));
afterEach(() => {
  vi.resetAllMocks();
});

describe("readManuscript claims", () => {
  it("참고문헌마다 그 항목을 인용한 본문 문장을 모은다", () => {
    const text = [
      "선행연구는 세포 안 온도를 쟀다(Kucsko et al., 2013). 주의 기반 모델도 있다(Vaswani et al., 2017). 같은 측정은 다시 확인됐다(Kucsko et al., 2013).",
      "참고문헌",
      "Kucsko, G., & Lukin, M. D. (2013). Nanometre-scale thermometry in a living cell. Nature, 500, 54–58.",
      "Vaswani, A., & Shazeer, N. (2017). Attention is all you need. Advances in Neural Information Processing Systems, 30.",
    ].join("\n\n");
    const { claims } = readManuscript(text, "apa7");
    expect(claims.map((list) => list.map(({ text }) => text))).toEqual([
      [
        "선행연구는 세포 안 온도를 쟀다(Kucsko et al., 2013).",
        "같은 측정은 다시 확인됐다(Kucsko et al., 2013).",
      ],
      ["주의 기반 모델도 있다(Vaswani et al., 2017)."],
    ]);
  });
});

const base = { researchId: "r1", createdAt: "", updatedAt: "", createdBy: "u", visibility: "private" } as const;
const material = (id: string, extra: Partial<Material> = {}) =>
  ({ ...base, id, title: `M ${id}`, type: "reference", ...extra }) as Material;
const version = (id: string, materialId: string, number: number, mimeType = "application/pdf") =>
  ({ ...base, id, materialId, number, fileName: mimeType === "application/pdf" ? `${id}.pdf` : `${id}.txt`, storagePath: id, size: 1, mimeType }) as MaterialVersion;

describe("findSourcePdf", () => {
  const data = {
    materials: [
      material("a", { work: { doi: "10.1038/nature12373", cslJson: { title: "Nanometre-scale thermometry in a living cell" } } as Material["work"] }),
      material("b", { title: "Attention Is All You Need" }),
      material("c"),
    ],
    versions: [
      version("a1", "a", 1),
      version("a2", "a", 2),
      version("b1", "b", 1),
      version("c1", "c", 1, "text/plain"),
    ],
  };
  it("DOI가 같으면 최신 PDF를, 없으면 제목이 같은 자료를 고른다", () => {
    expect(findSourcePdf(data, "r1", { doi: "https://doi.org/10.1038/NATURE12373" })?.version.id).toBe("a2");
    expect(findSourcePdf(data, "r1", { title: "Attention is all you need" })?.material.id).toBe("b");
    expect(findSourcePdf(data, "r1", { title: "Unknown paper title here" })).toBeNull();
    expect(findSourcePdf(data, "r1", { materialId: "c" })).toBeNull();
    expect(pdfMaterials(data, "r1").map(({ id }) => id)).toEqual(["a", "b"]);
  });
});

describe("withoutReferenceList", () => {
  it("뒤쪽 참고문헌 목록을 뺀다", () => {
    const text = ["[1쪽]", "Body.", "Body two.", "References", "Doe, J. (2020). Title."].join("\n");
    expect(withoutReferenceList(text)).toBe("[1쪽]\nBody.\nBody two.");
  });
});

it("원문 자동 확보본을 인용 근거에서 제외하고 직접 올린 버전을 찾는다", () => {
  const entry = material("a", {
    work: {
      cslJson: { title: "Citation source" },
      oa: {
        url: "https://arxiv.org/pdf/2201.04182v3",
        source: "arxiv",
        license: "cc-by-4.0",
        acquiredFileName: "auto.pdf",
      },
    },
  });
  const automatic = { ...version("v2", "a", 2), fileName: "auto.pdf" };
  const uploaded = version("v1", "a", 1);
  const data = { materials: [entry], versions: [automatic] };
  expect(findSourcePdf(data, "r1", { materialId: "a" })).toBeNull();
  expect(pdfMaterials(data, "r1")).toHaveLength(0);
  expect(findSourcePdf({ ...data, versions: [automatic, uploaded] }, "r1", { materialId: "a" })?.version).toEqual(uploaded);
});

describe("checkSupport scope", () => {
  const paper = material("p1", { title: "Sample Paper" });
  const pdfVersion = version("p1v1", "p1", 1);
  const claim = "피드백을 받은 학생의 68%가 수정했다(Kim, 2024).";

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
    const destroy = vi.fn().mockResolvedValue(undefined);
    mocks.getDocument.mockReturnValue({
      promise: Promise.resolve(doc),
      destroy,
    });
    return { destroy };
  }

  function mockAI(scope: "full" | "partial") {
    const response: AIResult = {
      candidates: [],
      model: "gemini-4-hydrogen",
      createdAt: "2026-12-09T00:00:00Z",
      support: {
        scope,
        sentenceCount: 1,
        claims: [
          {
            claimId: "c1",
            verdict: "supported",
            subclaims: [
              {
                text: "68%가 수정했다",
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
    mocks.executeAI.mockResolvedValue(response);
  }

  async function runCheck() {
    return checkSupport({
      researchId: "r1",
      material: paper,
      version: pdfVersion,
      claims: [claim],
      openFile: async () => new Blob(["%PDF-1.4"]),
    });
  }

  it("혼합 PDF에서 읽지 못한 쪽이 있으면 서버가 full을 돌려줘도 일부로 표시하고 누락 쪽을 남긴다", async () => {
    const { destroy } = mockPdf([
      "In total, 68% of participants revised their drafts.",
      "",
    ]);
    mockAI("full");

    const result = await runCheck();

    expect(result.scope).toBe("partial");
    expect(result.unreadablePages).toEqual([2]);
    expect(destroy).toHaveBeenCalledTimes(1);
    expect(mocks.executeAI.mock.calls[0][0].sourceText).toContain("[1쪽]");
  });

  it("정상 PDF는 서버가 full을 돌려주면 전문으로 표시하고 누락 쪽을 남기지 않는다", async () => {
    mockPdf([
      "In total, 68% of participants revised their drafts.",
      "Follow-up interviews confirmed the same pattern.",
    ]);
    mockAI("full");

    const result = await runCheck();

    expect(result.scope).toBe("full");
    expect(result.unreadablePages).toBeUndefined();
  });

  it("글자 수 상한을 넘겨 잘린 PDF는 서버가 full을 돌려줘도 일부로 표시하고 누락 쪽을 남기지 않는다", async () => {
    mockPdf(["A".repeat(115_000)]);
    mockAI("full");

    const result = await runCheck();

    expect(mocks.executeAI.mock.calls[0][0].sourceText).toHaveLength(110_000);
    expect(result.scope).toBe("partial");
    expect(result.unreadablePages).toBeUndefined();
  });

  it("문장 수 상한으로 서버가 partial을 돌려주면 일부로 표시하고 누락 쪽을 남기지 않는다", async () => {
    mockPdf(["First sentence here. Second sentence here."]);
    mockAI("partial");

    const result = await runCheck();

    expect(result.scope).toBe("partial");
    expect(result.unreadablePages).toBeUndefined();
  });
});

describe("인용 점검 ‘확인 필요’ 판정(DC-17)", () => {
  const claim = "피드백을 받은 학생의 68%가 초안을 수정했다(Kim, 2024).";
  const bib: BibCheck = { verdict: "match", fields: [] };
  const support = (verdict: "supported" | "contradicted" | "partial") => ({
    materialId: "m1",
    versionId: "v1",
    claims: [{ text: claim, hash: claimHash(claim), verdict, subclaims: [] }],
    scope: "full" as const,
    model: "test",
    checkedAt: "2026-12-13T00:00:00Z",
  });
  const now = { stale: false, claims: [claim] };

  it("서지는 맞아도 원문과 다른 문장이 있으면 확인 필요에 남고 요약 칩에 센다", () => {
    const row = { bib, support: support("contradicted") };
    expect(citationNeedsReview(row, now)).toBe(true);
    expect(contradictsSource(row, now.claims)).toBe(true);
    expect(citationNeedsReview({ bib, support: support("partial") }, now)).toBe(true);
  });

  it("서지가 맞고 근거도 뒷받침하면 확인 필요가 아니다", () => {
    const row = { bib, support: support("supported") };
    expect(citationNeedsReview(row, now)).toBe(false);
    expect(contradictsSource(row, now.claims)).toBe(false);
    expect(citationNeedsReview({ bib }, now)).toBe(false);
  });

  it("원고에서 바뀐 문장의 옛 대조 결과는 판정에 쓰지 않는다", () => {
    const row = { bib, support: support("contradicted") };
    const edited = { stale: false, claims: ["고친 문장(Kim, 2024)."] };
    expect(citationNeedsReview(row, edited)).toBe(false);
    expect(contradictsSource(row, edited.claims)).toBe(false);
  });

  it("서지 불일치·지난 점검은 확인 필요, 점검 대상 아님은 아니다", () => {
    const mismatch: BibCheck = { verdict: "mismatch", fields: [] };
    const excluded: BibCheck = { verdict: "excluded", fields: [] };
    expect(citationNeedsReview({ bib: mismatch }, now)).toBe(true);
    expect(citationNeedsReview({ bib }, { ...now, stale: true })).toBe(true);
    expect(citationNeedsReview({ bib: excluded }, now)).toBe(false);
  });
});
