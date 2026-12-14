import { useId, useRef, useState } from "react";
import { t } from "@/lib/i18n";
import {
  uid,
  type ReviewItem,
  type ReviewRequest,
  type ReviewRound,
} from "@/lib/domain";
import { useWorkspace } from "@/lib/workspace";
import { useNavigationGuard } from "@/lib/navigation-guard";
import { copyText } from "@/lib/clipboard";
import { playCue } from "@/lib/ui-sound";
import { errorText, reviewLink } from "@/pages/reviews/helpers";
import { Button } from "@/components/ui/button";
import { FormField, Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useConfirm } from "@/components/ConfirmDialog";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PdfPicker } from "./PdfPicker";
import "./manuscript.css";

/**
 * 첫 원고의 다음 차수 요청(07 기획안 3-2): 고친 PDF, 바뀐 곳, 먼저 볼 위치.
 * 링크는 그대로라 학생이 같은 링크를 다시 전하면 교수님은 새 차수로 들어옵니다.
 * 지난 차수의 파일과 교수님 의견은 서버가 그대로 남깁니다.
 */
export function ManuscriptRecheckDialog({
  request,
  item,
  latest,
  onClose,
  onDone,
}: {
  request: ReviewRequest;
  item: ReviewItem;
  /** 학생이 보고 있는 최신 차수. 새 차수는 이 다음 번호입니다. */
  latest: ReviewRound;
  onClose(): void;
  onDone(result: { number: number; copied: boolean }): void;
}) {
  const { mode, recheckManuscript } = useWorkspace();
  const connected = mode === "connected";
  const [confirmDialog, ask] = useConfirm();
  const next = latest.number + 1;
  const [fileId, setFileId] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [descriptionError, setDescriptionError] = useState("");
  const [problem, setProblem] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pending, setPending] = useState(false);
  const busy = submitting || uploading;
  const requestKey = useRef(uid());
  const descriptionInput = useRef<HTMLTextAreaElement>(null);
  const pickerLabel = useId();
  const dirty =
    !!fileId || !!description.trim() || !!location.trim() || pending;
  const guard = useNavigationGuard({
    dirty,
    busy,
    label: t("{number}차 검토 요청", { number: next }),
    exportDraft: () => ({
      title: t("{number}차 검토 요청 · {title}", {
        number: next,
        title: item.title,
      }),
      text: [
        t("바뀐 곳: {text}", { text: description.trim() || t("없음") }),
        t("먼저 볼 위치: {text}", { text: location.trim() || t("없음") }),
      ].join("\n"),
    }),
    onDiscard: onClose,
  });

  /** 고른 값이 바뀌면 새 요청 키를 씁니다. 같은 값으로 다시 누르면 서버가 같은 차수를 돌려줍니다. */
  function edit<T>(set: (value: T) => void) {
    return (value: T) => {
      requestKey.current = uid();
      setProblem("");
      set(value);
    };
  }

  async function close() {
    if (busy) return;
    if (
      dirty &&
      !(await ask({
        title: t("{number}차 검토 요청을 닫을까요?", { number: next }),
        description: pending
          ? t("아직 연구에 등록하지 못한 파일이 있어요.")
          : t("적은 내용은 저장되지 않아요."),
        confirmLabel: t("닫기"),
      }))
    )
      return;
    guard.clear();
    onClose();
  }

  async function submit() {
    if (busy || !fileId || pending) return;
    if (!description.trim()) {
      setDescriptionError(t("바뀐 곳을 적어 주세요."));
      descriptionInput.current?.focus();
      return;
    }
    setSubmitting(true);
    setProblem("");
    const saving = recheckManuscript({
      requestId: request.id,
      itemId: item.id,
      afterRoundId: latest.id,
      versionId: fileId,
      description: description.trim(),
      location: location.trim(),
      requestKey: requestKey.current,
    });
    // 누른 순간에 복사를 시작해야 사파리도 서버 응답 뒤의 주소를 받아 줍니다.
    const copying = connected
      ? copyText(saving.then(() => reviewLink(request.id))).then(
          () => true,
          () => false,
        )
      : Promise.resolve(false);
    try {
      await saving;
      guard.clear();
      const copied = await copying;
      if (copied) playCue("copy");
      onDone({ number: next, copied });
    } catch (error) {
      setProblem(errorText(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open) void close();
        }}
      >
        <DialogContent
          className="manuscript-dialog"
          disableOutsideClickClose
          showCloseButton={!busy}
          disableEscapeKeyDownClose={busy}
        >
          <DialogHeader className="manuscript-header">
            <DialogTitle>
              {t("{number}차 검토 요청", { number: next })}
            </DialogTitle>
            <DialogDescription>
              {t(
                "고친 PDF와 바뀐 곳을 적어 주세요. {previous}차 파일과 의견은 그대로 남고, 교수님은 같은 링크에서 {number}차 검토를 봐요.",
                { previous: latest.number, number: next },
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="manuscript-body">
            <div
              className="manuscript-field"
              role="group"
              aria-labelledby={pickerLabel}
            >
              <span id={pickerLabel} className="manuscript-field-label">
                {t("고친 PDF")}
              </span>
              <PdfPicker
                name="manuscript-recheck"
                label={t("고친 PDF")}
                researchId={request.researchId}
                value={fileId}
                onChange={edit(setFileId)}
                locked={
                  latest.versionId
                    ? {
                        id: latest.versionId,
                        reason: t("{number}차에 보낸 파일", {
                          number: latest.number,
                        }),
                      }
                    : undefined
                }
                disabled={submitting}
                onBusyChange={setUploading}
                onPendingChange={setPending}
                onError={setProblem}
              />
            </div>
            <FormField label={t("바뀐 곳")} required error={descriptionError}>
              <Textarea
                ref={descriptionInput}
                rows={3}
                maxLength={2000}
                value={description}
                disabled={submitting}
                placeholder={t("예: 표 2에 비교 대상과 선정 기준을 넣었어요.")}
                onChange={(event) => {
                  setDescriptionError("");
                  edit(setDescription)(event.target.value);
                }}
              />
            </FormField>
            <FormField
              label={t("먼저 볼 위치")}
              hint={t(
                "적으면 교수님 화면 맨 위에 '{number}차 검토 · 4쪽 표 2'처럼 보여요.",
                { number: next },
              )}
            >
              <Input
                fieldSize="medium"
                maxLength={200}
                value={location}
                disabled={submitting}
                placeholder={t("예: 4쪽 표 2")}
                onChange={(event) => edit(setLocation)(event.target.value)}
              />
            </FormField>
            {problem && (
              <p className="review-form-error" role="alert">
                {problem}
              </p>
            )}
          </DialogBody>
          <DialogFooter>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => void close()}
            >
              {t("취소")}
            </Button>
            <Button
              disabled={busy || !fileId || pending}
              loading={submitting}
              onClick={() => void submit()}
            >
              {connected
                ? t("요청하고 링크 복사")
                : t("{number}차 검토 요청", { number: next })}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {confirmDialog}
    </>
  );
}
