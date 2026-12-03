import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { safeUrl, type Material } from "@/lib/domain";
import { t } from "@/lib/i18n";
import {
  citationYear,
  displayName,
  type CslItem,
  type SearchWork,
  type WorkMeta,
} from "@/lib/scholar";
import { doiHref, referenceDoi } from "./reference-data";
import { openPdfInput, OpenPdfAction, type FetchOpenPdf } from "./OpenPdfAction";
import "./references.css";

export type ReferenceWork = SearchWork & {
  source?: "doi" | "crossref" | "openalex";
};

export function asReferenceWork(
  cslJson: CslItem,
  source: NonNullable<ReferenceWork["source"]>,
  work?: WorkMeta,
): ReferenceWork {
  return {
    ...work,
    source,
    cslJson,
    title: cslJson.title || t("제목 없음"),
    authors: cslJson.author ?? [],
    year: citationYear(cslJson),
    journal: cslJson["container-title"],
  };
}

const sentences = new Intl.Segmenter(undefined, { granularity: "sentence" });

function referenceLine(item: CslItem) {
  return [
    item.author?.map(displayName).filter(Boolean).join(", "),
    citationYear(item),
    item["container-title"],
  ]
    .filter(Boolean)
    .join(" · ");
}

export function MaterialBibliography({ material }: { material: Material }) {
  if (material.type !== "reference" || !material.work) return null;
  const line = referenceLine(material.work.cslJson);
  const doi = referenceDoi(material.work);
  return (
    <span className="reference-metadata reference-material-meta">
      {line && <span>{line}</span>}
      {doi && <Badge variant="outline">DOI</Badge>}
      {material.work.oa?.acquiredFileName && (
        <span>{t("PDF 출처 · {license}", { license: material.work.oa.license ?? "" })}</span>
      )}
    </span>
  );
}

export function WorkCard({
  work,
  detail,
  saved,
  busy,
  onDetail,
  onSave,
  onViewSaved,
  saveLabel,
  onFetchPdf,
}: {
  work: ReferenceWork;
  detail?: boolean;
  saved?: Material;
  busy?: boolean;
  onDetail?: () => void;
  onSave?: () => void;
  onViewSaved?: (id: string) => void;
  saveLabel?: string;
  onFetchPdf?: FetchOpenPdf;
}) {
  const authors = work.authors.map(displayName).filter(Boolean);
  const byline = authors.slice(0, 3).join(", ");
  const authorLabel =
    authors.length > 3
      ? t("{authors} 외 {count}명", {
          authors: byline,
          count: authors.length - 3,
        })
      : byline;
  const meta = [authorLabel, work.year, work.journal]
    .filter(Boolean)
    .join(" · ");
  const doi = referenceDoi(work);
  const openUrl = safeUrl(work.oa?.url ?? "");
  const pdfInput = onFetchPdf && openPdfInput(work);
  const source = work.source ?? "openalex";
  const excerpt =
    work.abstractExcerpt &&
    sentences
      .segment(work.abstractExcerpt)
      [Symbol.iterator]()
      .next()
      .value?.segment.trim();
  return (
    <article className="reference-work" data-detail={detail || undefined}>
      <h3 className="reference-work-title">
        {onDetail ? (
          <button type="button" onClick={onDetail}>
            {work.title}
          </button>
        ) : (
          work.title
        )}
      </h3>
      {meta && <p className="reference-metadata">{meta}</p>}
      <div className="reference-actions reference-metadata">
        {doi && (
          <a href={doiHref(doi)} target="_blank" rel="noopener noreferrer">
            DOI {doi}
          </a>
        )}
        <span>
          {openUrl || work.isOpenAccess
            ? work.oa?.license
              ? t("공개 원문 있음 · {license}", { license: work.oa.license })
              : t("공개 원문 있음")
            : t("공개 원문 없음")}
        </span>
        {work.citationCount !== undefined && (
          <span>{t("피인용 {count}회", { count: work.citationCount })}</span>
        )}
        <Badge variant="outline">
          {source === "crossref"
            ? t("Crossref 기준")
            : source === "doi"
              ? t("DOI 등록기관 기준")
              : t("OpenAlex 기준")}
        </Badge>
      </div>
      {excerpt && (
        <p className="reference-metadata">
          <strong>{t("초록")}</strong> {excerpt}
        </p>
      )}
      <div className="reference-actions">
        {openUrl && (
          <Button size="sm" variant="outline" asChild>
            <a href={openUrl} target="_blank" rel="noopener noreferrer">
              {t("원문 열기")}
            </a>
          </Button>
        )}
        {onFetchPdf && pdfInput && (openUrl || work.isOpenAccess || pdfInput.arxivId || doi?.startsWith("10.48550/arxiv.")) && (
          <OpenPdfAction work={work} fetchPdf={onFetchPdf} disabled={busy} />
        )}
        {saved ? (
          <>
            <Badge>{t("저장됨")}</Badge>
            {onViewSaved && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => onViewSaved(saved.id)}
              >
                {t("자료에서 보기")}
              </Button>
            )}
          </>
        ) : (
          onSave && (
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={onSave}
            >
              {saveLabel ?? t("자료에 저장")}
            </Button>
          )
        )}
      </div>
    </article>
  );
}
