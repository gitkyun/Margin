import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { IconSquare } from "@/components/ui/icon-action";
import { safeUrl } from "@/lib/domain";
import { t } from "@/lib/i18n";
import type { WorkMeta } from "@/lib/scholar";
import { requestScholar, ScholarRequestError } from "@/lib/scholar/client";
import { referenceDoi } from "./reference-data";

export type FetchOpenPdf = (
  work: WorkMeta,
  signal: AbortSignal,
) => Promise<string | undefined>;

export function openPdfInput(work: WorkMeta) {
  const doi = referenceDoi(work);
  if (doi) return { doi };
  for (const raw of [work.oa?.url, work.cslJson.URL]) {
    if (!raw) continue;
    try {
      const url = new URL(raw);
      const id = url.pathname.match(
        /^\/(?:abs|pdf|html)\/((?:\d{4}\.\d{4,5}|[a-z][a-z.-]*\/\d{7})(?:v\d+)?)(?:\.pdf)?$/i,
      )?.[1];
      if (
        url.protocol === "https:" &&
        /^((www|export)\.)?arxiv\.org$/i.test(url.hostname) &&
        id
      )
        return { arxivId: id };
    } catch {
      continue;
    }
  }
}

export async function fetchOpenPdf(work: WorkMeta, signal: AbortSignal) {
  const input = openPdfInput(work);
  if (!input) throw new Error();
  return requestScholar("connected", { action: "fetch_oa", ...input }, signal);
}

export function OpenPdfAction({
  work,
  fetchPdf,
  disabled,
  compact,
}: {
  work: WorkMeta;
  fetchPdf: FetchOpenPdf;
  disabled?: boolean;
  /** 논문 정보의 단추 줄에서는 그림 단추로 둡니다. */
  compact?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [link, setLink] = useState<string>();
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function getPdf() {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError("");
    setLink(undefined);
    try {
      const url = await fetchPdf(work, controller.signal);
      if (!controller.signal.aborted && url) setLink(safeUrl(url) ?? undefined);
    } catch (error) {
      if (!controller.signal.aborted)
        setError(
          error instanceof ScholarRequestError
            ? error.message
            : t("공개 원문을 가져오지 못했어요. 다시 시도해 주세요."),
        );
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  const label = busy ? t("공개 원문을 가져오는 중") : t("공개 원문 가져오기");
  return (
    <>
      {compact ? (
        <IconSquare
          icon="download"
          label={label}
          busy={busy}
          disabled={disabled}
          onClick={() => void getPdf()}
        />
      ) : (
        <Button
          size="sm"
          variant="outline"
          disabled={disabled || busy}
          onClick={() => void getPdf()}
        >
          {label}
        </Button>
      )}
      {link && (
        <div className="reference-stack">
          <p role="status" className="reference-metadata">
            {t("이 논문은 원문 링크만 열 수 있어요")}
          </p>
          <a href={link} target="_blank" rel="noopener noreferrer">
            {t("공개 원문 링크 열기")}
          </a>
        </div>
      )}
      {error && (
        <p role="alert" className="reference-metadata">
          {error}
        </p>
      )}
    </>
  );
}
