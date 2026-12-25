import { t } from "@/lib/i18n";
import { useEffect, useId, useState } from "react";
import { Checkbox } from "@montage-ui/core";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Segments } from "@/components/experience";
import type { Feedback } from "@/lib/domain";
import { AIUnavailableNote } from "@/components/ai/AIUnavailableNote";

export interface SuggestRequest {
  scope: "selection" | "all";
  question: string;
  feedbackIds: string[];
}

/**
 * 문장 점검(IA v2 05 §3.6, 본문 안 수정 제안): 보낼 글(고른 부분 / 글 전체)과 지시·근거를 확인하고 보냅니다.
 * 창 제목은 여는 버튼 이름([문장 점검]·[선택 문장 점검])과 같습니다(DR-NAV-01).
 * 저장한 글을 서버가 읽으므로, 저장하지 않은 변경은 보내기 전에 먼저 저장합니다.
 */
export function SuggestRequestDialog({
  open,
  onOpenChange,
  hasSelection,
  selectedText = "",
  feedback,
  busy,
  unavailable = null,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hasSelection: boolean;
  selectedText?: string;
  feedback: { feedback: Feedback; number: number }[];
  busy: boolean;
  /** 연구 도우미를 쓸 수 없는 이유(QA-44). 있으면 보내기를 끄고 이유를 보여 줍니다. */
  unavailable?: string | null;
  onSubmit: (request: SuggestRequest) => void;
}) {
  const baseId = useId();
  const unavailableId = `${baseId}-unavailable`;
  const [scope, setScope] = useState<SuggestRequest["scope"]>("all");
  const [question, setQuestion] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  useEffect(() => {
    if (!open) return;
    setScope(hasSelection ? "selection" : "all");
    setPicked([]);
  }, [open]);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!busy) onOpenChange(next);
      }}
    >
      <DialogContent showCloseButton={false} className="rms-dialog">
        <DialogHeader>
          <DialogTitle>
            {hasSelection ? t("선택 문장 점검") : t("문장 점검")}
          </DialogTitle>
          <DialogDescription>
            {t(
              "저장한 글을 연구 도우미에게 보내요. 제안은 나만 보고, 적용해야 글이 바뀌어요.",
            )}
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (busy || unavailable) return;
            onSubmit({ scope, question: question.trim(), feedbackIds: picked });
          }}
        >
          <DialogBody>
            {hasSelection && (
              <Segments
                fill
                label={t("보낼 범위")}
                value={scope}
                onChange={(v) => setScope(v as SuggestRequest["scope"])}
                options={[
                  { value: "selection", label: t("고른 부분") },
                  { value: "all", label: t("글 전체") },
                ]}
              />
            )}
            {hasSelection && scope === "selection" && selectedText && (
              <blockquote
                className="suggest-request-selection"
                aria-label={t("선택한 범위")}
              >
                {selectedText.length > 240
                  ? `${selectedText.slice(0, 240)}…`
                  : selectedText}
              </blockquote>
            )}
            <label className="field">
              <span>{t("지시 (선택)")}</span>
              <Textarea
                value={question}
                maxLength={2000}
                rows={3}
                placeholder={t("예: 문장을 더 간결하게, 용어를 하나로 맞춰서")}
                onChange={(e) => setQuestion(e.target.value)}
              />
            </label>
            {feedback.length > 0 && (
              <fieldset className="suggest-request-feedback">
                <legend>{t("반영할 피드백 (선택)")}</legend>
                {feedback.map(({ feedback: item, number }) => {
                  const checkboxId = `${baseId}-${item.id}`;
                  return (
                    <label key={item.id} htmlFor={checkboxId}>
                      <Checkbox
                        id={checkboxId}
                        size="small"
                        checked={picked.includes(item.id)}
                        onCheckedChange={(checked) =>
                          setPicked((prev) =>
                            checked
                              ? [...prev, item.id]
                              : prev.filter((id) => id !== item.id),
                          )
                        }
                      />
                      <span className="editor-gutter-num" aria-hidden>
                        {number}
                      </span>
                      <span>{item.title}</span>
                    </label>
                  );
                })}
              </fieldset>
            )}
            <AIUnavailableNote id={unavailableId} reason={unavailable} />
          </DialogBody>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => onOpenChange(false)}
            >
              {t("취소")}
            </Button>
            <Button
              type="submit"
              disabled={busy || !!unavailable}
              aria-busy={busy}
              aria-describedby={unavailable ? unavailableId : undefined}
            >
              {busy ? t("제안받는 중") : t("제안받기")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
