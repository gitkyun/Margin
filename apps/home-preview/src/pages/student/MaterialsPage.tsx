import { t } from "@/lib/i18n";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icons";
import { EmptyState } from "@/components/common";
import { SectionBoundary } from "@/components/SectionBoundary";
import { PdfViewer, type PdfViewerHandle } from "@/components/PdfViewer";
import {
  LinkCard,
  MaterialHeader,
  MaterialInfo,
  MaterialInfoDialog,
  MoveFolderDialog,
} from "@/pages/docs/MaterialView";
import {
  MATERIAL_TYPE_LABELS,
  useMaterialUpload,
} from "@/pages/docs/MaterialUpload";
import { useActivePdf } from "@/lib/active-pdf";
import { useWorkspace } from "@/lib/workspace";
import { safeUrl, type Material } from "@/lib/domain";
import { BackLink } from "./shared";
import { docsListHref } from "@/lib/open-tabs";
import { useMediaQuery } from "@/lib/use-media-query";
import { queryDown } from "@/design/responsive";
import { manuscriptReviewParams } from "@/lib/manuscript-route";
import { canEditResearch } from "@/lib/review-permissions";
import { MemoDialog } from "@/pages/docs/MemoDialog";
import { Hint } from "@/components/ui/hint";
import { labVersions } from "@/parts/lab-samples";
import { part } from "@/parts/store";

const materialTypes = MATERIAL_TYPE_LABELS;
const PHONE_QUERY = queryDown("sm");
export function MaterialsPage() {
  const { researchId = "", materialId } = useParams();
  const { data, user, save, remove } = useWorkspace();
  const {
    setActivePdf,
    isTranslateOpen,
    openTranslate,
    toggleTranslate,
    askWithContext,
  } = useActivePdf();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const uploader = useMaterialUpload(researchId);
  const [editing, setEditing] = useState<Material | null>(null);
  const activeFolders = data.folders.filter(
    (f) => f.researchId === researchId && !f.archivedAt,
  );
  const hasCollaborators =
    data.members.filter(
      (m) => m.researchId === researchId && m.status === "active",
    ).length > 1;
  const current = data.materials.find(
    (item) => item.id === materialId && item.researchId === researchId,
  );
  const versions = labVersions(
    data.versions
      .filter((item) => item.materialId === materialId)
      .sort((a, b) => b.number - a.number),
  );
  const selected =
    versions.find(
      (item) => item.id === (params.get("ver") ?? params.get("version")),
    ) ?? versions[0];
  // 자료 보기(W3, 05 §4): 주소에 ?ver=(예전 ?version=)와 ?page=가 남습니다.
  const viewer = useRef<PdfViewerHandle>(null);
  const [moving, setMoving] = useState(false);
  // D22 휴대폰: PDF는 폭에 맞춰 읽고, 아래 줄에서 짧은 메모와 이 PDF로 검토 요청을 시작해요(시안 B-3).
  const phone = useMediaQuery(PHONE_QUERY);
  const [memoOpen, setMemoOpen] = useState(false);
  const canEdit = canEditResearch(
    data.researches.find((item) => item.id === researchId),
    user.id,
    data,
  );
  const reviewable =
    canEdit &&
    !!current &&
    !current.archivedAt &&
    selected?.mimeType === "application/pdf" &&
    !selected.archivedAt;
  function requestReview() {
    if (!selected) return;
    setParams(manuscriptReviewParams(params, selected.id));
  }
  const [currentPage, setCurrentPage] = useState(1);
  const previousVersion = useRef<string | undefined>(undefined);
  function pickVersion(id: string) {
    const next = new URLSearchParams(params);
    next.delete("version");
    next.delete("page");
    next.set("ver", id);
    setParams(next);
    setCurrentPage(1);
  }
  function rememberPage(page: number) {
    setCurrentPage(page);
    if ((params.get("page") ?? "") === (page > 1 ? String(page) : "")) return;
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (page > 1) next.set("page", String(page));
        else next.delete("page");
        return next;
      },
      { replace: true },
    );
  }
  const rawPage = Number(params.get("page"));
  const initialPage = Number.isFinite(rawPage) ? Math.max(1, Math.round(rawPage)) : 1;
  // URL changes from history or a deep link also apply when the PDF stays mounted.
  useEffect(() => {
    const versionChanged = selected?.id !== previousVersion.current;
    previousVersion.current = selected?.id;
    if (versionChanged) setCurrentPage(initialPage);
    if (selected && (versionChanged ? initialPage > 1 : currentPage !== initialPage))
      viewer.current?.goToPage(initialPage);
  }, [selected?.id, initialPage]);

  // 열린 PDF를 전역 사이드바의 문맥형 '번역' 탭과 동기화합니다.
  useEffect(() => {
    if (!current || !selected) {
      setActivePdf(null);
      return;
    }
    setActivePdf({
      researchId,
      material: current,
      version: selected,
      currentPage,
      getPageText: (p) => viewer.current?.getPageText(p) ?? Promise.resolve(""),
      getAllText: (max) =>
        viewer.current?.getAllText(max) ?? Promise.resolve(""),
      goToPage: (p) => viewer.current?.goToPage(p),
    });
  }, [researchId, current, selected, currentPage, setActivePdf]);

  useEffect(() => () => setActivePdf(null), [setActivePdf]);

  async function archiveCurrent(material: Material) {
    if (material.archivedAt) {
      try {
        await save("materials", { ...material, archivedAt: undefined });
        toast.success(t("복원했어요."));
      } catch (e) {
        toast.error((e as Error).message);
      }
      return;
    }
    navigate(docsListHref(researchId, user.id));
    try {
      await remove("materials", material.id);
    } catch (e) {
      toast.error((e as Error).message);
      return;
    }
    toast.success(t("보관했어요. 검토에 쓴 파일은 그대로 남아요."), {
      duration: 6000,
      action: {
        label: t("되돌리기"),
        onClick: () =>
          void save("materials", { ...material, archivedAt: undefined })
            .then(() => toast.success(t("복원했어요.")))
            .catch((e: Error) => toast.error(e.message)),
      },
    });
  }
  const info = (
    <MaterialInfo
      researchId={researchId}
      versions={versions}
      selected={selected}
      onVersion={pickVersion}
    />
  );
  if (materialId && !current)
    return (
      <>
        <BackLink to={`/r/${researchId}/docs?kind=material`}>
          {t("자료 목록")}
        </BackLink>
        <EmptyState
          title={t("자료를 열 수 없어요")}
          description={t("이 연구의 자료 목록에서 다시 선택해 주세요.")}
        />
      </>
    );
  return (
    <div className="student-page">
      {current ? (
        <div className="material-view">
          {/* 휴대폰 폭에서는 열어 둔 탭 줄이 없어 뒤로 가기로 목록에 갑니다(05 §3.1). */}
          <span className="material-view-back">
            <BackLink to={docsListHref(researchId, user.id)}>{t("원고")}</BackLink>
          </span>
          <MaterialHeader
            material={current}
            typeLabel={materialTypes[current.type]}
            versions={versions}
            selected={selected}
            onVersion={pickVersion}
            onUpload={() => uploader.start({ material: current })}
            onDownload={() => viewer.current?.download()}
            onEdit={() => setEditing({ ...current })}
            onMove={() => setMoving(true)}
            archived={!!current.archivedAt}
            onArchive={() => void archiveCurrent(current)}
            onReview={reviewable && !phone ? requestReview : undefined}
            info={info}
          />
          <div className="material-view-body" data-pdf={!!selected || undefined}>
            <div className="material-view-main">
              {current.externalUrl && safeUrl(current.externalUrl) && (
                <LinkCard
                  url={safeUrl(current.externalUrl)!}
                  onCopy={() => {
                    void navigator.clipboard
                      .writeText(current.externalUrl!)
                      .then(() => toast.success(t("링크를 복사했어요")))
                      .catch(() =>
                        toast.error(
                          t(
                            "링크를 복사하지 못했어요. 링크를 직접 선택해 복사해 주세요.",
                          ),
                        ),
                      );
                  }}
                />
              )}
              {selected ? (
                <SectionBoundary resetKeys={[selected.id]}>
                  <PdfViewer
                    key={selected.id}
                    ref={viewer}
                    version={selected}
                    hideDownload
                    onPageChange={rememberPage}
                    onTranslateSelection={(pick) => openTranslate(pick)}
                    onAskSelection={(pick) =>
                      askWithContext({
                        kind: "versions",
                        id: selected.id,
                        title: `${current.title} v${selected.number}`,
                        page: pick.page,
                        text: pick.text,
                      })
                    }
                    toolbarEnd={
                      <>
                        <span
                          className="pdf-toolbar-divider"
                          aria-hidden="true"
                        />
                        {part("pdf-toolbar") === 3 ? (
                          <Hint label={t("번역과 요약")}>
                            <Button
                              variant={isTranslateOpen ? "secondary" : "ghost"}
                              size="icon-sm"
                              aria-label={t("번역과 요약")}
                              aria-pressed={isTranslateOpen}
                              onClick={toggleTranslate}
                            >
                              <Icon name="book" size={16} />
                            </Button>
                          </Hint>
                        ) : (
                          <Button
                            variant={isTranslateOpen ? "secondary" : "outline"}
                            size="xs"
                            className="pdf-translate"
                            aria-pressed={isTranslateOpen}
                            onClick={toggleTranslate}
                          >
                            <Icon name="book" variant="fill" size={14} />
                            {t("번역과 요약")}
                          </Button>
                        )}
                      </>
                    }
                  />
                </SectionBoundary>
              ) : (
                <section className="surface">
                  <EmptyState
                    title={t("아직 올린 파일이 없어요")}
                    description={
                      current.externalUrl
                        ? t(
                            "지금 내용을 남기거나 교수님께 수정 결과를 확인받으려면 PDF 파일을 추가해 주세요.",
                          )
                        : undefined
                    }
                    action={
                      <Button
                        variant="outline"
                        onClick={() => uploader.start({ material: current })}
                      >
                        {t("PDF 추가")}
                      </Button>
                    }
                  />
                </section>
              )}
              {phone && selected && canEdit && !current.archivedAt && (
                <div className="material-phone-bar">
                  <Button variant="soft" onClick={() => setMemoOpen(true)}>
                    {t("메모 남기기")}
                  </Button>
                  {reviewable && (
                    <Button onClick={requestReview}>
                      {t("이 PDF로 검토 요청")}
                    </Button>
                  )}
                </div>
              )}
            </div>
            {!selected && (
              <aside className="material-view-side" aria-label={t("자료 정보")}>
                {info}
              </aside>
            )}
          </div>
          <MoveFolderDialog
            open={moving}
            onOpenChange={setMoving}
            folders={activeFolders}
            value={current.folderId}
            onMove={async (folderId) => {
              if ((current.folderId ?? undefined) === folderId) return;
              await save("materials", { ...current, folderId });
              const folder = activeFolders.find((f) => f.id === folderId);
              toast.success(
                folder
                  ? t("‘{title}’을 ‘{folder}’ 폴더로 옮겼어요.", {
                      title: current.title,
                      folder: folder.title,
                    })
                  : t("‘{title}’을 폴더에서 뺐어요.", { title: current.title }),
              );
            }}
          />
        </div>
      ) : (
        <>
          <BackLink to={docsListHref(researchId, user.id)}>{t("원고")}</BackLink>
          <EmptyState
            title={t("자료를 열 수 없어요")}
            description={t("이 연구의 자료 목록에서 다시 선택해 주세요.")}
          />
        </>
      )}
      {uploader.node}
      {memoOpen && current && selected && (
        <MemoDialog
          researchId={researchId}
          link={{ pdfRef: { versionId: selected.id, page: currentPage } }}
          hint={t("{title} {page}쪽을 가리키는 할 일로 남아요.", {
            title: current.title,
            page: currentPage,
          })}
          doneMessage={t("메모를 할 일로 남겼어요. 할 일에서 이 쪽을 다시 열 수 있어요.")}
          onClose={() => setMemoOpen(false)}
        />
      )}
      {editing && (
        <MaterialInfoDialog
          open
          onOpenChange={(open) => {
            if (!open) setEditing(null);
          }}
          material={editing}
          canEditVisibility={
            !editing.createdBy || editing.createdBy === user.id
          }
          hasCollaborators={hasCollaborators}
          typeOptions={(
            ["draft", "reference", "analysis", "other"] as const
          ).map((value) => ({ value, label: materialTypes[value] }))}
          onSave={async (next) => {
            await save("materials", next);
            toast.success(t("자료 정보를 저장했어요."));
          }}
        />
      )}
    </div>
  );
}
