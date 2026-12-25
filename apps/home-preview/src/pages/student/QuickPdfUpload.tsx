import { t } from "@/lib/i18n";
import { SelectField } from "@/components/experience";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FileDropzone, FileUploadRow } from "@/components/ui/file-upload";
import { Icon } from "@/components/icons";
import { useDisabledReason } from "@/components/common";
import { useWorkspace } from "@/lib/workspace";
import { UploadConnectionError, validatePDF } from "@/lib/repository";
import { recordBase, type MaterialVersion } from "@/lib/domain";
import { useFileDrop } from "@/lib/use-file-drop";
import { ErrorNotice } from "./shared";
import {
  OrphanMaterialError,
  pendingUploadKey,
  registerPdf,
} from "./material-upload";

// Uploads a PDF from inside another form (revision result, meeting
// preparation) so the student keeps their draft and the new version is
// linked where they started.
export function QuickPdfUpload({
  researchId,
  onUploaded,
}: {
  researchId: string;
  onUploaded(version: MaterialVersion): void;
}) {
  const { data, save, upload, remove } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [targetId, setTargetId] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<"retry" | "register" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileReason = useDisabledReason(
    !busy && !file && t("PDF 파일을 고르면 올릴 수 있어요."),
  );
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  const fileMaterials = data.materials.filter(
    (item) => item.researchId === researchId && !item.externalUrl,
  );

  const drop = useFileDrop({
    disabled: busy,
    noKeyboard: true,
    onSelect: choose,
    onError: (err) => {
      setFailure(null);
      setError(err || null);
    },
  });
  function close() {
    setOpen(false);
    setFailure(null);
    setFile(null);
    setTargetId("");
    setProgress(null);
    setError(null);
  }
  function choose(chosen: File | undefined) {
    if (!chosen) return;
    setFailure(null);
    try {
      validatePDF(chosen);
      setFile(chosen);
      setError(null);
    } catch (e) {
      setFile(null);
      setError(e instanceof Error ? e.message : t("PDF 파일을 선택해 주세요."));
    }
  }
  async function submit() {
    if (!file || busy) return;
    const target = fileMaterials.find((item) => item.id === targetId);
    const abort = new AbortController();
    controller.current = abort;
    setBusy(true);
    setFailure(null);
    setError(null);
    setProgress(0);
    try {
      const { version } = await registerPdf(
        { save, upload, remove },
        {
          draft: target ?? {
            ...recordBase(researchId),
            title: file.name.replace(/\.pdf$/i, ""),
            type: "other",
          },
          isNew: !target,
          file,
          onProgress: setProgress,
          signal: abort.signal,
        },
      );
      onUploaded(version);
      toast.success(
        t("{fileName} 파일을 올리고 골라 두었어요 · 버전 {number}", {
          fileName: version.fileName,
          number: version.number,
        }),
      );
      close();
    } catch (e) {
      setFailure(e instanceof UploadConnectionError ? "register" : "retry");
      setProgress(null);
      if (e instanceof UploadConnectionError) {
        try {
          sessionStorage.setItem(
            pendingUploadKey(researchId),
            JSON.stringify(e.uploadedVersion),
          );
        } catch {}
        setError(
          t(
            "파일은 올렸지만 자료에 등록하지 못했어요. 자료 화면에서 ‘등록 다시 시도’를 누르면 파일을 다시 올리지 않고 등록할 수 있어요.",
          ),
        );
      } else if (e instanceof OrphanMaterialError) setError(e.message);
      else if (abort.signal.aborted)
        setError(t("업로드를 중단했어요. 같은 파일로 다시 시도할 수 있어요."));
      else
        setError(
          e instanceof Error
            ? e.message
            : t("파일을 올리지 못했어요. 작성 중인 내용은 그대로 있어요."),
        );
    } finally {
      setBusy(false);
    }
  }
  if (!open)
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
      >
        <Icon name="upload" size={15} />
        {t("새 PDF 올리기")}
      </Button>
    );
  return (
    <div className="quick-upload">
      <FileDropzone
        {...drop.getRootProps({
          className: `quick-upload-dropzone${drop.isDragActive ? " is-dragging" : ""}${file ? " has-file" : ""}`,
        })}
        label={
          drop.isDragActive
            ? t("여기에 놓으면 이 PDF를 골라요")
            : t("PDF 올리기")
        }
        hint={t("PDF 파일 · 500MB 이하")}
        compact
        dragging={drop.isDragActive}
        disabled={busy}
        onPick={drop.open}
      >
        <input {...drop.getInputProps()} />
      </FileDropzone>
      {file && (
        <FileUploadRow
          name={file.name}
          size={file.size}
          state={
            failure && error
              ? {
                  kind: "failed",
                  error,
                  retry: failure === "retry" ? { onClick: submit } : undefined,
                }
              : progress === 100
                ? { kind: "done", label: t("자료에 등록 중") }
                : progress !== null
                  ? {
                      kind: "progress",
                      label: t("파일 업로드 중"),
                      percent: progress,
                    }
                  : { kind: "status", label: t("선택됨") }
          }
          onRemove={
            busy
              ? undefined
              : () => {
                  setFailure(null);
                  setFile(null);
                  setError(null);
                }
          }
        />
      )}
      <label className="field">
        <span className="field-name">{t("올릴 자료")}</span>
        <SelectField
          className="native-select"
          value={targetId}
          disabled={busy}
          onChange={(event) => setTargetId(event.target.value)}
        >
          <option value="">{t("새 자료로 등록")}</option>
          {fileMaterials.map((item) => (
            <option key={item.id} value={item.id}>
              {t("{title}에 새 버전 추가", { title: item.title })}
            </option>
          ))}
        </SelectField>
      </label>
      <ErrorNotice error={file && failure ? null : error} />
      <div className="button-row">
        {busy ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => controller.current?.abort()}
          >
            {t("업로드 중단")}
          </Button>
        ) : (
          <>
            {failure !== "retry" && (
              <Button
                type="button"
                size="sm"
                disabled={!file}
                aria-describedby={fileReason.describedBy}
                onClick={submit}
              >
                {t("올리기")}
              </Button>
            )}
            <Button type="button" variant="ghost" size="sm" onClick={close}>
              {t("닫기")}
            </Button>
          </>
        )}
      </div>
      {fileReason.node}
    </div>
  );
}
