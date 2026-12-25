import { useId, type ComponentProps, type ReactNode, type Ref } from "react";
import { ProgressIndicator } from "@montage-ui/core";
import { FileGlyph } from "@/components/FileGlyph";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";
import "./file-upload.css";

type FileDropzoneProps = ComponentProps<"div"> & {
  label: string;
  hint: string;
  onPick: () => void;
  dragging?: boolean;
  compact?: boolean;
  disabled?: boolean;
};

export function FileDropzone({
  label,
  hint,
  onPick,
  dragging,
  compact,
  disabled,
  className,
  children,
  ...rootProps
}: FileDropzoneProps) {
  const hintId = useId();
  return (
    <div
      {...rootProps}
      className={`file-dropzone${className ? ` ${className}` : ""}`}
      data-compact={compact || undefined}
      data-dragging={dragging || undefined}
      data-disabled={disabled || undefined}
    >
      {children}
      <Icon name="upload" size={compact ? 16 : 20} aria-hidden="true" />
      <div className="file-dropzone-copy">
        <strong
          className="file-dropzone-title"
          title={compact ? label : undefined}
        >
          {label}
        </strong>
        <span
          className="file-dropzone-hint"
          id={hintId}
          title={compact ? hint : undefined}
        >
          {hint}
        </span>
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={disabled}
        aria-describedby={hintId}
        onClick={(event) => {
          event.stopPropagation();
          onPick();
        }}
      >
        {t("파일 고르기")}
      </Button>
    </div>
  );
}

type UploadState =
  | { kind: "status" | "done"; label: string }
  | { kind: "progress"; label: string; percent: number | null }
  | {
      kind: "failed";
      error: string;
      retry?:
        | { label?: string; onClick: () => void }
        | { label?: string; submit: true };
    };

type FileUploadRowProps = {
  as?: "div" | "li";
  name: string;
  size?: number;
  state?: UploadState;
  actions?: ReactNode;
  onRemove?: () => void;
  removeDisabled?: boolean;
  className?: string;
  "data-status"?: string;
};

export function formatUploadSize(bytes: number) {
  return bytes >= 1048576
    ? `${(bytes / 1048576).toFixed(1)}MB`
    : `${Math.max(1, Math.round(bytes / 1024))}KB`;
}

export function FileUploadRow({
  as: Row = "div",
  name,
  size,
  state,
  actions,
  onRemove,
  removeDisabled,
  className,
  ...attributes
}: FileUploadRowProps) {
  const percent =
    state?.kind === "progress" && state.percent !== null
      ? Math.min(100, Math.max(0, state.percent))
      : null;
  const status = state?.kind === "failed" ? undefined : state;
  const retry = state?.kind === "failed" ? state.retry : undefined;
  return (
    <Row
      {...attributes}
      className={`file-upload-row${className ? ` ${className}` : ""}`}
    >
      <FileGlyph fileName={name} size="sm" />
      <div className="file-upload-info">
        <span className="file-upload-name" title={name}>
          {name}
        </span>
        {size !== undefined && (
          <span className="file-upload-size">{formatUploadSize(size)}</span>
        )}
      </div>
      {(status || retry || actions || onRemove) && (
        <div className="file-upload-actions">
          {status && (
            <span
              className="file-upload-status"
              data-complete={status.kind === "done" || undefined}
              role={
                status.kind === "progress" || status.kind === "done"
                  ? "status"
                  : undefined
              }
            >
              {status.kind === "done" && (
                <Icon name="check" size={16} aria-hidden="true" />
              )}
              <span>{status.label}</span>
              {percent !== null && (
                <>
                  <ProgressIndicator
                    percent={percent}
                    aria-label={t("파일 업로드 진행률")}
                    sx={{
                      width: "var(--spacing-48)",
                      height: "var(--spacing-4)",
                      borderRadius: "var(--radius-full)",
                      "&::after": {
                        "@media (prefers-reduced-motion: reduce)": {
                          transition: "none",
                        },
                      },
                    }}
                  />
                  <span>{Math.round(percent)}%</span>
                </>
              )}
            </span>
          )}
          {retry && (
            <Button
              type={"submit" in retry ? "submit" : "button"}
              variant="outline"
              size="sm"
              onClick={"onClick" in retry ? retry.onClick : undefined}
            >
              {retry.label ?? t("다시 시도")}
            </Button>
          )}
          {actions}
          {onRemove && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={removeDisabled}
              aria-label={t("{name} 빼기", { name })}
              onClick={onRemove}
            >
              <Icon name="close" size={16} />
            </Button>
          )}
        </div>
      )}
      {state?.kind === "failed" && (
        <p className="file-upload-error" role="alert">
          {state.error}
        </p>
      )}
    </Row>
  );
}

/**
 * 숨긴 파일 고르기 칸. 버튼이나 목록 줄에서 `ref.current?.click()`으로 엽니다.
 * 고른 뒤 값을 비워 같은 파일을 다시 골라도 onFiles가 불립니다.
 */
export function HiddenFileInput({
  ref,
  accept,
  multiple = false,
  onFiles,
  "aria-label": label,
}: {
  ref: Ref<HTMLInputElement>;
  accept: string;
  multiple?: boolean;
  onFiles(files: File[]): void;
  /** 파일 고르기 칸의 이름(보이지 않지만 테스트·자동화 도구가 이 이름으로 찾습니다) */
  "aria-label"?: string;
}) {
  return (
    <input
      ref={ref}
      hidden
      type="file"
      aria-label={label}
      accept={accept}
      multiple={multiple}
      onChange={(event) => {
        const files = Array.from(event.target.files ?? []);
        event.target.value = "";
        if (files.length) onFiles(files);
      }}
    />
  );
}
