import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Icon } from "@/components/icons";
import { FormField, Input } from "@/components/ui/input";
import { SkeletonText } from "@/components/ui/skeleton";
import type { Material, MaterialVersion } from "@/lib/domain";
import { t } from "@/lib/i18n";
import { readPDFPage } from "@/lib/pdf-text";
import { extractDoi, type WorkMeta } from "@/lib/scholar";
import { requestScholar } from "@/lib/scholar/client";
import { useWorkspace } from "@/lib/workspace";
import { findReference } from "./reference-data";
import { scholarMessage, scholarUnavailable } from "./ScholarSearch";
import type { FetchOpenPdf } from "./OpenPdfAction";
import { asReferenceWork, WorkCard, type ReferenceWork } from "./WorkCard";

export function ReferenceLookup({
  materials,
  initialDoi,
  initialTitle,
  attachTo,
  onSave,
  onFetchPdf,
  onViewSaved,
}: {
  materials: Material[];
  initialDoi?: string;
  initialTitle?: string;
  attachTo?: string;
  onSave: (work: WorkMeta) => Promise<void>;
  onFetchPdf?: (work: ReferenceWork) => FetchOpenPdf | undefined;
  onViewSaved: (id: string) => void;
}) {
  const { mode } = useWorkspace();
  const [input, setInput] = useState(initialDoi || initialTitle || "");
  const [method, setMethod] = useState(
    initialTitle && !initialDoi ? "title" : "doi",
  );
  const [works, setWorks] = useState<ReferenceWork[] | null>(null);
  const [chosen, setChosen] = useState<number | null>(null);
  const [busy, setBusy] = useState<"lookup" | "save" | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const controller = useRef<AbortController | null>(null);
  const saving = useRef(false);

  useEffect(() => () => controller.current?.abort(), []);

  async function lookup(event: FormEvent) {
    event.preventDefault();
    if (!input.trim() || controller.current || saving.current) return;
    setError("");
    setSaved(false);
    setWorks(null);
    setChosen(null);
    if (scholarUnavailable(mode)) {
      setError(t("서지 조회는 온라인에서만 돼요"));
      return;
    }
    const request = new AbortController();
    controller.current = request;
    setBusy("lookup");
    try {
      if (method === "doi") {
        const { work } = await requestScholar(
          mode,
          { action: "resolve", input: input.trim() },
          request.signal,
        );
        setWorks([asReferenceWork(work.cslJson, work.source, work)]);
        setChosen(0);
      } else {
        const { candidates } = await requestScholar(
          mode,
          { action: "match", title: input.trim() },
          request.signal,
        );
        setWorks(
          candidates.map(({ cslJson }) => asReferenceWork(cslJson, "crossref")),
        );
      }
    } catch (cause) {
      if (!request.signal.aborted) setError(scholarMessage(cause));
    } finally {
      controller.current = null;
      setBusy(null);
    }
  }

  async function save(work: ReferenceWork) {
    if (saving.current) return;
    saving.current = true;
    setError("");
    setBusy("save");
    try {
      await onSave(work);
      setSaved(true);
    } catch {
      setError(t("자료에 저장하지 못했어요. 다시 시도해 주세요."));
    } finally {
      saving.current = false;
      setBusy(null);
    }
  }

  const selected = chosen === null ? undefined : works?.[chosen];
  return (
    <div className="reference-stack reference-lookup">
      {attachTo && (
        <div className="reference-actions">
          <Button
            size="sm"
            variant={method === "doi" ? "secondary" : "outline"}
            aria-pressed={method === "doi"}
            disabled={!!busy}
            onClick={() => {
              setInput(initialDoi ?? "");
              setMethod("doi");
              setWorks(null);
              setChosen(null);
              setError("");
            }}
          >
            {t("DOI로 찾기")}
          </Button>
          <Button
            size="sm"
            variant={method === "title" ? "secondary" : "outline"}
            aria-pressed={method === "title"}
            disabled={!!busy}
            onClick={() => {
              setInput(initialTitle ?? "");
              setMethod("title");
              setWorks(null);
              setChosen(null);
              setError("");
            }}
          >
            {t("제목으로 찾기")}
          </Button>
        </div>
      )}
      <form className="reference-stack" onSubmit={lookup}>
        <FormField
          label={method === "doi" ? t("DOI 또는 링크") : t("논문 제목")}
        >
          <Input
            value={input}
            maxLength={method === "doi" ? 512 : 500}
            placeholder={method === "doi" ? "10.1000/xyz123" : undefined}
            disabled={!!busy}
            onChange={(event) => {
              setInput(event.target.value);
              setWorks(null);
              setChosen(null);
              setError("");
            }}
          />
        </FormField>
        {!selected && (
          <Button type="submit" fullWidth disabled={!!busy || !input.trim()}>
            {t("서지 조회")}
          </Button>
        )}
      </form>
      {error && (
        <div className="scholar-notice" role="alert">
          <Icon name="info" size={20} />
          <p>{error}</p>
        </div>
      )}
      {busy === "lookup" && (
        <div role="status" aria-label={t("서지 정보를 찾는 중")}>
          <SkeletonText />
        </div>
      )}
      {works?.length === 0 && (
        <div className="scholar-notice" role="status">
          <Icon name="search" size={20} />
          <p>{t("서지 정보를 찾지 못했어요. 제목이나 DOI를 확인해 주세요.")}</p>
        </div>
      )}
      {works && works.length > 0 && !selected && (
        <>
          <h4 className="reference-heading">{t("자료와 일치하는 서지 정보를 골라 주세요.")}</h4>
          {works.map((work, index) => (
            <WorkCard
              key={index}
              work={work}
              saveLabel={t("이 서지 정보 선택")}
              onSave={() => setChosen(index)}
            />
          ))}
        </>
      )}
      {selected && (
        <>
          <h4 className="reference-heading">{t("서지 미리보기")}</h4>
          <WorkCard
            work={selected}
            detail
            saved={findReference(materials, selected, attachTo)}
            busy={!!busy || saved}
            onSave={() => void save(selected)}
            onViewSaved={onViewSaved}
            onFetchPdf={onFetchPdf?.(selected)}
            saveLabel={attachTo ? t("서지 정보 붙이기") : undefined}
          />
          {saved && <p role="status" className="sr-only">{t("저장했어요.")}</p>}
          {method === "title" && !saved && (
            <div className="reference-actions">
              <Button
                size="sm"
                variant="outline"
                disabled={!!busy}
                onClick={() => {
                  setChosen(null);
                  setError("");
                }}
              >
                {t("후보 다시 보기")}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function PdfBibliography({
  material,
  version,
  onViewSaved,
}: {
  material: Material;
  version: MaterialVersion;
  onViewSaved?: (id: string) => void;
}) {
  const { data, user, save, openFile } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [reading, setReading] = useState(false);
  const [doi, setDoi] = useState<string>();
  const [existingId, setExistingId] = useState<string>();
  const research = data.researches.find(
    (record) => record.id === material.researchId,
  );
  const canEdit =
    !!research &&
    !research.archivedAt &&
    !material.archivedAt &&
    (research.ownerId === user.id || material.createdBy === user.id);
  if (material.type !== "reference" || material.work || !canEdit) return null;
  const materials = data.materials.filter(
    (item) => item.researchId === material.researchId && !item.archivedAt,
  );
  const close = () => {
    setOpen(false);
    setExistingId(undefined);
  };

  async function prepare() {
    setReading(true);
    try {
      const file = await openFile(version);
      const { text } = await readPDFPage(file);
      setDoi(extractDoi(text));
    } catch {
      setDoi(undefined);
    } finally {
      setReading(false);
      setOpen(true);
    }
  }

  return (
    <>
      <div className="reference-actions">
        <Button
          size="sm"
          variant="outline"
          disabled={reading}
          onClick={() => void prepare()}
        >
          {reading ? t("첫 쪽을 읽는 중") : t("서지 정보 찾기")}
        </Button>
      </div>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) close();
        }}
      >
        <DialogContent>
          <DialogTitle>{t("서지 정보 찾기")}</DialogTitle>
          <DialogBody>
            {existingId ? (
              <Button size="sm" variant="outline" asChild>
                <Link
                  to={`/r/${material.researchId}/docs/m/${existingId}`}
                  onClick={close}
                >
                  {t("자료에서 보기")}
                </Link>
              </Button>
            ) : (
              open && (
                <ReferenceLookup
                  materials={materials}
                  initialDoi={doi}
                  initialTitle={
                    material.title.trim().slice(0, 500) ||
                    version.fileName.replace(/\.pdf$/i, "").slice(0, 500)
                  }
                  attachTo={material.id}
                  onSave={async (work) => {
                    const duplicate = findReference(
                      materials,
                      work,
                      material.id,
                    );
                    if (duplicate) {
                      setExistingId(duplicate.id);
                      return;
                    }
                    const { cslJson, oa, cacheDoi, verifiedAt } = work;
                    await save("materials", {
                      ...material,
                      work: {
                        doi: work.doi ?? cslJson.DOI,
                        cslJson,
                        oa,
                        cacheDoi,
                        verifiedAt,
                      },
                    });
                    close();
                  }}
                  onViewSaved={(id) => {
                    if (onViewSaved) {
                      close();
                      onViewSaved(id);
                    } else setExistingId(id);
                  }}
                />
              )
            )}
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  );
}
