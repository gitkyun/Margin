import { describe, expect, it } from "vitest";
import type { Material, MaterialVersion } from "@/lib/domain";
import { readManuscript } from "./citation-check";
import { findSourcePdf, pdfMaterials, withoutReferenceList } from "./support-check";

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
