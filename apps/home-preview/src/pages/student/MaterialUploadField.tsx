import { Spinner } from "@/components/ui/spinner";
import { t } from "@/lib/i18n";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";
import { FileDropzone, FileUploadRow } from "@/components/ui/file-upload";
import { Icon } from "@/components/icons";
import { useFileDrop } from "@/lib/use-file-drop";
import { ErrorNotice } from "./shared";
import "./material-upload-field.css";

// Aceternity File Upload's grid/lifted-file pattern, adapted to RMS's real
// upload transaction. Progress and linking states are supplied by the caller.
export function MaterialUploadField({
  file,
  busy,
  progress,
  pending,
  onSelect,
  onClear,
  onAbort,
  uploadError,
}: {
  file: File | null;
  busy: boolean;
  progress: number | null;
  pending: boolean;
  onSelect: (file: File | undefined) => void;
  onClear: () => void;
  onAbort: () => void;
  uploadError?: string | null;
}) {
  const [error, setError] = useState<string | null>(null);
  const transferring = busy && progress !== null && progress < 100;
  const connecting = busy && (progress === 100 || pending);
  const disabled = busy || pending;
  const drop = useFileDrop({
    disabled,
    noKeyboard: true,
    onSelect: (selectedFile) => {
      setError(null);
      onSelect(selectedFile);
    },
    onError: (err) => setError(err || null),
  });

  return (
    <div className="mu-field">
      <FileDropzone
        {...drop.getRootProps({
          className: `mu-dropzone${drop.isDragActive ? " is-dragging" : ""}${file ? " has-file" : ""}`,
        })}
        label={
          drop.isDragActive
            ? t("여기에 놓으면 이 PDF를 골라요")
            : file
              ? t("다른 파일로 바꾸려면 누르거나 끌어다 놓아 주세요")
              : t("여기에 PDF를 끌어다 놓아 주세요")
        }
        hint={t("PDF 파일 · 500MB 이하")}
        dragging={drop.isDragActive}
        disabled={disabled}
        onPick={drop.open}
      >
        <input {...drop.getInputProps({ hidden: true, disabled })} />
      </FileDropzone>
      {error && <ErrorNotice error={error} />}
      {file && (
        <FileUploadRow
          className="mu-file-row"
          name={file.name}
          size={file.size}
          state={
            uploadError
              ? {
                  kind: "failed",
                  error: uploadError,
                  retry: {
                    submit: true,
                    label: pending ? t("등록 다시 시도") : undefined,
                  },
                }
              : connecting
                ? {
                    kind: "done",
                    label: t("파일을 올렸어요. 자료에 등록하는 중이에요."),
                  }
                : transferring
                  ? {
                      kind: "progress",
                      label: t("파일을 올리는 중이에요."),
                      percent: progress,
                    }
                  : pending
                    ? { kind: "done", label: t("업로드됨 · 등록 전") }
                    : { kind: "status", label: t("선택됨") }
          }
          actions={
            transferring && (
              <Button type="button" variant="ghost" size="sm" onClick={onAbort}>
                <Icon name="close" size={14} />
                {t("업로드 중단")}
              </Button>
            )
          }
          onRemove={
            disabled
              ? undefined
              : () => {
                  setError(null);
                  onClear();
                }
          }
        />
      )}
    </div>
  );
}

// Aceternity Stateful Button pattern, using real request state without timers
// or simulated success. The existing success toast follows a server save.
export function MaterialSubmitLabel({
  busy,
  label,
}: {
  busy: boolean;
  label: string;
}) {
  const reduced = useReducedMotion();
  return (
    <span className="mu-submit-label">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          className="mu-submit-icon"
          key={busy ? "busy" : "ready"}
          initial={reduced ? false : { opacity: 0, scale: 0.65 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={reduced ? undefined : { opacity: 0, scale: 0.7 }}
          transition={{ duration: 0.12 }}
        >
          {busy ? <Spinner size={14} /> : <Icon name="check" size={16} />}
        </motion.span>
      </AnimatePresence>
      {busy ? t("저장 중") : label}
    </span>
  );
}
