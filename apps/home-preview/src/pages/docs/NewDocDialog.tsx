import { t } from "@/lib/i18n";
import { friendlyError } from "@/lib/supabase";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { LabeledInput } from "@/pages/student/shared";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Choice, VisibilityField } from "@/components/experience";
import { useWorkspace } from "@/lib/workspace";
import { recordBase, type DocumentRecord } from "@/lib/domain";
import { folderPath } from "@/lib/docs-list";
import { DOC_TYPE_LABEL } from "./EditorHeader";

const NO_FOLDER = "none";

/** 글 편집 화면이 이 값을 받으면 본문 첫 줄에 커서를 둡니다(05 §2.4). */
export const FOCUS_BODY = "focusBody";

/**
 * 새 글(IA v2 05 §2.4, 창 폭 480): 제목(필수) · 종류(기본 원고) · 공개 범위(기본 나만 보기) ·
 * 폴더(폴더 안에서 열었으면 그 폴더). [만들기] → 글 편집으로.
 */
export function NewDocDialog({
  open,
  onOpenChange,
  researchId,
  folderId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  researchId: string;
  folderId?: string;
}) {
  const { data, save } = useWorkspace();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [type, setType] = useState<DocumentRecord["type"]>("manuscript");
  const [visibility, setVisibility] = useState<"private" | "shared">("private");
  const [folder, setFolder] = useState(folderId ?? NO_FOLDER);
  const [busy, setBusy] = useState(false);
  // 실패 뒤 다시 누르면 같은 id로 저장해 글이 두 개 생기지 않게 합니다.
  const base = useRef<ReturnType<typeof recordBase> | null>(null);
  const [missing, setMissing] = useState(false);
  const titleInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!open) return;
    setMissing(false);
    base.current = null;
    setTitle("");
    setType("manuscript");
    setVisibility("private");
    setFolder(folderId ?? NO_FOLDER);
    const frame = requestAnimationFrame(() => titleInput.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open]);
  const folders = data.folders.filter(
    (f) => f.researchId === researchId && !f.archivedAt,
  );
  const folderOptions = folders
    .map((f) => ({ value: f.id, label: folderPath(folders, f.id) }))
    .sort((a, b) => a.label.localeCompare(b.label, "ko"));
  async function create() {
    if (busy) return;
    if (!title.trim()) {
      setMissing(true);
      titleInput.current?.focus();
      return;
    }
    setBusy(true);
    base.current ??= recordBase(researchId);
    try {
      const doc = await save("documents", {
        ...base.current,
        title: title.trim(),
        type,
        visibility,
        folderId: folder === NO_FOLDER ? undefined : folder,
        content: { type: "doc", content: [{ type: "paragraph" }] },
        text: "",
        revision: 0,
      });
      onOpenChange(false);
      navigate(`/r/${researchId}/docs/w/${doc.id}`, {
        state: { [FOCUS_BODY]: true },
      });
    } catch (e) {
      toast.error(friendlyError(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!busy) onOpenChange(next);
      }}
    >
      <DialogContent showCloseButton={false} className="rms-dialog new-doc-dialog">
        <DialogHeader>
          <DialogTitle>{t("새 글")}</DialogTitle>
          <DialogDescription>
            {t("글 종류와 공개 범위, 폴더는 나중에 바꿔도 돼요.")}
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          data-own-validation
          onSubmit={(e) => {
            e.preventDefault();
            void create();
          }}
        >
          <DialogBody>
            <LabeledInput
              label={t("제목")}
              required
              value={title}
              maxLength={300}
              placeholder={t("예: 연구 방법 초안")}
              error={missing ? t("글 제목을 입력해 주세요.") : undefined}
              inputRef={titleInput}
              onChange={(value) => {
                setMissing(false);
                setTitle(value);
              }}
            />
            <div className="form-grid">
              <label className="field">
                <span className="field-name">{t("종류")}</span>
                <Choice
                  label={t("종류")}
                  value={type}
                  onChange={(v) => setType(v as DocumentRecord["type"])}
                  options={(["manuscript", "plan", "note"] as const).map(
                    (v) => ({ value: v, label: DOC_TYPE_LABEL[v] }),
                  )}
                />
              </label>
              <label className="field">
                <span className="field-name">{t("폴더")}</span>
                <Choice
                  label={t("폴더")}
                  value={folder}
                  onChange={setFolder}
                  options={[
                    { value: NO_FOLDER, label: t("폴더 없음") },
                    ...folderOptions,
                  ]}
                />
              </label>
            </div>
            <VisibilityField value={visibility} onChange={setVisibility} />
          </DialogBody>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => onOpenChange(false)}
            >
              {t("취소")}
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? t("만드는 중") : t("만들기")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
