import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DialogBody, DialogFooter } from "@/components/ui/dialog";
import { FormDialog, LabeledText, ErrorNotice } from "@/pages/student/shared";
import { t } from "@/lib/i18n";
import { recordBase, type Task } from "@/lib/domain";
import { friendlyError } from "@/lib/supabase";
import { useWorkspace } from "@/lib/workspace";

/**
 * 휴대폰에서 원고를 읽다 남기는 짧은 메모(D22 B 확장, 시안 B-2·B-3). 메모는 할 일로 저장됩니다.
 * 글에서는 고른 문단에 붙어 PC 편집기 여백의 같은 문단 높이에 보이고,
 * PDF에서는 보던 쪽을 가리켜 할 일 상세에서 그 쪽을 다시 엽니다.
 */
export function MemoDialog({
  researchId,
  link,
  quote,
  hint,
  doneMessage,
  onClose,
}: {
  researchId: string;
  /** 할 일에 함께 남길 위치: 글(문서·제목·문단) 또는 PDF 쪽 */
  link: Pick<
    Task,
    "documentId" | "sectionAnchor" | "sectionExcerpt" | "pdfRef"
  >;
  /** 고른 문단의 글. 창 위에 인용으로 보여요. */
  quote?: string;
  /** 창 설명: 메모가 어디에 남는지 */
  hint: string;
  /** 저장한 뒤 알림 */
  doneMessage: string;
  onClose(): void;
}) {
  const { save, remove } = useWorkspace();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const identity = useRef<ReturnType<typeof recordBase> | undefined>(undefined);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    setError("");
    identity.current ??= recordBase(researchId);
    try {
      const task = await save("tasks", {
        ...identity.current,
        title: text.trim().slice(0, 200),
        description: "",
        dueDate: null,
        priority: "normal",
        status: "todo",
        origin: "manual",
        visibility: "private",
        feedbackIds: [],
        ...link,
      });
      toast.success(doneMessage, {
        duration: 6000,
        action: {
          label: t("되돌리기"),
          onClick: () =>
            void remove("tasks", task.id).catch((cause) =>
              toast.error(friendlyError(cause)),
            ),
        },
      });
      onClose();
    } catch (cause) {
      setError(friendlyError(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <FormDialog
      open
      busy={busy}
      onOpenChange={(open) => !open && onClose()}
      title={t("메모 남기기")}
      description={hint}
    >
      <form noValidate onSubmit={(event) => void submit(event)}>
        <DialogBody>
          {quote && (
            <blockquote className="doc-memo-quote">“{quote}”</blockquote>
          )}
          <LabeledText
            label={t("메모")}
            required
            rows={3}
            value={text}
            placeholder={t("예: 표 2 비교 기준 근거를 2.1절 끝에 넣기")}
            onChange={(value) => setText(value.slice(0, 200))}
          />
          <ErrorNotice error={error || null} />
        </DialogBody>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={onClose}
          >
            {t("취소")}
          </Button>
          <Button type="submit" disabled={busy || !text.trim()}>
            {busy ? t("저장하는 중…") : t("저장")}
          </Button>
        </DialogFooter>
      </form>
    </FormDialog>
  );
}
