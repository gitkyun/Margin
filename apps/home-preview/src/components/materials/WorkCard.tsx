import { FileGlyph } from "@/components/FileGlyph";
import { Icon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Hint } from "@/components/ui/hint";
import { IconSquare } from "@/components/ui/icon-action";
import { safeUrl, type Material } from "@/lib/domain";
import { t } from "@/lib/i18n";
import {
  citationYear,
  displayName,
  type CslItem,
  type SearchWork,
  type WorkMeta,
} from "@/lib/scholar";
import { doiHref, referenceDoi, referenceLine } from "./reference-data";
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

/** 서지 정보의 출처. 결과 목록에서는 목록 아래 한 번만 적습니다. */
export function sourceLabel(work: ReferenceWork) {
  if (work.source === "crossref") return t("Crossref 기준");
  if (work.source === "doi") return t("DOI 등록기관 기준");
  return t("OpenAlex 기준");
}

/**
 * 논문 한 편. 목록에서는 자료 창의 줄처럼 종류 표 · 제목 · 아래 줄만 두고, `detail`이면 할 일을 모두 폅니다.
 * 공개 원문이 있으면 종류 표가 빨간 PDF가 됩니다.
 */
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
  const doi = referenceDoi(work);
  const openUrl = safeUrl(work.oa?.url ?? "");
  const isOpen = !!openUrl || !!work.isOpenAccess;
  const pdfInput = onFetchPdf && openPdfInput(work);
  const canFetch =
    pdfInput && (isOpen || pdfInput.arxivId || doi?.startsWith("10.48550/arxiv."));
  const cited =
    work.citationCount === undefined
      ? undefined
      : t("피인용 {count}회", { count: work.citationCount.toLocaleString() });
  const excerpt =
    work.abstractExcerpt &&
    sentences
      .segment(work.abstractExcerpt)
      [Symbol.iterator]()
      .next()
      .value?.segment.trim();
  const glyph = isOpen ? { fileName: "paper.pdf" } : { kind: "reference" as const };

  if (detail)
    return (
      <article className="reference-work" data-detail>
        <header className="reference-work-head">
          <FileGlyph {...glyph} size="lg" />
          <div>
            <h3 className="reference-work-title">{work.title}</h3>
            {(authorLabel || work.year) && (
              <p className="reference-metadata">
                {[authorLabel, work.year].filter(Boolean).join(" · ")}
              </p>
            )}
          </div>
        </header>
        <div className="reference-work-actions">
          {saved ? (
            onViewSaved && (
              <Button size="lg" variant="secondary" onClick={() => onViewSaved(saved.id)}>
                {t("자료에서 보기")}
              </Button>
            )
          ) : (
            onSave && (
              <Button size="lg" disabled={busy} onClick={onSave}>
                {saveLabel ?? t("자료에 저장")}
              </Button>
            )
          )}
          {openUrl && (
            <IconSquare icon="external" label={t("원문 열기")} href={openUrl} />
          )}
          {onFetchPdf && canFetch && (
            <OpenPdfAction work={work} fetchPdf={onFetchPdf} disabled={busy} compact />
          )}
        </div>
        <dl className="reference-facts">
          {saved && (
            <div>
              <dt>{t("자료")}</dt>
              <dd>
                <Icon name="check" size={16} />
                {t("저장됨")}
              </dd>
            </div>
          )}
          {work.journal && (
            <div>
              <dt>{t("학술지")}</dt>
              <dd>{work.journal}</dd>
            </div>
          )}
          {work.citationCount !== undefined && (
            <div>
              <dt>{t("피인용")}</dt>
              <dd>{t("{count}회", { count: work.citationCount.toLocaleString() })}</dd>
            </div>
          )}
          <div>
            <dt>{t("공개 원문")}</dt>
            <dd>{isOpen ? (work.oa?.license ?? t("있음")) : t("없음")}</dd>
          </div>
          {doi && (
            <div>
              <dt>DOI</dt>
              <dd>
                <a href={doiHref(doi)} target="_blank" rel="noopener noreferrer">
                  {doi}
                </a>
              </dd>
            </div>
          )}
        </dl>
        <p className="scholar-source">{sourceLabel(work)}</p>
        {excerpt && (
          <section className="reference-abstract">
            <h4>{t("초록")}</h4>
            <p>{excerpt}</p>
          </section>
        )}
      </article>
    );

  // 가운뎃점은 앞말에 붙여, 줄이 바뀌어도 줄 앞에 점이 남지 않게 합니다.
  const meta = [authorLabel, work.year, work.journal].filter(Boolean).join("\u00a0· ");
  return (
    <article className="reference-work">
      <FileGlyph {...glyph} />
      <div className="reference-work-copy">
        <h3 className="reference-work-title">
          {onDetail ? (
            <button type="button" onClick={onDetail}>
              {work.title}
            </button>
          ) : (
            work.title
          )}
        </h3>
        {meta && <p className="reference-metadata reference-work-meta">{meta}</p>}
        <p className="reference-metadata reference-work-facts">
          {saved && (
            <span data-saved>
              <Icon name="check" size={14} />
              {t("저장됨")}
            </span>
          )}
          <span className={isOpen ? undefined : "sr-only"} data-open={isOpen || undefined}>
            {isOpen ? t("공개 원문") : t("공개 원문 없음")}
          </span>
          {cited && <span data-cited>{cited}</span>}
        </p>
        {excerpt && <p className="reference-metadata reference-work-excerpt">{excerpt}</p>}
        {saveLabel && onSave && (
          <Button size="sm" variant="outline" disabled={busy} onClick={onSave}>
            {saveLabel}
          </Button>
        )}
      </div>
      {!saveLabel &&
        (saved
          ? onViewSaved && (
              <WorkAction
                icon="chevron-right"
                label={t("자료에서 보기")}
                onClick={() => onViewSaved(saved.id)}
              />
            )
          : onSave && (
              <WorkAction
                icon="plus"
                label={t("자료에 저장")}
                disabled={busy}
                onClick={onSave}
              />
            ))}
    </article>
  );
}

/** 줄 오른쪽 끝의 행동 하나 */
function WorkAction({
  icon,
  label,
  disabled,
  onClick,
}: {
  icon: string;
  label: string;
  disabled?: boolean;
  onClick(): void;
}) {
  return (
    <span className="reference-work-action">
      <Hint label={label} position="bottom-end">
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label={label}
          disabled={disabled}
          onClick={onClick}
        >
          <Icon name={icon} size={18} />
        </Button>
      </Hint>
    </span>
  );
}
