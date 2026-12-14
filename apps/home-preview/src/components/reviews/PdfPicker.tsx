import { useEffect, useRef, useState } from "react";
import { t } from "@/lib/i18n";
import {
  formatDate,
  kstDateKey,
  now,
  uid,
  type MaterialVersion,
  type WorkspaceData,
} from "@/lib/domain";
import { useWorkspace } from "@/lib/workspace";
import { UploadConnectionError, validatePDFHeader } from "@/lib/repository";
import { registerPdf } from "@/pages/student/material-upload";
import { errorText } from "@/pages/reviews/helpers";
import { ListRow } from "@/components/ui/patterns";
import { ChoiceList } from "@/components/ui/choice-list";
import { HiddenFileInput } from "@/components/ui/file-upload";
import { Icon } from "@/components/icons";

/** 자료마다 가장 최근 PDF 버전 하나. 특정 버전에서 연 경우에는 그 버전을 남깁니다. */
export function pdfChoices(
  data: Pick<WorkspaceData, "materials" | "versions">,
  researchId: string,
  keepId?: string,
) {
  const live = new Set(
    data.materials
      .filter((m) => m.researchId === researchId && !m.archivedAt)
      .map((m) => m.id),
  );
  const picked = new Map<string, MaterialVersion>();
  for (const version of data.versions) {
    if (
      version.researchId !== researchId ||
      version.archivedAt ||
      version.mimeType !== "application/pdf" ||
      !live.has(version.materialId)
    )
      continue;
    const current = picked.get(version.materialId);
    // 열 때 고른 버전은 같은 자료의 더 새 버전으로 바꾸지 않아요.
    if (keepId && current?.id === keepId) continue;
    if (!current || version.id === keepId || version.number > current.number)
      picked.set(version.materialId, version);
  }
  return [...picked.values()].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
}

function fileMeta(version: MaterialVersion, today: string) {
  const day = kstDateKey(version.createdAt);
  const pages = version.textExtraction?.pageCount;
  return [
    pages ? t("{count}쪽", { count: pages }) : null,
    day === today
      ? t("오늘 올림")
      : t("{date} 올림", {
          date: formatDate(day, { month: "long", day: "numeric" }),
        }),
    version.number > 1 ? t("버전 {number}", { number: version.number }) : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

/**
 * 검토받을 PDF 하나 고르기: 연구의 PDF 목록과 [PDF 올리기]. 첫 원고 요청과 다음 차수 요청이 같이 씁니다.
 * 올린 파일은 연구 자료로 등록하고 바로 고릅니다. 파일은 올렸지만 등록하지 못했으면 같은 파일로 다시 등록합니다.
 */
export function PdfPicker({
  name,
  label,
  researchId,
  value,
  onChange,
  keepId,
  locked,
  disabled = false,
  onBusyChange,
  onPendingChange,
  onError,
}: {
  name: string;
  label: string;
  researchId: string;
  value: string;
  onChange(versionId: string): void;
  /** 이 버전을 같은 자료의 새 버전으로 바꾸지 않고 목록에 남깁니다(특정 버전에서 연 경우). */
  keepId?: string;
  /** 목록에는 보이지만 고를 수 없는 파일과 그 이유(예: 지난 차수에 보낸 파일). */
  locked?: { id: string; reason: string };
  disabled?: boolean;
  onBusyChange?(busy: boolean): void;
  onPendingChange?(pending: boolean): void;
  /** 올리기 오류. 빈 문자열이면 지웁니다. */
  onError(message: string): void;
}) {
  const workspace = useWorkspace();
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number>();
  const [pending, setPending] = useState<MaterialVersion>();
  const input = useRef<HTMLInputElement>(null);
  const files = pdfChoices(workspace.data, researchId, keepId);
  const today = kstDateKey(now());

  useEffect(() => onBusyChange?.(busy), [busy]);
  useEffect(() => onPendingChange?.(!!pending), [pending]);

  async function add(pdf?: File) {
    if (busy) return;
    setBusy(true);
    onError("");
    try {
      if (pending) {
        const saved = await workspace.save("versions", pending);
        setPending(undefined);
        onChange(saved.id);
        return;
      }
      if (!pdf) return;
      await validatePDFHeader(pdf);
      const time = now();
      const { version } = await registerPdf(workspace, {
        file: pdf,
        isNew: true,
        onProgress: setProgress,
        draft: {
          id: uid(),
          researchId,
          title: pdf.name.replace(/\.pdf$/i, "") || pdf.name,
          type: "draft",
          createdAt: time,
          updatedAt: time,
        },
      });
      onChange(version.id);
    } catch (error) {
      if (error instanceof UploadConnectionError)
        setPending(error.uploadedVersion);
      onError(errorText(error));
    } finally {
      setBusy(false);
      setProgress(undefined);
    }
  }

  return (
    <>
      {files.length > 0 && (
        <ChoiceList
          name={name}
          label={label}
          value={value}
          onChange={onChange}
          disabled={disabled || busy || !!pending}
          options={files.map((version) => ({
            value: version.id,
            title: version.fileName,
            meta:
              version.id === locked?.id
                ? locked.reason
                : fileMeta(version, today),
            disabled: version.id === locked?.id,
          }))}
        />
      )}
      <HiddenFileInput
        ref={input}
        accept="application/pdf,.pdf"
        onFiles={([pdf]) => void add(pdf)}
      />
      <ListRow
        className="manuscript-upload"
        lead={
          <span className="manuscript-tile">
            <Icon name="upload" size={20} />
          </span>
        }
        title={
          busy
            ? t("올리는 중")
            : pending
              ? t("파일 등록 다시 시도")
              : files.length
                ? t("다른 PDF 올리기")
                : t("PDF 올리기")
        }
        meta={
          progress !== undefined
            ? t("{percent}% 올렸어요", { percent: Math.round(progress) })
            : (pending?.fileName ?? t("PDF 한 개, 500MB까지"))
        }
        aria-disabled={disabled || busy || undefined}
        onClick={() => {
          if (disabled || busy) return;
          if (pending) void add();
          else input.current?.click();
        }}
      />
    </>
  );
}
