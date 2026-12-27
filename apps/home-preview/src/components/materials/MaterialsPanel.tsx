import { Tabs } from "@/components/ui/tabs";
import "@/components/tasks/tasks.css";
import { usePanelNav } from "@/lib/use-panel-nav";
import { PanelIntro, PaperFan } from "@/components/margin-panel/PanelIntro";
import { PanelBack, PanelClose, PanelModeActions } from "@/components/margin-panel/PanelModeActions";
import { PanelToolbar } from "@/components/margin-panel/PanelToolbar";
import { SearchField } from "@/components/ui/input";
import { t } from "@/lib/i18n";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { MaterialsOpen } from "@/lib/side-panel";
import { Link, useLocation } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FileGlyph } from "@/components/FileGlyph";
import { Icon } from "@/components/icons";
import { PdfViewer } from "@/components/PdfViewer";
import { useWorkspace } from "@/lib/workspace";
import { koreanScore } from "@/lib/hangul-search";
import { friendlyError } from "@/lib/supabase";
import { useFileDrop } from "@/lib/use-file-drop";
import { useUploadQueue } from "@/lib/upload-queue";
import { readPDFPage } from "@/lib/pdf-text";
import { docRows, folderPath, type DocRow } from "@/lib/docs-list";
import { Choice } from "@/components/experience";
import { MaterialFolders } from "@/components/MaterialFolders";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  documentTypeLabel,
  domainOf,
  materialTypeLabel,
  sinceLabel,
} from "@/lib/docs-labels";
import { takeAlongMeeting, withVersion } from "@/lib/materials-panel";
import { uid, type AIContext, type Material, type WorkMeta } from "@/lib/domain";
import { ReferenceImport, ReferenceList } from "./ReferenceLibrary";
import { PdfBibliography, ReferenceLookup } from "./ReferenceLookup";
import { ScholarSearch } from "./ScholarSearch";
import { fetchOpenPdf, openPdfInput, OpenPdfAction, type FetchOpenPdf } from "./OpenPdfAction";
import { docCoverLabel } from "./DocCover";
import { MaterialBibliography } from "./WorkCard";
import { findReference, newReference, referenceLine } from "./reference-data";
import { DocReadOnly } from "./DocReadOnly";
import { ComparisonCreate, ComparisonList, ComparisonView } from "./ComparisonView";
import { HiddenFileInput } from "@/components/ui/file-upload";
import { Hint } from "@/components/ui/hint";
import { IconAction, IconActions } from "@/components/ui/icon-action";
import "./materials-panel.css";

/**
 * 자료 창(IA v2 P4, 06 §5). 다른 화면을 보면서 글·자료를 찾아 곁에서 훑어봅니다. 편집은 여기서 하지 않습니다.
 * 목록은 최근 고친 순이고, 줄을 누르면 창 안에서 훑어보기가 열립니다(목록은 숨길 뿐이라 찾기·스크롤이 남음).
 */
export function MaterialsPanel({
  researchId,
  request,
  onClose,
  onAsk,
}: {
  researchId: string;
  request?: MaterialsOpen | null;
  onClose(): void;
  /** 연구 도우미를 열고, 자료 훑어보기에서 넘어올 때는 근거 칩을 함께 놓습니다. */
  onAsk(context?: AIContext): void;
}) {
  const { data, user, mode, save } = useWorkspace();
  const nav = usePanelNav<"doi" | "bibliography" | "import" | "folders" | "comparisons" | "compare-new" | `comparison:${string}` | `work:${number}` | `material:${string}`>("materials");
  const pending = useRef<Material[]>([]);
  const failed = useRef(new WeakMap<WorkMeta["cslJson"], Material>());
  const [tab, setTab] = useState("materials");
  const [searchPrefill, setSearchPrefill] = useState<{
    query: string;
    at: number;
  } | null>(null);
  useEffect(() => {
    if (!request) return;
    if (request.view === "search") {
      setTab("search");
      nav.reset();
      setOpenKey(null);
      if (request.query) {
        setSearchPrefill({ query: request.query, at: request.at });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request?.at]);
  const selectedWork = nav.view?.startsWith("work:") ? Number(nav.view.slice(5)) : undefined;
  const isSearch = selectedWork !== undefined || (!nav.view && tab === "search");
  const selectedMaterial = nav.view?.startsWith("material:") ? nav.view.slice(9) : undefined;
  // 하위 보기(DOI로 추가·참고문헌·비교표·폴더·논문 정보)는 창 이름 자리에 자기 이름과 ←를 두고 탭을 걷습니다.
  const subTitle = !nav.view || selectedMaterial
    ? undefined
    : nav.view.startsWith("work:")
      ? t("논문 정보")
      : nav.view.startsWith("comparison:")
        ? t("비교표")
        : {
            doi: t("DOI로 추가"),
            import: t("참고문헌 가져오기"),
            bibliography: t("참고문헌 목록"),
            comparisons: t("선행연구 비교표"),
            "compare-new": t("비교표 만들기"),
            folders: t("폴더 관리"),
          }[nav.view as "doi" | "import" | "bibliography" | "comparisons" | "compare-new" | "folders"];
  const [folderRequest, setFolderRequest] = useState(0);
  const materials = data.materials.filter((item) => item.researchId === researchId && !item.archivedAt);
  const currentMaterials = useRef(materials);
  currentMaterials.current = materials;
  const uploadQueue = useUploadQueue();
  const currentUploadState = useRef({ uploadQueue, versions: data.versions });
  currentUploadState.current = { uploadQueue, versions: data.versions };
  const fetchingPdf = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [folder, setFolder] = useState("");
  const folders = data.folders.filter((f) => f.researchId === researchId && !f.archivedAt);
  const activeFolder = folders.some((f) => f.id === folder) ? folder : "";
  const list = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const returnPosition = useRef<{ scroll: HTMLElement | null; top: number; trigger: HTMLElement } | null>(null);
  const all = docRows(data, researchId, { kind: "all", folder: "", sort: "recent" });
  const rows = query || activeFolder ? docRows(
    data,
    researchId,
    { kind: "all", folder: activeFolder, query, sort: "recent" },
    (text, q) => koreanScore(text, q) > 0,
  ) : all;
  // 훑어보는 줄은 찾기 결과에서 빠져도 그대로 보여 줍니다.
  const activeKey = selectedMaterial ? `material:${selectedMaterial}` : nav.view || isSearch ? null : openKey;
  const open = all.find((row) => `${row.kind}:${row.id}` === activeKey);
  const docsHref = `/r/${researchId}/docs`;
  const research = data.researches.find((r) => r.id === researchId);
  const canUpload = !!research && !research.archivedAt && (
    research.ownerId === user.id ||
    data.members.some((m) => m.researchId === researchId && m.userId === user.id && m.status === "active")
  );
  async function saveReference(work: WorkMeta) {
    if (!canUpload) return;
    if (findReference([...currentMaterials.current, ...pending.current], work)) return;
    const record = failed.current.get(work.cslJson) ?? newReference(
      researchId, work.cslJson.title || t("제목 없음"), work, activeFolder || undefined,
    );
    pending.current.push(record);
    try {
      await save("materials", record);
      failed.current.delete(work.cslJson);
    } catch (cause) {
      failed.current.set(work.cslJson, record);
      throw cause;
    } finally {
      pending.current = pending.current.filter((item) => item !== record);
    }
  }

  function hasPdf(id: string) {
    const { versions, uploadQueue } = currentUploadState.current;
    return versions.some((version) => version.materialId === id && !version.archivedAt) ||
      uploadQueue.jobs.some((job) => job.materialId === id && job.status !== "cancelled");
  }

  function canFetchPdf(material?: Material) {
    return mode === "connected" && canUpload && (!material ||
      ((research?.ownerId === user.id || material.createdBy === user.id) && !hasPdf(material.id)));
  }

  function openPdfAction(work: WorkMeta, material?: Material): FetchOpenPdf | undefined {
    const existing = material ?? findReference(materials, work);
    if (!canFetchPdf(existing)) return;
    return async (_, signal) => {
      if (fetchingPdf.current) {
        toast.info(t("다른 공개 원문을 가져오는 중이에요."));
        return;
      }
      fetchingPdf.current = true;
      try {
        const result = await fetchOpenPdf(work, signal);
        if (signal.aborted) return;
        if (result.kind === "link")
          return result.url.startsWith("https://doi.org/") ? work.oa?.url ?? result.url : result.url;

        const target = existing
          ? currentMaterials.current.find(({ id }) => id === existing.id)
          : findReference(currentMaterials.current, work);
        if ((existing && !target) || (target && !canFetchPdf(target))) return;
        if (findReference(pending.current, work) || currentUploadState.current.uploadQueue.stagedFiles.length) {
          toast.info(t("추가 중인 자료를 먼저 확인해 주세요."));
          return;
        }
        const reference = target ?? newReference(
          researchId, work.cslJson.title || t("제목 없음"), work, activeFolder || undefined,
        );
        const originalWork = reference.work ?? work;
        const acquiredFileName = `OA-${reference.id}.pdf`;
        const record: Material = {
          ...reference,
          externalUrl: undefined,
          work: {
            ...originalWork,
            cslJson: { ...originalWork.cslJson, URL: originalWork.cslJson.URL ?? reference.externalUrl },
            oa: { ...result.oa, acquiredFileName },
          },
        };
        pending.current.push(record);
        try {
          const saved = await save("materials", record);
          const queue = currentUploadState.current.uploadQueue;
          if (queue.stagedFiles.length) {
            toast.info(t("추가 중인 자료를 먼저 확인해 주세요."));
            return;
          }
          // Submit the selected reference through the queue's existing
          // confirmed-upload path without replacing a pending upload review.
          queue.confirmStaged([{
            id: uid(),
            file: new File([result.file], acquiredFileName, { type: "application/pdf" }),
            researchId,
            title: saved.title,
            type: saved.type,
            typeExplicit: saved.typeExplicit ?? false,
            folderId: saved.folderId,
            visibility: saved.visibility ?? "private",
            targetMaterialId: saved.id,
          }]);
        } finally {
          pending.current = pending.current.filter((item) => item !== record);
        }
      } finally {
        fetchingPdf.current = false;
      }
    };
  }

  function upload(files: File[]) {
    if (canUpload && files.length)
      uploadQueue.enqueueCapture(files, {
        researchId,
        folderId: activeFolder || undefined,
        forceReview: true,
      });
  }
  const drop = useFileDrop({
    maxFiles: 20,
    noClick: true,
    noKeyboard: true,
    disabled: !canUpload || !!nav.view || isSearch,
    onSelect: (file) => upload([file]),
    onSelectMultiple: upload,
    onError: (message) => { if (message) toast.error(message); },
  });
  useLayoutEffect(() => {
    if (open || nav.view || isSearch || !returnPosition.current) return;
    if (openKey) setOpenKey(null);
    const { scroll, top, trigger } = returnPosition.current;
    if (scroll) scroll.scrollTop = top;
    const focusTarget = trigger.isConnected ? trigger : search.current ?? heading.current;
    focusTarget?.focus({ preventScroll: true });
    returnPosition.current = null;
  }, [openKey, !!open, nav.view, isSearch]);

  // 하위 보기를 여닫으면 누른 단추가 사라지므로 초점을 창 이름으로 옮깁니다(논문 정보는 ScholarSearch가 맡음).
  const viewed = useRef(subTitle);
  useEffect(() => {
    if (viewed.current === subTitle) return;
    viewed.current = subTitle;
    if (!isSearch) heading.current?.focus({ preventScroll: true });
  }, [subTitle, isSearch]);

  return (
    <section
      {...drop.getRootProps({ className: "materials-panel" })}
      data-dragging={drop.isDragActive || undefined}
      aria-disabled={undefined}
      aria-label={t("자료")}
    >
      <input {...drop.getInputProps()} />
      {canUpload && (
        <HiddenFileInput
          ref={fileInput}
          accept=".pdf,application/pdf"
          multiple
          onFiles={upload}
        />
      )}
      <PanelToolbar
        head={subTitle ? (
          <header className="materials-panel-head panel-head" data-sub>
            <PanelBack onBack={nav.back} />
            <h2 ref={heading} tabIndex={-1}>{subTitle}</h2>
            {nav.view === "comparisons" && canUpload && data.comparisons.some((item) => item.researchId === researchId && !item.archivedAt) && (
              <HeadAdd label={t("새 비교표")} onClick={() => nav.push("compare-new")} />
            )}
            {nav.view === "folders" && canUpload && folders.length > 0 && (
              <HeadAdd label={t("폴더 만들기")} onClick={() => setFolderRequest((count) => count + 1)} />
            )}
            <PanelModeActions />
            <PanelClose label={t("자료 창 닫기")} onClose={onClose} />
          </header>
        ) : (
          <header className="materials-panel-head panel-head">
            <h2 ref={heading} id="materials-panel-heading" tabIndex={-1}>{t("자료")}</h2>
            {/* 12-03 토스증권식: 추가·가져오기 기능은 머리 줄 + 메뉴 하나에 모아요. */}
            <DropdownMenu>
              <DropdownMenuTrigger>
                <Button variant="ghost" size="icon-sm" aria-label={t("자료 추가")} aria-haspopup="menu">
                  <Icon name="plus" size={18} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {canUpload && (
                  <>
                    <DropdownMenuItem onSelect={() => fileInput.current?.click()}>
                      <Icon name="upload" size={16} />
                      {t("PDF 올리기")}
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => { setTab("materials"); nav.push("doi"); }}>
                      <Icon name="link" size={16} />
                      {t("DOI로 추가")}
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => { setTab("materials"); nav.push("import"); }}>
                      <Icon name="download" size={16} />
                      {t("참고문헌 가져오기")}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </>
                )}
                <DropdownMenuItem onSelect={() => { setTab("materials"); nav.push("bibliography"); }}>
                  <Icon name="book" size={16} />
                  {t("참고문헌 목록")}
                </DropdownMenuItem>
                {canUpload && (
                  <DropdownMenuItem onSelect={() => { setTab("materials"); nav.push("comparisons"); }}>
                    <Icon name="table" size={16} />
                    {t("선행연구 비교표")}
                  </DropdownMenuItem>
                )}
                {canUpload && (
                  <DropdownMenuItem onSelect={() => { setTab("materials"); nav.push("folders"); }}>
                    <Icon name="folder" size={16} />
                    {t("폴더 관리")}
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
            <PanelModeActions />
            <PanelClose label={t("자료 창 닫기")} onClose={onClose} />
          </header>
        )}
        tabs={subTitle ? null : (
          // 시안 A: 옆 창 세 곳(할 일·결정·질문·자료)이 같은 밑줄 탭을 씁니다.
          <div className="tasks-panel-tabs">
            <Tabs
              label={t("자료 창 보기")}
              value={isSearch ? "search" : "materials"}
              onChange={(value) => {
                setTab(value as typeof tab);
                nav.reset();
              }}
              options={[
                { value: "materials", label: t("자료 목록") },
                { value: "search", label: t("논문 찾기") },
              ]}
            />
          </div>
        )}
      />
      <div hidden={!isSearch}>
        <ScholarSearch
          active={isSearch}
          mode={mode}
          materials={materials}
          prefill={searchPrefill}
          selected={selectedWork}
          onDetail={(index) => nav.push(`work:${index}`)}
          onSave={saveReference}
          onFetchPdf={openPdfAction}
          onViewSaved={(id) => nav.push(`material:${id}`)}
          canSave={canUpload}
          onOpenAssistant={() => onAsk()}
        />
      </div>
      {nav.view === "doi" && (
        <ReferenceLookup materials={materials} onSave={saveReference} onFetchPdf={openPdfAction} onViewSaved={(id) => nav.push(`material:${id}`)} />
      )}
      {nav.view === "bibliography" && <ReferenceList researchId={researchId} />}
      {nav.view === "import" && canUpload && <ReferenceImport materials={materials} versions={data.versions} onSave={saveReference} />}
      {nav.view === "comparisons" && canUpload && (
        <ComparisonList
          researchId={researchId}
          onOpen={(id) => nav.push(`comparison:${id}`)}
          onCreate={() => nav.push("compare-new")}
        />
      )}
      {nav.view === "compare-new" && canUpload && (
        <ComparisonCreate
          researchId={researchId}
          onCreated={(id) => nav.replace(`comparison:${id}`)}
        />
      )}
      {nav.view?.startsWith("comparison:") && canUpload && (
        <ComparisonView comparisonId={nav.view.slice(11)} />
      )}
      {nav.view === "folders" && canUpload && (
        // 폴더를 고르면 그 폴더로 거른 목록으로 돌아갑니다. 이름과 +는 창 머리에 있습니다.
        <MaterialFolders
          researchId={researchId}
          value={activeFolder}
          onChange={(id) => { setFolder(id); nav.back(); }}
          embedded
          createRequest={folderRequest}
        />
      )}
      {/* 훑어보는 동안 목록은 뒤로 물러납니다. 창을 크게 보면 목록과 훑어보기를 나란히 둡니다(materials-panel.css). */}
      <div className="materials-panel-main" data-split={(!!open && !nav.view) || undefined}>
      <div
        ref={list}
        className="materials-panel-list"
        hidden={!!nav.view || isSearch}
        data-behind={!!open || undefined}
      >
        {folders.length > 0 && (
          <Choice
            label={t("폴더")}
            value={activeFolder}
            onChange={setFolder}
            size="medium"
            options={[
              { value: "", label: t("모든 폴더") },
              ...folders.map((f) => ({ value: f.id, label: folderPath(folders, f.id) })),
            ]}
          />
        )}
        {all.length > 0 && (
          <SearchField
            ref={search}
            className="materials-panel-search"
            width="100%"
            value={query}
            aria-label={t("자료에서 찾기")}
            placeholder={t("자료에서 찾기")}
            onChange={(event) => setQuery(event.target.value)}
          />
        )}
        {rows.length > 0 && (
          <ul className="materials-panel-rows">
            {rows.map((row) => (
              <li key={`${row.kind}:${row.id}`}>
                <button
                  type="button"
                  className="materials-panel-row"
                  aria-current={`${row.kind}:${row.id}` === activeKey ? "true" : undefined}
                  onClick={(event) => {
                    const scroll = list.current?.closest<HTMLElement>(".ia-panel-tab, .margin-panel") ?? null;
                    returnPosition.current = { scroll, top: scroll?.scrollTop ?? 0, trigger: event.currentTarget };
                    if (scroll) scroll.scrollTop = 0;
                    setOpenKey(`${row.kind}:${row.id}`);
                  }}
                >
                  <RowGlyph row={row} />
                  <span className="materials-panel-row-copy">
                    <span className="materials-panel-row-title">{row.title}</span>
                    <small data-source={row.kind === "material" && !row.latest ? "" : undefined}>
                      {rowMeta(row) && <span>{rowMeta(row)}</span>}
                      <time dateTime={row.updatedAt}>{sinceLabel(row.updatedAt)}</time>
                    </small>
                  </span>
                  <span className="sr-only">{docCoverLabel(row)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {all.length > 0 && !rows.length && (
          <p className="item-detail-empty">
            {t("검색 결과가 없어요.")}
          </p>
        )}
        {!all.length && (
          <PanelIntro
            art={<PaperFan icon={canUpload ? "plus" : undefined} />}
            title={t("아직 글이나 자료가 없어요.")}
            text={canUpload ? t("PDF를 이 창에 끌어 놓아도 돼요.") : undefined}
          >
            {canUpload ? (
              <Button onClick={() => fileInput.current?.click()}>
                <Icon name="upload" size={16} />
                {t("PDF 올리기")}
              </Button>
            ) : (
              <Button variant="secondary" asChild>
                <Link to={docsHref}>{t("원고로 가기")}</Link>
              </Button>
            )}
          </PanelIntro>
        )}
      </div>
      {open && (
        <Peek
          key={activeKey}
          row={open}
          researchId={researchId}
          onBack={selectedMaterial ? nav.back : () => setOpenKey(null)}
          onViewSaved={(id) => nav.push(`material:${id}`)}
          onAsk={onAsk}
          onFetchPdf={open.kind === "material" && open.material.work
            ? openPdfAction(open.material.work, open.material)
            : undefined}
        />
      )}
      </div>
    </section>
  );
}

/** 하위 보기 이름 오른쪽의 추가(+). '자료 +'와 같은 자리입니다. */
function HeadAdd({ label, onClick }: { label: string; onClick(): void }) {
  return (
    <span className="panel-head-add">
      <Hint label={label}>
        <Button variant="ghost" size="icon-sm" aria-label={label} onClick={onClick}>
          <Icon name="plus" size={18} />
        </Button>
      </Hint>
    </span>
  );
}

/** 종류는 글자 대신 종이 모양 표로 보여 줍니다. PDF는 빨간 띠, 글은 파란 띠입니다. */
function RowGlyph({ row, size }: { row: DocRow; size?: "lg" }) {
  if (row.kind === "writing") return <FileGlyph kind="writing" size={size} />;
  if (row.latest) return <FileGlyph fileName={row.latest.fileName} size={size} />;
  return <FileGlyph kind={row.material.externalUrl ? "link" : "reference"} size={size} />;
}

/** 이름 아래 한 줄: 참고문헌은 저자와 해, 링크는 주소, 파일은 버전. 고친 날은 따로 둡니다(창이 넓으면 오른쪽 끝 칸). */
function rowMeta(row: DocRow): string {
  if (row.kind === "writing") return "";
  const { externalUrl, type, work } = row.material;
  if (type === "reference" && work) return referenceLine(work.cslJson);
  if (externalUrl) return domainOf(externalUrl);
  return row.latest && row.latest.number > 1 ? t("버전 {number}", { number: row.latest.number }) : "";
}

/** 훑어보기(06 §5): 글은 읽기 전용 본문, PDF는 작은 보기(쪽 넘기기), 링크는 주소. */
function Peek({
  row,
  researchId,
  onBack,
  onViewSaved,
  onAsk,
  onFetchPdf,
}: {
  row: DocRow;
  researchId: string;
  onBack(): void;
  onViewSaved(id: string): void;
  onAsk(context: AIContext): void;
  onFetchPdf?: FetchOpenPdf;
}) {
  const { data, save, openFile } = useWorkspace();
  const location = useLocation();
  const [page, setPage] = useState(1);
  const [asking, setAsking] = useState(false);
  const [taking, setTaking] = useState(false);
  const back = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => back.current?.focus({ preventScroll: true }), []);
  const base = `/r/${researchId}/docs`;
  const href =
    row.kind === "writing" ? `${base}/w/${row.id}` : `${base}/m/${row.id}`;
  const link = row.kind === "material" ? row.material.externalUrl : undefined;
  const latest = row.kind === "material" ? row.latest : undefined;
  const meeting = takeAlongMeeting(
    location.pathname,
    data.meetings,
    researchId,
  );
  const taken = !!(meeting && latest && !withVersion(meeting, latest));

  async function ask() {
    if (row.kind === "writing") {
      const d = row.document;
      onAsk({
        kind: "documents",
        id: d.id,
        title: d.title,
        revision: d.revision,
      });
      return;
    }
    if (!latest) return;
    setAsking(true);
    try {
      // PDF는 보고 있는 쪽의 글자를 근거로 보냅니다(서버가 판·쪽·글자를 함께 받음).
      const { text } = await readPDFPage(await openFile(latest), page);
      onAsk({
        kind: "versions",
        id: latest.id,
        title: `${row.material.title} v${latest.number}`,
        page,
        text,
      });
    } catch (error) {
      toast.error(friendlyError(error));
    } finally {
      setAsking(false);
    }
  }

  async function takeAlong() {
    if (!meeting || !latest) return;
    const current = data.meetings.find((m) => m.id === meeting.id) ?? meeting;
    const next = withVersion(current, latest);
    if (!next) return;
    setTaking(true);
    try {
      await save("meetings", next);
      toast.success(t("이 미팅에 가져갔어요."));
    } catch (error) {
      toast.error(friendlyError(error));
    } finally {
      setTaking(false);
    }
  }

  const meta =
    row.kind === "writing"
      ? [
          documentTypeLabel(row.document.type),
          t("{count}자", { count: row.document.text.length.toLocaleString() }),
          sinceLabel(row.updatedAt),
        ]
      : link
        ? [t("링크"), domainOf(link)]
        : [
            row.material.type === "reference" ? t("참고문헌") : materialTypeLabel(row.material.type),
            latest ? t("버전 {number}", { number: latest.number }) : t("파일 없음"),
            sinceLabel(row.updatedAt),
          ];

  return (
    <div className="materials-peek-frame">
      <div className="materials-peek-back">
        <Button variant="ghost" size="sm" ref={back} onClick={onBack}>
          <Icon name="arrow-left" size={16} />
          {t("목록")}
        </Button>
      </div>
      <article className="materials-peek" aria-labelledby="materials-peek-title">
      <header className="materials-peek-head">
        <RowGlyph row={row} size="lg" />
        <div>
          <h3 id="materials-peek-title">{row.title}</h3>
          <p className="materials-peek-meta">{meta.filter(Boolean).join(" · ")}</p>
        </div>
      </header>
      {row.kind === "material" && <MaterialBibliography material={row.material} />}
      {row.kind === "material" && latest && (
        <PdfBibliography material={row.material} version={latest} onViewSaved={onViewSaved} />
      )}
      {row.kind === "material" && row.material.work && !latest && onFetchPdf &&
        (row.material.work.oa?.url || row.material.work.doi?.startsWith("10.48550/arxiv.")) &&
        openPdfInput(row.material.work) && (
          <OpenPdfAction work={row.material.work} fetchPdf={onFetchPdf} />
        )}
      <IconActions>
        {link ? (
          <IconAction icon="external" label={t("열기")} name={t("링크 열기")} href={link} />
        ) : (
          <IconAction icon="arrow-up-right" label={t("열기")} to={href} />
        )}
        {row.kind === "material" && latest && (
          <IconAction icon="book" label={t("번역")} name={t("번역과 요약")} to={`${href}?panel=translate`} />
        )}
        {(row.kind === "writing" || latest) && (
          <IconAction
            icon="sparkles"
            label={asking ? t("읽는 중") : t("도우미")}
            name={asking ? undefined : t("연구 도우미에게 묻기")}
            disabled={asking}
            onClick={() => void ask()}
          />
        )}
        {meeting && latest && (
          <IconAction
            icon={taken ? "check" : "calendar"}
            label={taken ? t("가져갔어요") : t("가져가기")}
            name={taken ? t("이 미팅에 가져갔어요") : t("이 미팅에 가져가기")}
            disabled={taken || taking}
            onClick={() => void takeAlong()}
          />
        )}
      </IconActions>
      {row.kind === "writing" ? (
        row.document.text.trim() ? (
          <DocReadOnly content={row.document.content} />
        ) : (
          <p className="item-detail-empty">{t("아직 내용이 없어요.")}</p>
        )
      ) : link ? (
        <p className="materials-peek-url">{link}</p>
      ) : latest ? (
        <div className="materials-peek-pdf">
          <PdfViewer version={latest} onPageChange={setPage} />
        </div>
      ) : (
        <p className="item-detail-empty">{t("올린 파일이 없어요.")}</p>
      )}
      </article>
    </div>
  );
}
