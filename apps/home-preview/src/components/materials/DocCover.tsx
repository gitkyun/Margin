import { Icon } from "@/components/icons";
import { MaterialPreviewBadge } from "@/components/MaterialPreviewBadge";
import type { DocRow } from "@/lib/docs-list";
import { t } from "@/lib/i18n";
import { referenceLine } from "./reference-data";
import "./doc-cover.css";

type DocKind = "pdf" | "writing" | "reference" | "link" | "file";

function docKind(row: DocRow): DocKind {
  if (row.kind === "writing") return "writing";
  if (row.material.externalUrl) return "link";
  if (row.latest) return row.latest.mimeType === "application/pdf" ? "pdf" : "file";
  return row.material.type === "reference" ? "reference" : "file";
}

const KIND_ICON: Record<DocKind, string> = {
  pdf: "file",
  writing: "edit",
  reference: "book",
  link: "link",
  file: "file",
};

export function isPrivateRow(row: DocRow): boolean {
  return (row.kind === "writing" ? row.document : row.material).visibility === "private";
}

/** 그림(`DocCover`)이 말해 주는 것을 화면 낭독기에는 글로 알립니다. */
export function docCoverLabel(row: DocRow): string {
  const kind = docKind(row);
  return [
    { pdf: "PDF", writing: t("글"), reference: t("참고문헌"), link: t("링크"), file: t("자료") }[kind],
    row.kind === "material" && row.latest && row.latest.number > 1 && t("버전 {number}", { number: row.latest.number }),
    isPrivateRow(row) && t("나만 보기"),
  ]
    .filter(Boolean)
    .join(", ");
}

/** 글 첫 줄이 제목과 같으면(대개 그렇습니다) 표지에 두 번 비치지 않게 뺍니다. */
function withoutTitle(text: string, title: string): string {
  const body = text.trim();
  return body.startsWith(title) ? body.slice(title.length).trim() : body;
}

/**
 * 원고 화면 격자의 작은 표지.
 * PDF는 첫 쪽, 글은 쓴 내용이 비치는 종이, 파일 없는 참고문헌은 점선 종이에 서지, 링크는 창 모양입니다.
 * 꾸밈이라 낭독에서는 빼고(`docCoverLabel`이 대신), 비치는 글자도 CSS로만 그려 찾기에 두 번 잡히지 않습니다.
 */
export function DocCover({ row }: { row: DocRow }) {
  const kind = docKind(row);
  const latest = row.kind === "material" ? row.latest : undefined;
  const text =
    row.kind === "writing"
      ? withoutTitle(row.document.text, row.title).slice(0, 420)
      : kind === "reference" && row.material.work
        ? referenceLine(row.material.work.cslJson)
        : "";
  return (
    <span className="doc-cover" data-kind={kind} aria-hidden="true">
      {latest && kind === "pdf" ? (
        <MaterialPreviewBadge version={latest} size="card" />
      ) : (
        <span className="doc-cover-sheet">
          {kind === "link" && (
            <span className="doc-cover-bar">
              <i />
              <i />
              <i />
            </span>
          )}
          {text || (row.kind === "writing" && row.document.text.trim()) ? (
            <span className="doc-cover-mini" data-title={row.title} data-text={text} />
          ) : (
            <Icon name={KIND_ICON[kind]} size={24} />
          )}
        </span>
      )}
      {/* 자물쇠와 버전은 제목 길이와 상관없이 늘 표지 오른쪽 아래에 모읍니다. */}
      <span className="doc-cover-marks">
        {latest && latest.number > 1 && <span className="doc-cover-mark">{t("버전 {number}", { number: latest.number })}</span>}
        {isPrivateRow(row) && (
          <span className="doc-cover-mark" data-lock="">
            <Icon name="lock" variant="fill" size={14} />
          </span>
        )}
      </span>
    </span>
  );
}
