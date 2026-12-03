import { useId } from "react";
import { t } from "@/lib/i18n";
import {
  verdictLabel,
  type CitationShare,
} from "@/lib/scholar/citation-share";
import type { BibVerdict } from "@/lib/scholar/citation-check";

const ORDER: BibVerdict[] = ["match", "mismatch", "not-found", "unverified", "excluded"];

function when(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString(undefined, { month: "long", day: "numeric" });
}

/**
 * 학생이 함께 보낸 인용 점검 요약. 학생의 '공유할 내용 확인'과 교수 화면이 같은 모양을 씁니다.
 * 서버가 이미 거르지만, 예전 데이터에 대비해 모양을 확인하고 씁니다.
 */
export function CitationShareBlock({ summary }: { summary?: unknown }) {
  const headingId = useId();
  const value = summary as Partial<CitationShare> | undefined;
  if (!value || typeof value !== "object" || !value.counts) return null;
  const counts = ORDER.filter((verdict) => (value.counts?.[verdict] ?? 0) > 0);
  const rows = Array.isArray(value.rows) ? value.rows : [];
  const date = when(value.checkedAt ?? "");
  return (
    <section
      className="review-source-block review-citation-share"
      aria-labelledby={headingId}
    >
      <span id={headingId}>
        {t("인용 점검 요약 · {title}", { title: value.documentTitle ?? "" })}
      </span>
      <ul aria-label={t("점검 결과 수")}>
        {counts.map((verdict) => (
          <li key={verdict} data-tone={verdict === "match" ? "positive" : verdict === "excluded" ? undefined : "caution"}>
            {t("{label} {count}개", {
              label: verdictLabel(verdict),
              count: value.counts?.[verdict] ?? 0,
            })}
          </li>
        ))}
      </ul>
      {rows.length > 0 && (
        <ol>
          {rows.map((row, index) => (
            <li key={`${index}-${row.entry}`}>
              <strong>{verdictLabel(row.verdict)}</strong>
              <p>{row.entry}</p>
            </li>
          ))}
        </ol>
      )}
      <p className="muted">
        {date
          ? t("{date}에 Crossref·OpenAlex 서지와 대조한 결과예요. 학생이 고른 항목만 보여요.", { date })
          : t("Crossref·OpenAlex 서지와 대조한 결과예요. 학생이 고른 항목만 보여요.")}
      </p>
    </section>
  );
}
