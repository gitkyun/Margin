import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@montage-ui/core";
import { DrawnCheck } from "@/components/DrawnCheck";
import { CompactSelect } from "@/components/ui/compact-select";
import { Button } from "@/components/ui/button";
import { SkeletonText } from "@/components/ui/skeleton";
import { t } from "@/lib/i18n";
import {
  formatApa7,
  formatIeee,
  parseBibTeX,
  parseRIS,
  toBibTeX,
  toCslJson,
  toRIS,
  type BibliographyStyle,
  type CslItem,
  type FormattedReference,
  type WorkMeta,
} from "@/lib/scholar";
import { requestScholar, ScholarRequestError } from "@/lib/scholar/client";
import {
  pdfReferenceQueries,
  PDF_REFERENCE_LOOKUP_LIMIT,
} from "@/lib/scholar/pdf-references";
import { readPDFText } from "@/lib/pdf-text";
import { useWorkspace } from "@/lib/workspace";
import type { Material, MaterialVersion } from "@/lib/domain";
import { bibliographyItem, previewImport } from "./reference-data";
import { scholarMessage, scholarUnavailable } from "./ScholarSearch";

const exportFormats = [
  {
    label: "BibTeX",
    ext: "bib",
    mime: "application/x-bibtex",
    encode: toBibTeX,
  },
  {
    label: "RIS",
    ext: "ris",
    mime: "application/x-research-info-systems",
    encode: toRIS,
  },
  {
    label: "CSL-JSON",
    ext: "json",
    mime: "application/json",
    encode: toCslJson,
  },
] as const;

const styleNames: Record<BibliographyStyle, string> = {
  apa7: "APA7",
  ieee: "IEEE",
  acm: "ACM",
  chicago: "Chicago",
  mla: "MLA",
};

function download(text: string, ext: string, mime: string) {
  const href = URL.createObjectURL(
    new Blob([text], { type: `${mime};charset=utf-8` }),
  );
  const link = document.createElement("a");
  link.href = href;
  link.download = `references.${ext}`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(href), 1000);
}

export function FormattedReferenceRow({
  entry,
}: {
  entry: FormattedReference;
}) {
  return (
    <li>
      {entry.parts.map(({ text, italic }, index) =>
        italic ? <em key={index}>{text}</em> : text,
      )}
      {entry.fallback === "missing_doi" && (
        <>
          {" "}
          <Badge variant="outline">{t("DOI가 없어 APA7로 표시했어요")}</Badge>
        </>
      )}
    </li>
  );
}

export function ReferenceList({ researchId }: { researchId: string }) {
  const { data, mode } = useWorkspace();
  const configured = data.researches.find(
    (research) => research.id === researchId,
  )?.citationStyle;
  const hasStyle = !!configured && Object.hasOwn(styleNames, configured);
  const style = hasStyle ? (configured as BibliographyStyle) : "apa7";
  const items = useMemo(
    () =>
      data.materials
        .filter(
          (material) =>
            material.researchId === researchId &&
            material.type === "reference" &&
            !material.archivedAt,
        )
        .map(bibliographyItem),
    [data.materials, researchId],
  );
  const local = style === "apa7" || style === "ieee";
  const localEntries = useMemo(() => {
    if (!local) return [];
    return items.map((item, index) =>
      style === "ieee" ? formatIeee(item, index + 1) : formatApa7(item),
    );
  }, [items, local, style]);
  const [remote, setRemote] = useState<{
    items: CslItem[];
    style: BibliographyStyle;
    entries?: FormattedReference[];
    error?: string;
  }>();
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (local || !items.length) return;
    if (scholarUnavailable(mode)) {
      setRemote({ items, style, error: t("서지 조회는 온라인에서만 돼요") });
      return;
    }
    const controller = new AbortController();
    setRemote(undefined);
    void (async () => {
      try {
        const entries: FormattedReference[] = [];
        for (let offset = 0; offset < items.length; offset += 30) {
          if (controller.signal.aborted) return;
          const result = await requestScholar(
            mode,
            {
              action: "format",
              style,
              items: items.slice(offset, offset + 30),
            },
            controller.signal,
          );
          entries.push(...result.entries);
        }
        if (!controller.signal.aborted) setRemote({ items, style, entries });
      } catch (cause) {
        if (!controller.signal.aborted)
          setRemote({ items, style, error: scholarMessage(cause) });
      }
    })();
    return () => controller.abort();
  }, [items, local, mode, style, attempt]);

  const currentRemote =
    remote?.items === items && remote.style === style ? remote : undefined;
  const entries = local ? localEntries : currentRemote?.entries;
  const error = local ? undefined : currentRemote?.error;

  return (
    <div className="reference-stack">
      <div className="reference-actions">
        <h3>{t("참고문헌 목록")}</h3>
        <Badge>{styleNames[style]}</Badge>
      </div>
      {!hasStyle && (
        <p className="reference-metadata">
          {t("연구 설정에서 양식을 고를 수 있어요")}
        </p>
      )}
      {items.length ? (
        <>
          <div className="reference-actions">
            <Button
              size="sm"
              variant="outline"
              disabled={!entries?.length}
              onClick={async () => {
                if (!entries?.length) return;
                try {
                  await navigator.clipboard.writeText(
                    entries.map((entry) => entry.text).join("\n"),
                  );
                  toast.success(t("참고문헌 목록을 복사했어요."));
                } catch {
                  toast.error(t("목록을 복사하지 못했어요."));
                }
              }}
            >
              {t("모두 복사")}
            </Button>
            {exportFormats.map(({ label, ext, mime, encode }) => (
              <Button
                key={ext}
                size="sm"
                variant="outline"
                onClick={() => download(encode(items), ext, mime)}
              >
                {t("{format} 내려받기", { format: label })}
              </Button>
            ))}
          </div>
          {entries && (
            <ol className="reference-list">
              {entries.map((entry, index) => (
                <FormattedReferenceRow key={index} entry={entry} />
              ))}
            </ol>
          )}
          {error && (
            <div className="reference-actions" role="alert">
              <p>{error}</p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => retry((value) => value + 1)}
              >
                {t("다시 시도")}
              </Button>
            </div>
          )}
          {!entries && !error && (
            <div role="status" aria-label={t("참고문헌 목록을 만드는 중")}>
              <SkeletonText />
            </div>
          )}
        </>
      ) : (
        <p>{t("저장한 참고문헌이 없어요.")}</p>
      )}
    </div>
  );
}

export function ReferenceImport({
  materials,
  versions = [],
  onSave,
}: {
  materials: Material[];
  versions?: MaterialVersion[];
  onSave: (work: WorkMeta) => Promise<void>;
}) {
  const { mode, openFile } = useWorkspace();
  const [items, setItems] = useState<CslItem[] | null>(null);
  const [selected, setSelected] = useState<Set<CslItem> | null>(null);
  const [pdfId, setPdfId] = useState("");
  const [pdfNotice, setPdfNotice] = useState("");
  const pdfRequest = useRef<AbortController | null>(null);
  useEffect(() => () => pdfRequest.current?.abort(), []);
  const pdfs = materials.flatMap((material) => {
    const version = versions
      .filter(
        (item) =>
          item.materialId === material.id &&
          !item.archivedAt &&
          item.mimeType === "application/pdf" &&
          item.fileName !== material.work?.oa?.acquiredFileName,
      )
      .sort((first, second) => second.number - first.number)[0];
    return version ? [{ version, title: material.title }] : [];
  });
  const chosenPdf = pdfs.find(({ version }) => version.id === pdfId);
  const [fileError, setFileError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [added, setAdded] = useState(0);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const preview = items && previewImport(items, materials);
  const chosenItems =
    preview?.fresh.filter((item) => !selected || selected.has(item)) ?? [];
  const offline = scholarUnavailable(mode);

  function startImport() {
    lock.current = true;
    setBusy(true);
    setFileError("");
    setSaveError("");
    setItems(null);
    setSelected(null);
    setPdfNotice("");
    setAdded(0);
  }

  async function loadPdf() {
    if (!chosenPdf || lock.current || offline) return;
    startImport();
    const controller = new AbortController();
    pdfRequest.current = controller;
    const items: CslItem[] = [];
    try {
      const { text } = await readPDFText(
        await openFile(chosenPdf.version),
        400_000,
      );
      const { entries, queries } = pdfReferenceQueries(text);
      let quotaReached = false;
      let unavailable = "";
      let checked = 0;
      for (const query of queries.slice(0, PDF_REFERENCE_LOOKUP_LIMIT)) {
        if (controller.signal.aborted) return;
        try {
          const { item } = await requestScholar(
            mode,
            { action: "reference_lookup", ...query },
            controller.signal,
          );
          checked++;
          if (item) items.push(item);
        } catch (error) {
          if (controller.signal.aborted) return;
          if (
            error instanceof ScholarRequestError &&
            error.code === "not_found"
          ) {
            checked++;
            continue;
          }
          if (
            error instanceof ScholarRequestError &&
            error.code === "limit_exceeded"
          )
            quotaReached = true;
          else unavailable = scholarMessage(error);
          break;
        }
      }
      if (controller.signal.aborted) return;
      if (items.length) {
        setItems(items);
        setSelected(new Set(items));
      } else if (!entries) {
        setFileError(t("PDF에서 참고문헌 절을 찾지 못했어요."));
      } else if (!quotaReached && !unavailable) {
        setFileError(t("PDF에서 일치하는 참고문헌을 찾지 못했어요."));
      }
      if (entries) {
        setPdfNotice(
          t(
            "PDF에서 {entries}개를 찾고, {checked}개를 조회했어요. 일치한 항목은 {matched}개예요.",
            {
              entries,
              checked,
              matched: items.length,
            },
          ),
        );
      }
      if (quotaReached)
        setFileError(t("오늘의 논문 검색 30회를 모두 사용했어요."));
      else if (unavailable) setFileError(unavailable);
    } catch (error) {
      if (!controller.signal.aborted)
        setFileError(
          error instanceof Error
            ? error.message
            : t("파일을 읽지 못했어요. 다시 시도해 주세요."),
        );
    } finally {
      if (pdfRequest.current === controller) pdfRequest.current = null;
      lock.current = false;
      setBusy(false);
    }
  }

  async function load(file: File) {
    if (lock.current) return;
    startImport();
    try {
      const extension = file.name.toLowerCase().split(".").at(-1);
      if (extension !== "bib" && extension !== "ris") {
        setFileError(t("BibTeX(.bib) 또는 RIS(.ris) 파일을 골라 주세요."));
        return;
      }
      const content = await file.text();
      const parsed =
        extension === "ris" ? parseRIS(content) : parseBibTeX(content);
      if (parsed.length) setItems(parsed);
      else setFileError(t("파일에서 참고문헌을 찾지 못했어요."));
    } catch {
      setFileError(t("파일을 읽지 못했어요. 다시 시도해 주세요."));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function importItems(fresh: CslItem[]) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setSaveError("");
    const remaining: CslItem[] = [];
    let count = 0;
    try {
      for (const item of fresh) {
        try {
          await onSave({ cslJson: item });
          count++;
        } catch {
          remaining.push(item);
        }
      }
      setAdded((previous) => previous + count);
      if (remaining.length) {
        setItems(remaining);
        if (selected) setSelected(new Set(remaining));
        setSaveError(
          t(
            "{count}개를 저장하지 못했어요. 남은 참고문헌을 다시 가져올 수 있어요.",
            { count: remaining.length },
          ),
        );
      } else setItems(null);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="reference-stack">
      <h3>{t("참고문헌 가져오기")}</h3>
      <input
        ref={fileInput}
        type="file"
        hidden
        accept=".bib,.ris"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void load(file);
          event.target.value = "";
        }}
      />
      <div className="reference-actions">
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() => fileInput.current?.click()}
        >
          {t("BibTeX·RIS 파일 고르기")}
        </Button>
      </div>
      {pdfs.length > 0 && (
        <div className="reference-stack">
          <CompactSelect
            label={t("참고문헌을 찾을 PDF")}
            value={pdfId}
            onChange={setPdfId}
            disabled={busy}
            fullWidth
            options={[
              { value: "", label: t("PDF 자료 선택") },
              ...pdfs.map(({ version, title }) => ({
                value: version.id,
                label: title,
              })),
            ]}
          />
          <p className="reference-metadata">
            {offline
              ? t("서지 조회는 온라인에서만 돼요")
              : t(
                  "DOI가 있는 항목부터 최대 {count}개를 조회해요. DOI가 없으면 영어 제목과 연도를 조회에 사용해요.",
                  { count: PDF_REFERENCE_LOOKUP_LIMIT },
                )}
          </p>
          <div className="reference-actions">
            <Button
              size="sm"
              variant="outline"
              disabled={!chosenPdf || busy || offline}
              onClick={() => void loadPdf()}
            >
              {pdfRequest.current
                ? t("PDF에서 참고문헌을 찾는 중")
                : t("PDF에서 참고문헌 찾기")}
            </Button>
          </div>
        </div>
      )}
      {pdfNotice && (
        <p role="status" className="reference-metadata">
          {pdfNotice}
        </p>
      )}
      {preview && (
        <>
          <p role="status">
            {t("새 {fresh}개 · 이미 있음 {duplicates}개", {
              fresh: preview.fresh.length,
              duplicates: preview.duplicates,
            })}
          </p>
          {preview.fresh.length > 0 && (
            <ol className="reference-list">
              {preview.fresh.map((item, index) => (
                <li key={index}>
                  {selected ? (
                    <label className="reference-actions">
                      <Checkbox
                        size="small"
                        checked={selected.has(item)}
                        disabled={busy}
                        icon={<DrawnCheck />}
                        aria-label={item.title || t("제목 없음")}
                        onCheckedChange={(checked) => {
                          const next = new Set(selected);
                          if (checked) next.add(item);
                          else next.delete(item);
                          setSelected(next);
                        }}
                      />
                      <span>{item.title || t("제목 없음")}</span>
                    </label>
                  ) : (
                    item.title || t("제목 없음")
                  )}
                </li>
              ))}
            </ol>
          )}
          <div className="reference-actions">
            <Button
              size="sm"
              disabled={busy || !chosenItems.length}
              onClick={() => void importItems(chosenItems)}
            >
              {t("나만 보기로 가져오기")}
            </Button>
          </div>
        </>
      )}
      {added > 0 && (
        <p role="status">
          {t("참고문헌 {count}개를 가져왔어요.", { count: added })}
        </p>
      )}
      {(fileError || saveError) && <p role="alert">{fileError || saveError}</p>}
    </div>
  );
}
