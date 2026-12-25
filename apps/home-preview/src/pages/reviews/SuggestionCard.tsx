import { useId, useState } from "react";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Icon } from "@/components/icons";
import { WordDiff } from "@/pages/writing/WordDiff";
import {
  validateSuggestion,
  type Suggestion,
  type SuggestionError,
  type SuggestionStatus,
} from "./suggestion";
import "./suggestion.css";

const ERROR_TEXT: Record<SuggestionError, () => string> = {
  empty: () => t("고친 문장을 적어 주세요."),
  unchanged: () => t("원문과 같아요. 고친 문장을 적어 주세요."),
  "too-long": () => t("제안이 너무 길어요. 나눠서 남겨 주세요."),
};

/** 교수님이 PDF에서 고른 문장을 고쳐 쓰는 카드(교수 수정 제안 S2). */
export function SuggestionComposer({
  quote,
  page,
  initial,
  busy,
  onCancel,
  onSubmit,
}: {
  quote: string;
  page?: number;
  /** 이미 남긴 제안을 고칠 때의 처음 값 */
  initial?: { replacement: string; reason?: string };
  busy: boolean;
  onCancel(): void;
  onSubmit(value: { replacement: string; reason: string }): void;
}) {
  const [replacement, setReplacement] = useState(initial?.replacement ?? quote);
  const [reason, setReason] = useState(initial?.reason ?? "");
  const [error, setError] = useState<SuggestionError | null>(null);
  const errorId = useId();
  const fieldId = useId();
  const reasonId = useId();
  return (
    <form
      className="suggestion-card is-composer"
      aria-label={t("수정 제안")}
      onSubmit={(event) => {
        event.preventDefault();
        const problem = validateSuggestion({ quote, replacement, reason });
        setError(problem);
        if (!problem) onSubmit({ replacement, reason });
      }}
    >
      <div className="suggestion-card-head">
        <Icon name="edit" size={16} />
        <strong>{t("수정 제안")}</strong>
        {page ? <span className="suggestion-card-page">p.{page}</span> : null}
      </div>
      <blockquote className="suggestion-quote">{quote}</blockquote>
      <label htmlFor={fieldId} className="suggestion-label">
        {t("고친 문장")}
      </label>
      <Textarea
        id={fieldId}
        value={replacement}
        rows={3}
        maxLength={5000}
        autoFocus
        aria-invalid={!!error || undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => {
          setReplacement(event.target.value);
          if (error) setError(null);
        }}
      />
      {error && (
        <p id={errorId} className="suggestion-error" role="alert">
          {ERROR_TEXT[error]()}
        </p>
      )}
      <label htmlFor={reasonId} className="suggestion-label">
        {t("이유 (선택)")}
      </label>
      <Input
        id={reasonId}
        value={reason}
        maxLength={500}
        onChange={(event) => setReason(event.target.value)}
      />
      <div className="suggestion-actions">
        <Button type="button" variant="outline" size="sm" onClick={onCancel}>
          {t("취소")}
        </Button>
        <Button type="submit" size="sm" disabled={busy}>
          {initial ? t("저장") : t("제안 남기기")}
        </Button>
      </div>
    </form>
  );
}

/**
 * 제안 댓글을 카드로 보여 줘요(교수 수정 제안 S3).
 * 학생: 제안 복사 · 반영했어요 · 반영하지 않기 (+원고에 같은 문장이 정확히 하나면 원고에서 바꾸기)
 * 교수: 학생이 처리한 결과를 '반영함(학생 표시)'로 봐요. 교수 응답(확인함·수정 필요)과 섞지 않아요.
 */
export function SuggestionCard({
  suggestion,
  page,
  pinNumber,
  status,
  statusReason,
  studentName,
  viewer,
  busy,
  canReplace,
  onCopy,
  onApply,
  onDecline,
  onReplace,
}: {
  suggestion: Suggestion;
  page?: number;
  /** PDF 위에 찍힌 번호. 카드와 핀이 같은 번호로 이어져요. */
  pinNumber?: number;
  status: SuggestionStatus;
  statusReason?: string;
  studentName: string;
  viewer: "student" | "professor" | "reader";
  busy: boolean;
  /** 원고에 같은 문장이 정확히 하나 있을 때만 true */
  canReplace: boolean;
  onCopy(): void;
  onApply(): void;
  onDecline(reason: string): void;
  onReplace(): void;
}) {
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");
  const reasonId = useId();
  return (
    <div className="suggestion-card" data-status={status}>
      <div className="suggestion-card-head">
        {pinNumber ? (
          <span
            className="suggestion-pin"
            aria-label={t("PDF 위치 핀 {number}", { number: pinNumber })}
          >
            {pinNumber}
          </span>
        ) : (
          <Icon name="edit" size={16} />
        )}
        <strong>{t("수정 제안")}</strong>
        {page ? <span className="suggestion-card-page">p.{page}</span> : null}
        {status !== "open" && (
          <span className="suggestion-status" data-status={status}>
            {status === "applied"
              ? viewer === "professor"
                ? t("반영함(학생 표시)")
                : t("반영함")
              : t("반영 안 함")}
          </span>
        )}
      </div>
      <WordDiff before={suggestion.quote} after={suggestion.replacement} />
      {suggestion.reason && (
        <p className="suggestion-reason">
          <span>{t("이유")}</span>
          {suggestion.reason}
        </p>
      )}
      {status !== "open" && viewer !== "student" && (
        <p className="suggestion-outcome">
          {status === "applied"
            ? t("{name}님이 반영했어요.", { name: studentName })
            : statusReason
              ? t("{name}님이 반영하지 않았어요: {reason}", {
                  name: studentName,
                  reason: statusReason,
                })
              : t("{name}님이 반영하지 않았어요.", { name: studentName })}
        </p>
      )}
      {status === "declined" && viewer === "student" && statusReason && (
        <p className="suggestion-outcome">{statusReason}</p>
      )}
      {viewer === "student" && (
        <div className="suggestion-actions">
          <Button type="button" variant="ghost" size="sm" onClick={onCopy}>
            <Icon name="copy" size={14} />
            {t("제안 복사")}
          </Button>
          {canReplace && status === "open" && (
            <Button type="button" variant="outline" size="sm" onClick={onReplace}>
              {t("원고에서 바꾸기")}
            </Button>
          )}
          {status !== "declined" && !declining && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => setDeclining(true)}
            >
              {t("반영하지 않기")}
            </Button>
          )}
          {status !== "applied" && !declining && (
            <Button type="button" size="sm" disabled={busy} onClick={onApply}>
              {t("반영했어요")}
            </Button>
          )}
        </div>
      )}
      {declining && (
        <form
          className="suggestion-decline"
          onSubmit={(event) => {
            event.preventDefault();
            onDecline(reason);
            setDeclining(false);
            setReason("");
          }}
        >
          <label htmlFor={reasonId} className="suggestion-label">
            {t("반영하지 않는 이유 (선택)")}
          </label>
          <Input
            id={reasonId}
            value={reason}
            maxLength={500}
            autoFocus
            onChange={(event) => setReason(event.target.value)}
          />
          <div className="suggestion-actions">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDeclining(false)}
            >
              {t("취소")}
            </Button>
            <Button type="submit" size="sm" disabled={busy}>
              {t("반영하지 않기")}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
