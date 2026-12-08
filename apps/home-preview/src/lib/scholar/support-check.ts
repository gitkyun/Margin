// 인용 근거 대조(기획서 5.C 검사 4·5). 업로드한 PDF만 원문으로 씁니다.
import type {
  CitationSupport,
  Material,
  MaterialVersion,
  WorkspaceData,
} from "@/lib/domain";
import { t } from "@/lib/i18n";
import { readPDFText } from "@/lib/pdf-text";
import { textHash } from "@/lib/recording-marks";
import { executeAI } from "@/lib/repository";
import { normalizeDoi } from ".";

/** 한 번에 대조하는 주장 수(서버 상한과 같음) */
export const SUPPORT_CLAIM_LIMIT = 20;
/** 화면이 서버에 보내는 원문 상한(서버 상한 120,000자보다 조금 작게) */
const SOURCE_LIMIT = 110_000;

export const claimHash = (text: string) =>
  textHash(text.normalize("NFC").replace(/\s+/gu, " ").trim());

const titleKey = (value: string) =>
  value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "");

export const isUploadedPdf = (material: Material, version: MaterialVersion) =>
  version.fileName !== material.work?.oa?.acquiredFileName &&
  (version.mimeType === "application/pdf" || /\.pdf$/iu.test(version.fileName));

/** 참고문헌 항목과 같은 논문으로 보이는 자료와 그 최신 PDF를 찾습니다(DOI 우선, 없으면 제목). */
export function findSourcePdf(
  data: Pick<WorkspaceData, "materials" | "versions">,
  researchId: string,
  reference: { doi?: string; title?: string; materialId?: string },
): { material: Material; version: MaterialVersion } | null {
  const doi = normalizeDoi(reference.doi ?? "");
  const title = titleKey(reference.title ?? "");
  const candidates = data.materials.filter(
    (item) => item.researchId === researchId && !item.archivedAt,
  );
  const material =
    (reference.materialId &&
      candidates.find((item) => item.id === reference.materialId)) ||
    (doi &&
      candidates.find(
        (item) =>
          normalizeDoi(item.work?.doi ?? item.work?.cslJson.DOI ?? "") === doi,
      )) ||
    (title.length >= 12 &&
      candidates.find(
        (item) =>
          titleKey(item.work?.cslJson.title ?? item.title) === title,
      )) ||
    undefined;
  if (!material) return null;
  const version = data.versions
    .filter(
      (item) => item.materialId === material.id && !item.archivedAt && isUploadedPdf(material, item),
    )
    .sort((a, b) => b.number - a.number)[0];
  return version ? { material, version } : null;
}

/** 자료 목록에서 PDF가 있는 자료(직접 연결할 때 고르는 목록) */
export function pdfMaterials(
  data: Pick<WorkspaceData, "materials" | "versions">,
  researchId: string,
) {
  return data.materials.filter(
    (item) =>
      item.researchId === researchId &&
      !item.archivedAt &&
      data.versions.some(
        (version) =>
          version.materialId === item.id && !version.archivedAt && isUploadedPdf(item, version),
      ),
  );
}

/** 원문 뒤쪽의 참고문헌 목록은 대조에서 뺍니다(다른 논문 제목이 근거로 잡히지 않게). */
export function withoutReferenceList(text: string) {
  const lines = text.split("\n");
  for (let i = lines.length - 1; i >= Math.floor(lines.length * 0.5); i--)
    if (/^\s*(?:\d+\.?\s*)?(?:references|bibliography|참고\s*문헌)\s*$/iu.test(lines[i]))
      return lines.slice(0, i).join("\n");
  return text;
}

export async function checkSupport({
  researchId,
  material,
  version,
  claims,
  openFile,
  signal,
}: {
  researchId: string;
  material: Material;
  version: MaterialVersion;
  claims: readonly string[];
  openFile(version: MaterialVersion): Promise<Blob>;
  signal?: AbortSignal;
}): Promise<CitationSupport> {
  if (!isUploadedPdf(material, version))
    throw new Error(t("직접 올린 PDF에서만 인용 근거를 확인할 수 있어요."));
  const picked = claims.slice(0, SUPPORT_CLAIM_LIMIT);
  if (!picked.length) throw new Error(t("이 참고문헌을 인용한 본문 문장이 없어요."));
  const blob = await openFile(version);
  const { text, unreadablePages } = await readPDFText(blob, 400_000);
  const body = withoutReferenceList(text);
  const sourceText = body.length > SOURCE_LIMIT ? body.slice(0, SOURCE_LIMIT) : body;
  const result = await executeAI(
    {
      mode: "citation_support",
      researchId,
      clientRunId: crypto.randomUUID(),
      versionId: version.id,
      sourceText,
      claims: picked.map((text, index) => ({ id: `c${index + 1}`, text })),
      model: "gemini-4-hydrogen",
      thinking: "low",
    },
    signal,
  );
  const support = result.support;
  if (!support) throw new Error(t("근거 대조 결과를 받지 못했어요."));
  return {
    materialId: material.id,
    versionId: version.id,
    claims: picked.map((text, index) => {
      const found = support.claims.find(({ claimId }) => claimId === `c${index + 1}`);
      return {
        text,
        hash: claimHash(text),
        verdict: found?.verdict ?? "review",
        subclaims: found?.subclaims ?? [],
      };
    }),
    scope:
      unreadablePages.length > 0 || body.length > SOURCE_LIMIT
        ? "partial"
        : support.scope,
    ...(unreadablePages.length > 0 ? { unreadablePages } : {}),
    runId: result.runId,
    model: result.model,
    checkedAt: new Date().toISOString(),
  };
}
