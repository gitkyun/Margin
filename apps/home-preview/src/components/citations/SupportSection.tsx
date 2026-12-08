import { useRef, useState } from "react";
import type { EvidenceSource } from "./EvidencePdf";
import { Icon } from "@/components/icons";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CompactSelect } from "@/components/ui/compact-select";
import { Spinner } from "@/components/ui/spinner";
import type {
  CitationCheck,
  CitationSupport,
  SubclaimStatus,
  SupportVerdict,
} from "@/lib/domain";
import { t } from "@/lib/i18n";
import {
  checkSupport,
  claimHash,
  findSourcePdf,
  pdfMaterials,
  SUPPORT_CLAIM_LIMIT,
} from "@/lib/scholar/support-check";
import { useWorkspace } from "@/lib/workspace";

export function supportVerdictLabel(verdict: SupportVerdict) {
  return {
    supported: t("근거가 확인됨"),
    partial: t("일부만 뒷받침함"),
    contradicted: t("원문과 불일치"),
    review: t("추가 검토 필요"),
  }[verdict];
}

const verdictTone: Record<SupportVerdict, BadgeTone> = {
  supported: "positive",
  partial: "cautionary",
  contradicted: "negative",
  review: "neutral",
};

function statusLabel(status: SubclaimStatus) {
  return {
    supported: t("뒷받침함"),
    unsupported: t("원문에서 찾지 못함"),
    contradicted: t("원문과 다름"),
    unclear: t("판단이 어려움"),
  }[status];
}

const statusIcon = {
  supported: "check",
  unsupported: "minus",
  contradicted: "warning",
  unclear: "help",
} as const;

/** 서지 행 아래에 붙는 근거 축(AI 영역). 원문은 이 연구 자료에 올린 PDF만 씁니다. */
export function SupportSection({
  row,
  title,
  doi,
  claims,
  stale,
  onChecked,
  onOpenEvidence,
  phone,
}: {
  row: CitationCheck;
  title?: string;
  doi?: string;
  claims: readonly string[];
  stale: boolean;
  onChecked(support: CitationSupport): Promise<void>;
  onOpenEvidence(source: EvidenceSource, button: HTMLButtonElement): void;
  phone: boolean;
}) {
  const { data, mode, openFile } = useWorkspace();
  const [linked, setLinked] = useState(row.support?.materialId ?? "");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const controller = useRef<AbortController | null>(null);

  if (row.bib.verdict === "excluded") return null;
  const label = <p className="citation-support-label">{t("근거")}</p>;
  if (row.bib.verdict === "not-found" || row.bib.verdict === "unverified")
    return (
      <div className="citation-support">
        {label}
        <p className="citation-secondary">
          {t("검증하지 못함 · 서지를 먼저 확인해 주세요.")}
        </p>
      </div>
    );
  if (!claims.length)
    return (
      <div className="citation-support">
        {label}
        <p className="citation-secondary">
          {t("본문에서 이 항목을 인용한 문장이 없어요.")}
        </p>
      </div>
    );

  const source = findSourcePdf(data, row.researchId, {
    doi,
    title,
    materialId: linked || undefined,
  });
  const options = pdfMaterials(data, row.researchId).map((item) => ({
    value: item.id,
    label: item.title,
  }));
  const support = row.support;
  const unreadablePages = support?.unreadablePages ?? [];
  const current = new Map(claims.map((text) => [claimHash(text), text]));
  const shown = support?.claims.filter(({ hash }) => current.has(hash)) ?? [];
  const changed = !!support && shown.length < Math.min(claims.length, SUPPORT_CLAIM_LIMIT);

  async function run() {
    if (!source || controller.current) return;
    const abort = new AbortController();
    controller.current = abort;
    setRunning(true);
    setError("");
    try {
      const result = await checkSupport({
        researchId: row.researchId,
        material: source.material,
        version: source.version,
        claims,
        openFile,
        signal: abort.signal,
      });
      await onChecked(result);
    } catch (e) {
      if (!abort.signal.aborted)
        setError(
          (e as Error).message || t("근거 대조를 끝내지 못했어요. 다시 시도해 주세요."),
        );
    } finally {
      controller.current = null;
      setRunning(false);
    }
  }

  return (
    <div className="citation-support" aria-label={t("근거 대조")}>
      <div className="citation-support-head">
        {label}
        {source && (
          <Button
            size="xs"
            variant={support ? "outline" : "default"}
            disabled={stale || running || mode !== "connected"}
            onClick={() => void run()}
          >
            {support ? t("근거 다시 대조") : t("근거 대조")}
          </Button>
        )}
      </div>
      {source ? (
        <p className="citation-meta">
          {t("원문: {title} · PDF v{number}", {
            title: source.material.title,
            number: source.version.number,
          })}
        </p>
      ) : (
        <>
          <div className="citation-badges">
            <Badge>{t("원문 미확보")}</Badge>
          </div>
          <p className="citation-secondary">
            {t(
              "자료에 이 논문 PDF를 올리거나 아래에서 연결하면 원고 문장과 원문을 대조할 수 있어요.",
            )}
          </p>
          {options.length > 0 && (
            <CompactSelect
              label={t("원문 PDF 연결")}
              placeholder={t("PDF 자료 고르기")}
              value={linked}
              onChange={setLinked}
              options={options}
            />
          )}
        </>
      )}
      {running && (
        <div className="citation-actions">
          <span role="status" className="citation-secondary citation-running">
            <Spinner size={14} />
            {t("원문과 대조 중")}
          </span>
          <Button size="xs" variant="ghost" onClick={() => controller.current?.abort()}>
            {t("중단")}
          </Button>
        </div>
      )}
      {source && mode !== "connected" && (
        <p className="citation-secondary">
          {t("근거 대조는 로그인한 연구에서 AI 크레딧으로 실행돼요.")}
        </p>
      )}
      {claims.length > SUPPORT_CLAIM_LIMIT && (
        <p className="citation-secondary">
          {t("인용 문장이 많아 앞의 {count}개만 대조해요.", {
            count: SUPPORT_CLAIM_LIMIT,
          })}
        </p>
      )}
      {error && (
        <p role="alert" className="citation-secondary">
          {error}
        </p>
      )}
      {changed && (
        <p className="citation-secondary">
          {t("원고 문장이 바뀌어 일부 결과를 가렸어요. 다시 대조해 주세요.")}
        </p>
      )}
      {support && shown.length > 0 && unreadablePages.length > 0 && (
        <p className="citation-secondary">
          {t(
            "텍스트를 읽지 못한 쪽: {pages}. 이 쪽의 그림·내용은 확인되지 않았어요.",
            { pages: unreadablePages.join(", ") },
          )}
        </p>
      )}
      {support && shown.length > 0 && (
        <ul className="citation-claims">
          {shown.map((claim) => {
            const sentences = new Set(
              claim.subclaims.flatMap(({ evidence }) => evidence.map(({ index }) => index)),
            ).size;
            return (
              <li key={claim.hash} className="citation-claim">
                <div className="citation-claim-head">
                  <Badge tone={verdictTone[claim.verdict]}>
                    {supportVerdictLabel(claim.verdict)}
                  </Badge>
                  <p className="citation-meta">
                    {t("AI 판단 · 근거 {count}문장 · 원문 범위: {scope}", {
                      count: sentences,
                      scope:
                        support.scope === "full" && !unreadablePages.length
                          ? t("전문")
                          : t("일부"),
                    })}
                  </p>
                </div>
                <p className="citation-claim-text">{claim.text}</p>
                {claim.subclaims.length > 0 && (
                  <ul className="citation-subclaims">
                    {claim.subclaims.map((sub, index) => (
                      <li key={index} data-status={sub.status}>
                        <p>
                          <Icon name={statusIcon[sub.status]} size={14} />
                          <span className="citation-subclaim-status">
                            {statusLabel(sub.status)}
                          </span>
                          <span>{sub.text}</span>
                        </p>
                        {sub.note && <p className="citation-secondary">{sub.note}</p>}
                        {sub.evidence.map((evidence) => (
                          <blockquote key={evidence.index} className="citation-evidence">
                            <p>“{evidence.text}”</p>
                            <p className="citation-evidence-meta">
                              {evidence.page !== null &&
                                t("{page}쪽", { page: evidence.page })}
                              <Button
                                type="button"
                                variant="ghost"
                                size="xs"
                                onClick={(event) =>
                                  onOpenEvidence({
                                    materialId: support.materialId,
                                    versionId: support.versionId,
                                    evidence,
                                  }, event.currentTarget)
                                }
                              >
                                {phone ? t("원문 보기") : t("원문에서 보기")}
                              </Button>
                            </p>
                          </blockquote>
                        ))}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
