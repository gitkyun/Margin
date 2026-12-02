import { PanelModeActions } from "@/components/margin-panel/PanelModeActions";
import { SearchField } from "@/components/ui/input";
import { t } from "@/lib/i18n";
import { useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icons";
import { PdfViewer } from "@/components/PdfViewer";
import { useWorkspace } from "@/lib/workspace";
import { koreanScore } from "@/lib/hangul-search";
import { friendlyError } from "@/lib/supabase";
import { FileDropzone } from "@/components/ui/file-upload";
import { useFileDrop } from "@/lib/use-file-drop";
import { useUploadQueue } from "@/lib/upload-queue";
import { readPDFPage } from "@/lib/pdf-text";
import { docRows, folderPath, type DocRow } from "@/lib/docs-list";
import { Choice } from "@/components/experience";
import { MaterialFolders } from "@/components/MaterialFolders";
import { Disclosure } from "@/components/ui/disclosure";
import {
  documentTypeLabel,
  domainOf,
  materialTypeLabel,
  sinceLabel,
} from "@/lib/docs-labels";
import { takeAlongMeeting, withVersion } from "@/lib/materials-panel";
import type { AIContext } from "@/lib/domain";
import { DocReadOnly } from "./DocReadOnly";
import "./materials-panel.css";

/**
 * 자료 창(IA v2 P4, 06 §5). 다른 화면을 보면서 글·자료를 찾아 곁에서 훑어봅니다. 편집은 여기서 하지 않습니다.
 * 목록은 최근 고친 순이고, 줄을 누르면 창 안에서 훑어보기가 열립니다(목록은 숨길 뿐이라 찾기·스크롤이 남음).
 */
export function MaterialsPanel({
  researchId,
  onClose,
  onAsk,
}: {
  researchId: string;
  onClose(): void;
  /** [연구 도우미에게 묻기]: 이 근거 칩을 놓고 연구 도우미 창을 엽니다. */
  onAsk(context: AIContext): void;
}) {
  const { data, user } = useWorkspace();
  const uploadQueue = useUploadQueue();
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
  const open = all.find((row) => `${row.kind}:${row.id}` === openKey);
  const docsHref = `/r/${researchId}/docs`;
  const research = data.researches.find((r) => r.id === researchId);
  const canUpload = !!research && !research.archivedAt && (
    research.ownerId === user.id ||
    data.members.some((m) => m.researchId === researchId && m.userId === user.id && m.status === "active")
  );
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
    disabled: !canUpload,
    onSelect: (file) => upload([file]),
    onSelectMultiple: upload,
    onError: (message) => { if (message) toast.error(message); },
  });
  useLayoutEffect(() => {
    if (open || !returnPosition.current) return;
    if (openKey) setOpenKey(null);
    const { scroll, top, trigger } = returnPosition.current;
    if (scroll) scroll.scrollTop = top;
    const focusTarget = trigger.isConnected ? trigger : search.current ?? heading.current;
    focusTarget?.focus({ preventScroll: true });
    returnPosition.current = null;
  }, [openKey, !!open]);

  return (
    <section
      {...drop.getRootProps({ className: "materials-panel" })}
      aria-labelledby="materials-panel-heading"
    >
      <input {...drop.getInputProps()} />
      {canUpload && (
        <input
          ref={fileInput}
          type="file"
          accept=".pdf,application/pdf"
          multiple
          hidden
          onChange={(event) => {
            upload(Array.from(event.target.files ?? []));
            event.target.value = "";
          }}
        />
      )}
      <header className="materials-panel-head">
        <h2 ref={heading} id="materials-panel-heading" tabIndex={-1}>{t("글·자료")}</h2>
        <PanelModeActions />
        <Button
          variant="ghost"
          size="icon-sm"
          className="ia-panel-close"
          aria-label={t("글·자료 창 닫기")}
          onClick={onClose}
        >
          <Icon name="close" size={18} />
        </Button>
      </header>
      {canUpload && (
        <FileDropzone
          label={drop.isDragActive ? t("놓으면 추가할 PDF를 확인해요") : t("PDF 올리기")}
          hint={t("PDF 파일 · 500MB 이하")}
          compact
          dragging={drop.isDragActive}
          onPick={() => fileInput.current?.click()}
        />
      )}
      <div ref={list} className="materials-panel-list" hidden={!!open}>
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
        {canUpload && (
          <Disclosure summary={t("폴더 관리")}>
            <MaterialFolders researchId={researchId} value={activeFolder} onChange={setFolder} embedded />
          </Disclosure>
        )}
        {all.length > 0 && (
          <SearchField
            ref={search}
            className="materials-panel-search"
            width="100%"
            value={query}
            aria-label={t("글·자료에서 찾기")}
            placeholder={t("글·자료에서 찾기")}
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
                  onClick={(event) => {
                    const scroll = list.current?.closest<HTMLElement>(".ia-panel-tab, .margin-panel") ?? null;
                    returnPosition.current = { scroll, top: scroll?.scrollTop ?? 0, trigger: event.currentTarget };
                    if (scroll) scroll.scrollTop = 0;
                    setOpenKey(`${row.kind}:${row.id}`);
                  }}
                >
                  <Icon name={rowIcon(row)} size={16} />
                  <span className="materials-panel-row-title">{row.title}</span>
                  <small>{sinceLabel(row.updatedAt)}</small>
                  <span className="sr-only">
                    {row.kind === "writing" ? t("글") : t("자료")}
                  </span>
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
          <div className="materials-panel-empty">
            <p className="item-detail-empty">
              {t("아직 글이나 자료가 없어요.")}
            </p>
            <Button variant="outline" size="sm" asChild>
              <Link to={docsHref}>{t("글·자료로 가기")}</Link>
            </Button>
          </div>
        )}
      </div>
      {open && (
        <Peek
          key={openKey}
          row={open}
          researchId={researchId}
          onBack={() => setOpenKey(null)}
          onAsk={onAsk}
        />
      )}
    </section>
  );
}

function rowIcon(row: DocRow): string {
  if (row.kind === "writing") return "edit";
  return row.material.externalUrl ? "link" : "file";
}

/** 훑어보기(06 §5): 글은 읽기 전용 본문, PDF는 작은 보기(쪽 넘기기), 링크는 주소. */
function Peek({
  row,
  researchId,
  onBack,
  onAsk,
}: {
  row: DocRow;
  researchId: string;
  onBack(): void;
  onAsk(context: AIContext): void;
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
            materialTypeLabel(row.material.type),
            latest ? `v${latest.number}` : t("파일 없음"),
            sinceLabel(row.updatedAt),
          ];

  return (
    <article className="materials-peek" aria-labelledby="materials-peek-title">
      <Button
        variant="ghost"
        size="sm"
        className="materials-peek-back"
        ref={back}
        onClick={onBack}
      >
        <Icon name="arrow-left" size={16} />
        {t("목록")}
      </Button>
      <h3 id="materials-peek-title">{row.title}</h3>
      <p className="materials-peek-meta">{meta.filter(Boolean).join(" · ")}</p>
      <div className="materials-peek-actions">
        {link ? (
          <Button variant="outline" size="sm" asChild>
            <a href={link} target="_blank" rel="noopener noreferrer">
              {t("링크 열기")}
            </a>
          </Button>
        ) : (
          <Button variant="outline" size="sm" asChild>
            <Link to={href}>{t("열기")}</Link>
          </Button>
        )}
        {row.kind === "material" && latest && (
          <Button variant="outline" size="sm" asChild>
            <Link to={`${href}?panel=translate`}>
              <Icon name="book" variant="fill" size={15} />
              {t("번역·요약")}
            </Link>
          </Button>
        )}
        {(row.kind === "writing" || latest) && (
          <Button
            variant="outline"
            size="sm"
            disabled={asking}
            onClick={() => void ask()}
          >
            <Icon name="sparkles" variant="fill" size={16} />
            {asking ? t("읽는 중") : t("연구 도우미에게 묻기")}
          </Button>
        )}
        {meeting && latest && (
          <Button
            variant="outline"
            size="sm"
            disabled={taken || taking}
            onClick={() => void takeAlong()}
          >
            {taken ? t("이 미팅에 가져갔어요") : t("이 미팅에 가져가기")}
          </Button>
        )}
      </div>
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
  );
}
