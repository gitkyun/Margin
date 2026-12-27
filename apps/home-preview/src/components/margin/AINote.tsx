import type { ReactNode } from "react";
import { Icon } from "@/components/icons";
import { t } from "@/lib/i18n";
import { Baseline } from "./Paper";
import "@/components/feedback/card.css";
import "./ai-note.css";

/** 원고와 미팅의 AI 제안. 사람의 의견과 같은 순서로 읽고, 얼굴 자리에 AI 표시를 둡니다. */
export function AINote({ kind, children, active, quote, source, actions }: {
  kind: string;
  children: ReactNode;
  active?: boolean;
  /** 본문에 짚을 자리가 없는 제안의 원문 */
  quote?: string;
  source?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="paper-ai" data-active={active || undefined}>
      {quote && (
        <div className="note-origin">
          <span className="note-origin-name">{source}</span>
          <span className="note-quote"><mark>{quote}</mark></span>
        </div>
      )}
      <div className="note-reply">
        <span className="paper-ai-face" aria-hidden="true">
          <Icon name="sparkles" size={16} />
        </span>
        <div className="note-body">
          <div className="note-who">
            <Baseline />
            <b>{t("AI 제안")}</b>
            <span className="note-date">{kind}</span>
          </div>
          {children}
          {actions && <div className="paper-ai-actions">{actions}</div>}
        </div>
      </div>
    </div>
  );
}
