import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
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
import { requestScholar } from "@/lib/scholar/client";
import { useWorkspace } from "@/lib/workspace";
import type { Material } from "@/lib/domain";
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
  onSave,
}: {
  materials: Material[];
  onSave: (work: WorkMeta) => Promise<void>;
}) {
  const [items, setItems] = useState<CslItem[] | null>(null);
  const [fileError, setFileError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [added, setAdded] = useState(0);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const preview = items && previewImport(items, materials);

  async function load(file: File) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setFileError("");
    setSaveError("");
    setItems(null);
    setAdded(0);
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
                <li key={index}>{item.title || t("제목 없음")}</li>
              ))}
            </ol>
          )}
          <div className="reference-actions">
            <Button
              size="sm"
              disabled={busy || !preview.fresh.length}
              onClick={() => void importItems(preview.fresh)}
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
