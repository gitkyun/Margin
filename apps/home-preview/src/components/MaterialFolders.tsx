import { t } from "@/lib/i18n";
import { friendlyError } from "@/lib/supabase";
import { RowContextMenu } from "@/components/row-actions/RowActions";
import { useEffect, useRef, useState, type CSSProperties, type DragEvent } from "react";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useWorkspace } from "@/lib/workspace";
import { recordBase, type Material, type MaterialFolder } from "@/lib/domain";
import {
  MATERIAL_DRAG_TYPE,
  parentFolderOptions,
  rootFolders,
} from "@/lib/material-folders";
import "./material-library.css";
import { Icon } from "./icons";
import { PanelIntro } from "./margin-panel/PanelIntro";
import { Button } from "./ui/button";
import { Choice } from "./experience";
import { useDisabledReason } from "./common";
import { Disclosure } from "./ui/disclosure";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogFooter,
} from "./ui/dialog";

/**
 * 자료를 폴더로 옮겨요(끌어 놓기와 ‘폴더로 옮기기’ 메뉴가 함께 씀).
 * folderId가 없으면 폴더에서 빼요. 저장은 사용자가 놓거나 고른 때만 해요.
 */
export function useMoveMaterial() {
  const { data, save } = useWorkspace();
  return async (material: Material, folderId: string | undefined) => {
    if ((material.folderId ?? undefined) === folderId) return;
    const folder = data.folders.find((f) => f.id === folderId);
    try {
      await save("materials", { ...material, folderId });
      toast.success(
        folder
          ? t("‘{title}’을 ‘{folder}’ 폴더로 옮겼어요.", {
              title: material.title,
              folder: folder.title,
            })
          : t("‘{title}’을 폴더에서 뺐어요.", { title: material.title }),
      );
    } catch (e) {
      toast.error(friendlyError(e));
    }
  };
}

export function MaterialFolders({
  researchId,
  value,
  onChange,
  embedded = false,
  createRequest,
}: {
  researchId: string;
  value: string;
  onChange: (v: string) => void;
  /** 글·자료 목록(IA v2 05 §2.2)의 분류 열 안: '모든 자료'·'보관한 자료'는 그 열이 맡아요. */
  embedded?: boolean;
  /** 자료 창처럼 이름과 +를 창 머리가 맡으면, 누를 때마다 커지는 수를 넘겨요. 여기서는 머리를 그리지 않아요. */
  createRequest?: number;
}) {
  const move = useMoveMaterial();
  // 접은 폴더(처음에는 모두 펼쳐 둬요)와 지금 자료를 끌어 올려 둔 폴더
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const { data, save } = useWorkspace(),
    folders = data.folders.filter(
      (f) => f.researchId === researchId && !f.archivedAt,
    ),
    [draft, setDraft] = useState<MaterialFolder | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    titleReason = useDisabledReason(
      draft &&
        !draft.title.trim() &&
        t("폴더 이름을 입력하면 저장할 수 있어요."),
    );
  /** 폴더 행이 자료를 받아요. 다른 끌기(파일·글자)는 무시해요. */
  function dropProps(target: string, folderId: string | undefined) {
    const accepts = (e: DragEvent) =>
      e.dataTransfer.types.includes(MATERIAL_DRAG_TYPE);
    return {
      "data-drop": dropTarget === target ? "true" : undefined,
      onDragOver: (e: DragEvent) => {
        if (!accepts(e)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        setDropTarget(target);
      },
      onDragLeave: (e: DragEvent) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null))
          setDropTarget((v) => (v === target ? null : v));
      },
      onDrop: (e: DragEvent) => {
        if (!accepts(e)) return;
        e.preventDefault();
        setDropTarget(null);
        const material = data.materials.find(
          (m) =>
            m.id === e.dataTransfer.getData(MATERIAL_DRAG_TYPE) &&
            m.researchId === researchId &&
            !m.archivedAt,
        );
        if (material) void move(material, folderId);
      },
    };
  }
  function toggle(id: string) {
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  function node(f: MaterialFolder, depth = 0) {
    if (depth > 12) return null;
    const children = folders.filter((c) => c.parentId === f.id);
    const open = !collapsed.has(f.id);
    const childListId = `folder-children-${f.id}`;
    return (
      <li key={f.id} className="folder-node">
        <RowContextMenu
          actions={[
            {
              id: "open",
              label: t("열기"),
              icon: "folder",
              onSelect: () => onChange(f.id),
            },
            {
              id: "edit",
              label: t("폴더 수정"),
              icon: "edit",
              onSelect: () => {
                setDraft({ ...f });
                setError("");
              },
            },
            {
              id: "child",
              label: t("하위 폴더 만들기"),
              icon: "plus",
              onSelect: () => {
                setDraft({
                  ...recordBase(researchId),
                  title: "",
                  parentId: f.id,
                });
                setError("");
              },
            },
          ]}
        >
          <div
            className="folder-tree-row"
            style={{ "--depth": depth } as CSSProperties}
            {...dropProps(f.id, f.id)}
          >
            {children.length > 0 ? (
              <Button
                variant="ghost"
                size="icon-xs"
                className="folder-toggle"
                aria-expanded={open}
                aria-controls={childListId}
                aria-label={
                  open
                    ? t("{title} 하위 폴더 접기", { title: f.title })
                    : t("{title} 하위 폴더 펼치기", { title: f.title })
                }
                onClick={() => toggle(f.id)}
              >
                <Icon name="chevron-right" size={14} />
              </Button>
            ) : (
              <span className="folder-toggle-space" aria-hidden="true" />
            )}
            <button
              type="button"
              className="folder-select"
              aria-pressed={value === f.id}
              onClick={() => onChange(f.id)}
            >
              <Icon name="folder" size={16} />
              <span>{f.title}</span>
              <small>
                {data.materials.filter(
                  (m) => m.folderId === f.id && !m.archivedAt,
                ).length +
                  (embedded
                    ? data.documents.filter(
                        (d) => d.folderId === f.id && !d.archivedAt,
                      ).length
                    : 0)}
              </small>
            </button>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={t("{title} 폴더 편집", { title: f.title })}
              onClick={() => {
                setDraft({ ...f });
                setError("");
              }}
            >
              <Icon name="edit" size={16} />
            </Button>
          </div>
        </RowContextMenu>
        {children.length > 0 && open && (
          <ul id={childListId} className="folder-children">
            {children.map((c) => node(c, depth + 1))}
          </ul>
        )}
      </li>
    );
  }
  function create() {
    setDraft({
      ...recordBase(researchId),
      title: "",
      parentId: value && value !== "archived" ? value : undefined,
    });
    setError("");
  }
  const headless = createRequest !== undefined;
  const filled = [...data.materials, ...data.documents].some(
    (item) => !item.archivedAt && folders.some((f) => f.id === item.folderId),
  );
  const handled = useRef(createRequest);
  useEffect(() => {
    if (createRequest === handled.current) return;
    handled.current = createRequest;
    create();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [createRequest]);
  return (
    <aside className="folder-tree" data-headless={headless || undefined}>
      {!headless && (
        <div className="section-heading">
          <h2>{t("폴더")}</h2>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("폴더 만들기")}
            onClick={create}
          >
            <Icon name="plus" size={17} />
          </Button>
        </div>
      )}
      {headless && !folders.length && (
        <PanelIntro
          art={
            <span className="panel-intro-tile">
              <Icon name="folder" variant="fill" size={28} />
            </span>
          }
          title={t("자료를 폴더로 나눠요")}
          text={t("주제나 장별로 모아 두면 찾기 쉬워요.")}
        >
          <Button onClick={create}>{t("폴더 만들기")}</Button>
        </PanelIntro>
      )}
      {!embedded && (
        <button
          className="folder-all"
          aria-pressed={!value}
          onClick={() => onChange("")}
          {...dropProps("all", undefined)}
        >
          <Icon name="folder" size={17} />
          {t("모든 자료")}
        </button>
      )}
      {folders.length > 0 && (
        <ul className="folder-tree-list" aria-label={t("폴더 목록")}>
          {rootFolders(folders).map((f) => node(f))}
        </ul>
      )}
      {folders.length > 0 && !headless && (
        <p className="folder-drop-hint">
          {t(
            "글이나 자료를 폴더로 끌어 놓거나, 메뉴의 ‘폴더로 옮기기’로 옮길 수 있어요.",
          )}
        </p>
      )}
      {/* 자료 창에서는 아직 아무것도 담지 않았을 때만 넣는 법을 알려 줍니다. */}
      {folders.length > 0 && headless && !filled && (
        <p className="folder-drop-hint">
          {t("원고의 자료 줄에서 ⋯를 누르면 폴더로 옮길 수 있어요.")}
        </p>
      )}
      {!embedded && (
        <button
          className="folder-all"
          aria-pressed={value === "archived"}
          onClick={() => onChange("archived")}
        >
          <Icon name="archive" size={17} />
          {t("보관한 자료")}
        </button>
      )}
      {data.folders.some(
        (f) => f.researchId === researchId && f.archivedAt,
      ) && (
        <Disclosure className="archived-folders" summary={t("보관한 폴더")}>
          {data.folders
            .filter((f) => f.researchId === researchId && f.archivedAt)
            .map((f) => (
              <div className="folder-tree-row archived-folder-row" key={f.id}>
                <span>{f.title}</span>
                <Button
                  variant="outline"
                  size="xs"
                  aria-label={t("{title} 폴더 복원", { title: f.title })}
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      await save("folders", {
                        ...f,
                        parentId: folders.some((p) => p.id === f.parentId)
                          ? f.parentId
                          : undefined,
                        archivedAt: undefined,
                      });
                      toast.success(t("폴더를 복원했어요"));
                    } catch (e) {
                      toast.error(friendlyError(e));
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  {t("복원")}
                </Button>
              </div>
            ))}
        </Disclosure>
      )}
      <Dialog
        open={!!draft}
        onOpenChange={(v) => !v && !busy && setDraft(null)}
      >
        <DialogContent showCloseButton={false} className="rms-dialog">
          <DialogHeader>
            <DialogTitle>
              {folders.some((f) => f.id === draft?.id)
                ? t("폴더 편집")
                : t("폴더 만들기")}
            </DialogTitle>
            <DialogDescription>
              {t(
                "자료를 주제별로 묶을 수 있어요. 폴더를 보관해도 안의 자료와 검토 기록은 그대로 남아요.",
              )}
            </DialogDescription>
          </DialogHeader>
          {draft && (
            <form
              noValidate
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                setError("");
                try {
                  await save("folders", {
                    ...draft,
                    title: draft.title.trim(),
                  });
                  setDraft(null);
                } catch (e) {
                  setError(friendlyError(e));
                } finally {
                  setBusy(false);
                }
              }}
            >
              <DialogBody>
                <label className="field">
                  {t("폴더 이름")}
                  <Input
                    value={draft.title}
                    maxLength={120}
                    required
                    onChange={(e) =>
                      setDraft({ ...draft, title: e.target.value })
                    }
                  />
                </label>
                {titleReason.node}
                <label className="field">
                  {t("상위 폴더")}
                  <Choice
                    label={t("상위 폴더")}
                    value={draft.parentId ?? ""}
                    onChange={(v) =>
                      setDraft({ ...draft, parentId: v || undefined })
                    }
                    options={[
                      { value: "", label: t("없음") },
                      // 자기 자신과 하위 폴더는 상위 폴더로 고를 수 없어요(순환 방지).
                      ...parentFolderOptions(folders, draft.id).map((f) => ({
                        value: f.id,
                        label: f.title,
                      })),
                    ]}
                  />
                </label>
                {error && (
                  <p className="rms-error" role="alert">
                    {error}
                  </p>
                )}
              </DialogBody>
              <DialogFooter>
                {folders.some((f) => f.id === draft.id) && (
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await save("folders", {
                          ...draft,
                          archivedAt: new Date().toISOString(),
                        });
                        if (value === draft.id) onChange("");
                        setDraft(null);
                      } catch (e) {
                        toast.error(friendlyError(e));
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    {t("폴더 보관")}
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => setDraft(null)}
                >
                  {t("취소")}
                </Button>
                <Button
                  type="submit"
                  disabled={busy || !draft.title.trim()}
                  aria-describedby={titleReason.describedBy}
                >
                  {busy ? t("저장 중") : t("저장")}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </aside>
  );
}
