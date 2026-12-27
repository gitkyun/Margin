import { recordBase, safeUrl, type Material } from "@/lib/domain";
import {
  citationYear,
  dedupeKey,
  displayName,
  isLikelyDuplicate,
  normalizeDoi,
  type CslItem,
  type WorkMeta,
} from "@/lib/scholar";

export function doiHref(doi: string) {
  return `https://doi.org/${doi.split("/").map(encodeURIComponent).join("/")}`;
}

/** 저자 · 연도 · 학술지 한 줄 */
export function referenceLine(item: CslItem) {
  return [
    item.author?.map(displayName).filter(Boolean).join(", "),
    citationYear(item),
    item["container-title"],
  ]
    .filter(Boolean)
    .join(" · ");
}

export function referenceDoi(work: WorkMeta) {
  return normalizeDoi(work.doi ?? work.cslJson.DOI ?? "");
}

export function bibliographyItem(material: Material): CslItem {
  const work = material.work;
  const doi =
    (work && referenceDoi(work)) ?? normalizeDoi(material.externalUrl ?? "");
  return {
    ...work?.cslJson,
    title: work?.cslJson.title || material.title,
    DOI: doi,
    URL: work?.cslJson.URL ?? material.externalUrl,
  };
}

function sameWork(left: WorkMeta | CslItem, right: WorkMeta | CslItem) {
  const key = dedupeKey(left);
  return (!!key && key === dedupeKey(right)) || isLikelyDuplicate(left, right);
}

export function findReference(
  materials: readonly Material[],
  work: WorkMeta,
  exceptId?: string,
) {
  return materials.find(
    (material) =>
      material.id !== exceptId &&
      (material.work || material.type === "reference") &&
      sameWork(work, bibliographyItem(material)),
  );
}

export function previewImport(
  items: readonly CslItem[],
  materials: readonly Material[],
) {
  const fresh: CslItem[] = [];
  let duplicates = 0;
  for (const item of items) {
    if (
      findReference(materials, { cslJson: item }) ||
      fresh.some((accepted) => sameWork(accepted, item))
    ) {
      duplicates++;
    } else {
      fresh.push(item);
    }
  }
  return { fresh, duplicates };
}

export function newReference(
  researchId: string,
  title: string,
  work: WorkMeta,
  folderId?: string,
): Material {
  // Keep only the fields belonging to Material.work.
  const doi = referenceDoi(work);
  const { cslJson, oa, cacheDoi, verifiedAt } = work;
  const url = doi ? doiHref(doi) : safeUrl(cslJson.URL ?? "");
  return {
    ...recordBase(researchId),
    title: Array.from(title.trim()).slice(0, 300).join(""),
    type: "reference",
    typeExplicit: true,
    visibility: "private",
    folderId,
    work: { doi, cslJson, oa, cacheDoi, verifiedAt },
    externalUrl: url && url.length <= 3000 ? url : undefined,
  };
}

export function isReferenceIdentifier(input: string) {
  if (normalizeDoi(input)) return true;
  const id =
    /^(?:arxiv\s*:\s*)?(?:\d{4}\.\d{4,5}|[a-z][a-z.-]*\/\d{7})(?:v\d+)?$/i;
  if (id.test(input)) return true;
  try {
    const url = new URL(input);
    return (
      /^(?:(?:www|export)\.)?arxiv\.org$/i.test(url.hostname) &&
      id.test(
        url.pathname
          .replace(/^\/(?:abs|pdf|html)\//, "")
          .replace(/\.pdf$/i, ""),
      )
    );
  } catch {
    return false;
  }
}

export function quotaMinutes(now = Date.now()) {
  // rms_take_scholar_search resets at midnight in Asia/Seoul.
  const day = 24 * 60 * 60 * 1000;
  return Math.ceil((day - ((now + 9 * 60 * 60 * 1000) % day)) / 60000);
}
