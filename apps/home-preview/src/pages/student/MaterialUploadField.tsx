import { Spinner } from "@/components/ui/spinner";
import { t } from "@/lib/i18n";
import { useId, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";
import { ProgressIndicator } from "@montage-ui/core";
import { Icon } from "@/components/icons";
import { StatusBadge } from "@/components/common";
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
}: {
  file: File | null;
  busy: boolean;
  progress: number | null;
  pending: boolean;
  onSelect: (file: File | undefined) => void;
  onClear: () => void;
  onAbort: () => void;
}) {
  const hintId = useId();
  const errorId = useId();
  const reduced = useReducedMotion();
  const [error, setError] = useState<string | null>(null);
  const transferring = busy && progress !== null && progress < 100;
  const connecting = busy && (progress === 100 || pending);
  const percentage = Math.min(100, Math.max(0, progress ?? 0));
  const fileSize = file
    ? file.size >= 1048576
      ? `${(file.size / 1048576).toFixed(1)}MB`
      : `${Math.max(1, Math.round(file.size / 1024))}KB`
    : "";

  const { getRootProps, getInputProps, isDragActive } = useFileDrop({
    disabled: busy || pending,
    onSelect: (selectedFile) => {
      setError(null);
      onSelect(selectedFile);
    },
    onError: (err) => setError(err || null),
  });

  return (
    <div className="mu-field">
      <input
        {...getInputProps({
          hidden: true,
          disabled: busy || pending,
        })}
      />
      <motion.button
        {...getRootProps({
          type: "button" as const,
          role: "button",
          className: `mu-dropzone${isDragActive ? " is-dragging" : ""}${file ? " has-file" : ""}`,
          disabled: busy || pending,
          "aria-describedby": error ? `${hintId} ${errorId}` : hintId,
        })}
        whileHover={reduced || busy || pending ? undefined : "hover"}
        animate={isDragActive && !reduced ? "hover" : "rest"}
        initial="rest"
      >
        <span className="mu-grid" aria-hidden="true" />
        <span className="mu-file-stack" aria-hidden="true">
          <motion.span
            className="mu-sheet mu-sheet-back"
            variants={{
              rest: { rotate: -9, y: 1 },
              hover: { rotate: -16, y: -5 },
            }}
          />
          <motion.span
            className="mu-sheet mu-sheet-front"
            variants={{
              rest: { y: 0, rotate: 3 },
              hover: { y: -9, rotate: 0 },
            }}
            transition={{ type: "spring", stiffness: 280, damping: 22 }}
          >
            <Icon name={file ? "file" : "upload"} size={25} />
          </motion.span>
        </span>
        {/* 끌고 있는 동안 문구를 바꿔 놓을 자리라는 걸 알려 줘요 */}
        <strong key={isDragActive ? "drop" : "idle"} className="text-swap">
          {isDragActive
            ? t("여기에 놓으면 이 PDF를 골라요")
            : file
              ? t("다른 파일로 바꾸려면 누르거나 끌어다 놓아 주세요")
              : t("여기에 PDF를 끌어다 놓아 주세요")}
        </strong>
        <span id={hintId} className="mu-dropzone-hint">
          {file
            ? t("등록하기 전까지 바꿀 수 있어요")
            : t("또는 눌러서 파일 선택 · 500MB 이하")}
        </span>
      </motion.button>
      {error && <ErrorNotice error={error} />}
      <AnimatePresence initial={false}>
        {file && (
          <motion.div
            className="mu-file-row"
            key="selected-file"
            initial={reduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -5 }}
            transition={{ duration: 0.18 }}
          >
            <span className="mu-pdf-icon" aria-hidden="true">
              <Icon name="file" size={23} />
              <small>PDF</small>
            </span>
            <div className="mu-file-info">
              <strong>{file.name}</strong>
              <div>
                <span>{fileSize}</span>
                <StatusBadge tone="blue">
                  {connecting
                    ? t("자료에 등록 중")
                    : transferring
                      ? t("업로드 중")
                      : pending
                        ? t("업로드됨 · 등록 전")
                        : t("선택됨")}
                </StatusBadge>
              </div>
            </div>
            {!busy && !pending && (
              <Button
                variant="ghost"
                size="icon-sm"
                className="mu-remove"
                aria-label={t("{fileName} 선택 해제", { fileName: file.name })}
                title={t("파일 선택 해제")}
                onClick={() => {
                  setError(null);
                  onClear();
                }}
              >
                <Icon name="close" size={17} />
              </Button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      {busy && progress !== null && (
        <div className="mu-transfer" role="status" aria-live="polite">
          <div className="mu-transfer-caption">
            <span>
              {connecting
                ? t("파일을 올렸어요. 자료에 등록하는 중이에요.")
                : t("파일을 올리는 중이에요.")}
            </span>
            <strong>
              {connecting ? (
                <Icon name="check" size={17} />
              ) : (
                `${Math.round(percentage)}%`
              )}
            </strong>
          </div>
          <ProgressIndicator
            percent={Math.min(100, Math.max(0, percentage))}
            aria-label={t("파일 업로드 진행률")}
            sx={{ height: "4px", borderRadius: "999px" }}
          />
          {transferring && (
            <Button type="button" variant="ghost" size="sm" onClick={onAbort}>
              <Icon name="close" size={14} />
              {t("업로드 중단")}
            </Button>
          )}
        </div>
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
          {busy ? (
            <Spinner size={14} />
          ) : (
            <Icon name="check" size={16} />
          )}
        </motion.span>
      </AnimatePresence>
      {busy ? t("저장 중") : label}
    </span>
  );
}
