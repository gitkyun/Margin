import { useEffect, useId, useRef, useState } from "react";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icons";
import { CitationShareBlock } from "./CitationShareBlock";

interface RequestDirectionProps {
  name?: string;
  purpose?: unknown;
  questions?: unknown;
  /** 학생이 보낼 내용을 미리 볼 때: 방향이 비었으면 그 사실을 알려 줍니다. */
  showEmpty?: boolean;
}

const text = (value: unknown) =>
  typeof value === "string" ? value.trim() : "";

export function hasRequestDirection({
  name,
  purpose,
  questions,
}: Pick<RequestDirectionProps, "name" | "purpose" | "questions">): boolean {
  const cleanName = text(name);
  const cleanPurpose = text(purpose);
  const cleanQuestions = (Array.isArray(questions) ? questions : [])
    .map(text)
    .filter(Boolean);
  return Boolean(cleanName || cleanPurpose || cleanQuestions.length);
}

/**
 * 검토 요청과 함께 교수님께 보이는 연구 정보: 연구 이름, 연구 목적, 연구 질문.
 * 교수 화면(검토 상세 상단 버튼 팝오버)과 학생의 '공유할 내용 확인'이 같은 모양을 씁니다.
 * 서버가 이미 거르지만, 예전 데이터나 미리보기 기록에 대비해 문자열만 씁니다.
 */
export function RequestDirection({
  name,
  purpose,
  questions,
  showEmpty = false,
}: RequestDirectionProps) {
  const headingId = useId();
  const cleanName = text(name);
  const cleanPurpose = text(purpose);
  const cleanQuestions = (Array.isArray(questions) ? questions : [])
    .map(text)
    .filter(Boolean);
  const empty = !cleanPurpose && !cleanQuestions.length;
  if (!cleanName && empty) return null;
  const label =
    empty && !showEmpty
      ? t("연구")
      : cleanName
        ? `${t("연구 방향")} · ${cleanName}`
        : t("연구 방향");
  return (
    <section
      className="review-source-block review-direction-block"
      aria-labelledby={headingId}
    >
      <span id={headingId}>{label}</span>
      {empty && !showEmpty && <p>{cleanName}</p>}
      {cleanPurpose && <p>{cleanPurpose}</p>}
      {!!cleanQuestions.length && (
        <ol>
          {cleanQuestions.map((question, index) => (
            <li key={`${index}-${question}`}>{question}</li>
          ))}
        </ol>
      )}
      {empty && showEmpty && (
        <p className="muted">
          {t("연구 목적과 질문을 아직 적지 않아 연구 이름만 보여요.")}
        </p>
      )}
    </section>
  );
}

/**
 * 교수 검토 화면 상단 헤더의 [연구 방향] 버튼과 팝오버.
 * 본문 위 넓은 띠 대신 필요할 때 눌러 연구 목적·질문과 참고문헌 요약을 확인합니다.
 */
export function ReviewDirectionButton({
  name,
  purpose,
  questions,
  citationSummary,
}: RequestDirectionProps & { citationSummary?: unknown }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  const hasContent =
    hasRequestDirection({ name, purpose, questions }) ||
    Boolean(citationSummary);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (!hasContent) return null;

  return (
    <div className="review-direction-popover-wrap" ref={wrapRef}>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className={`review-direction-trigger${open ? " is-open" : ""}`}
        aria-expanded={open}
        aria-controls={panelId}
        aria-haspopup="dialog"
        onClick={() => setOpen((value) => !value)}
      >
        <Icon name="goal" size={15} />
        <span>{t("연구 방향")}</span>
        <Icon
          name="chevron-down"
          size={14}
          className="review-direction-chevron"
        />
      </Button>
      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label={t("연구 방향")}
          className="review-direction-popover"
        >
          <RequestDirection
            name={name}
            purpose={purpose}
            questions={questions}
          />
          <CitationShareBlock summary={citationSummary} />
        </div>
      )}
    </div>
  );
}
