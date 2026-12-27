import AIContextMeter from "@/components/kokonut/ai-context-meter";
import { QueueList } from "@/components/kokonut/ai-message-queue";
import { toast } from "sonner";
import type { ReactNode } from "react";
import { Icon } from "@/components/icons";
import { FileGlyph } from "@/components/FileGlyph";
import { Hint } from "@/components/ui/hint";
import { Press } from "@/components/ui/press";
import { ProgressCircle } from "@/components/ui/progress-circle";
import { Button } from "@/components/ui/button";
import type { AIContext, AIInput, WorkspaceData } from "@/lib/domain";
import { modeLabels } from "@/lib/experience";
import { koreanScore } from "@/lib/hangul-search";
import { t } from "@/lib/i18n";
import { sourcePageLabel } from "@/lib/assistant-source";
import { sourceIcon } from "@/lib/ai-source-links";

export interface ComposerCommand {
  id: Exclude<
    AIInput["mode"],
    | "ask_research"
    | "propose_roadmap"
    | "continue_writing"
    | "inline_edit"
    | "transcribe_recording"
    | "extract_document"
    | "punctuate_transcript"
  >;
  label: string;
  description: string;
  icon: string;
}

export const COMPOSER_COMMANDS: ComposerCommand[] = [
  {
    id: "organize_meeting",
    label: String(modeLabels.organize_meeting),
    description: t("최근 미팅에서 피드백과 결정 사항, 질문을 찾아요"),
    icon: "list",
  },
  {
    id: "suggest_revisions",
    label: String(modeLabels.suggest_revisions),
    description: t("남은 최근 피드백의 수정 방법을 제안해요"),
    icon: "sparkles",
  },
  {
    id: "review_writing",
    label: String(modeLabels.review_writing),
    description: t("최근 문서의 흐름과 근거, 문장 표현을 점검해요"),
    icon: "eye",
  },
  {
    id: "check_feedback",
    label: String(modeLabels.check_feedback),
    description: t("남은 피드백이 최근 원고에 반영됐는지 확인해요"),
    icon: "check-circle",
  },
  {
    id: "plan_research",
    label: String(modeLabels.plan_research),
    description: t("이 연구의 기록에서 해야 할 일을 정리해요"),
    icon: "tasks",
  },
  {
    id: "read_material",
    label: t("자료 요약"),
    description: t("첨부한 파일이나 최근 자료를 요약해요"),
    icon: "file",
  },
  {
    id: "translate_paper",
    label: t("논문 번역"),
    description: t("첨부한 논문이나 최근 자료를 한국어로 번역하고 요약해요"),
    icon: "book",
  },
];

export function findComposerCommand(
  mode: AIInput["mode"],
): ComposerCommand | undefined {
  return COMPOSER_COMMANDS.find((c) => c.id === mode);
}

/**
 * `/논문 찾기` 바로가기에서 입력창 내용 중 검색어로 넘길 글자만 꺼냅니다.
 * `/`나 명령 이름 앞부분만 입력한 경우에는 빈 문자열을 돌려줍니다.
 */
export function extractPaperSearchQuery(
  draft: string,
  commandLabel: string,
): string {
  const trimmed = draft.trim();
  if (!trimmed) return "";
  if (!trimmed.startsWith("/")) return trimmed;
  const afterSlash = trimmed.slice(1).trim();
  if (!afterSlash) return "";
  const normalizedLabel = commandLabel.trim();
  const compactLabel = normalizedLabel.replace(/\s+/g, "");
  if (afterSlash.startsWith(normalizedLabel)) {
    return afterSlash.slice(normalizedLabel.length).trim();
  }
  if (afterSlash.startsWith(compactLabel)) {
    return afterSlash.slice(compactLabel.length).trim();
  }
  if (
    normalizedLabel.startsWith(afterSlash) ||
    compactLabel.startsWith(afterSlash.replace(/\s+/g, ""))
  ) {
    return "";
  }
  return afterSlash;
}

/** 설명 문장으로만 맞으면 이름으로 맞은 것보다 아래에 둬요. */
const DESCRIPTION_WEIGHT = 0.5;

export function filterComposerCommands(query: string): ComposerCommand[] {
  const q = query.trim();
  if (!q) return COMPOSER_COMMANDS;
  // 이름으로 맞은 항목이 설명으로만 맞은 항목보다 앞에 와요(같은 점수면 원래 순서).
  return COMPOSER_COMMANDS.map((command, order) => ({
    command,
    order,
    score: Math.max(
      koreanScore(command.label, q),
      koreanScore(command.description, q) * DESCRIPTION_WEIGHT,
    ),
  }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map((entry) => entry.command);
}

export function ComposerCommandMenu({
  commands,
  activeIndex,
  onSelect,
}: {
  commands: ComposerCommand[];
  activeIndex: number;
  onSelect: (id: ComposerCommand["id"]) => void;
}) {
  return (
    <div
      className="composer-command-menu"
      role="listbox"
      aria-label={t("요청 종류 선택")}
    >
      <p className="composer-command-heading">{t("요청 종류")}</p>
      {commands.length ? (
        commands.map((cmd, index) => (
          <button
            key={cmd.id}
            type="button"
            role="option"
            aria-selected={index === activeIndex}
            className={`composer-command-item${index === activeIndex ? " is-active" : ""}`}
            onMouseDown={(e) => {
              e.preventDefault();
              onSelect(cmd.id);
            }}
          >
            <Icon name={cmd.icon} size={15} />
            <span>
              <strong>{cmd.label}</strong>
              <small>{cmd.description}</small>
            </span>
          </button>
        ))
      ) : (
        <p className="composer-command-empty">
          {t("맞는 요청 종류가 없어요.")}
        </p>
      )}
    </div>
  );
}

export function ComposerCommandPill({
  command,
  disabled,
  onClear,
}: {
  command: ComposerCommand;
  disabled: boolean;
  onClear: () => void;
}) {
  return (
    <span className="composer-command-pill">
      <Icon name={command.icon} size={13} variant="fill" />
      <span>{command.label}</span>
      <button
        type="button"
        disabled={disabled}
        aria-label={t("{label} 선택 해제", { label: command.label })}
        onClick={onClear}
      >
        <Icon name="close" size={12} />
      </button>
    </span>
  );
}

export interface QueuedQuestion {
  id: string;
  text: string;
  mode: AIInput["mode"];
  webSearch?: boolean;
  calendar?: boolean;
  draft?: boolean;
  contexts?: AIContext[];
}

export function ComposerQueue({
  items,
  onMove,
  onReorder,
  onEdit,
  onSendNow,
  onRemove,
  onClear,
}: {
  items: QueuedQuestion[];
  onMove: (index: number, delta: -1 | 1) => void;
  onReorder: (items: QueuedQuestion[]) => void;
  onEdit: (id: string, text?: string) => void;
  onSendNow: (id: string) => void;
  onRemove: (id: string) => void;
  onClear: () => void;
}) {
  return (
    <QueueList
      queue={items}
      paused={false}
      progress={0}
      onMoved={(text, position) =>
        toast.info(
          t("{name}, {position}번째로 옮겼어요.", {
            name: text,
            position,
          }),
        )
      }
      onReorder={(next) =>
        onReorder(
          next.map((item) => ({
            ...items.find((current) => current.id === item.id)!,
            text: item.text,
          })),
        )
      }
      onEdit={(id, text) => onEdit(id, text)}
      onRemove={onRemove}
      onSendNow={(message) => onSendNow(message.id)}
      onClear={onClear}
      onResume={() => {}}
    />
  );
}

const MAX_CONTEXT_COUNT = 8;
const MAX_CONTEXT_CHARS = 50_000;
const MAX_HISTORY_COUNT = 10;
const MAX_HISTORY_CHARS = 30_000;
const MAX_QUESTION_CHARS = 2_000;

function contextCharCount(c: AIContext, data: WorkspaceData): number | null {
  if (typeof c.text === "string") return c.text.length;
  if (c.kind === "meetings")
    return data.meetings.find((m) => m.id === c.id)?.memo.length ?? null;
  if (c.kind === "feedback")
    return data.feedback.find((f) => f.id === c.id)?.body.length ?? null;
  if (c.kind === "documents")
    return data.documents.find((d) => d.id === c.id)?.text.length ?? null;
  if (c.kind === "attachments")
    return data.attachments.find((a) => a.id === c.id)?.text.length ?? null;
  return null;
}

export function ComposerContextMeter({
  contexts,
  data,
  draft,
  history,
  disabled,
  onNewChat,
}: {
  contexts: AIContext[];
  data: WorkspaceData;
  draft: string;
  history: ReadonlyArray<{ role: string; text: string }>;
  disabled: boolean;
  onNewChat: () => void;
}) {
  const recentHistory = history.slice(-MAX_HISTORY_COUNT);
  const historyChars = recentHistory.reduce(
    (sum, message) => sum + message.text.length,
    0,
  );
  const knownChars = contexts.reduce(
    (sum, context) => sum + (contextCharCount(context, data) ?? 0),
    0,
  );
  return (
    <AIContextMeter
      model={t("보내는 내용 크기 · 글자 기준")}
      limit={MAX_CONTEXT_CHARS + MAX_HISTORY_CHARS + MAX_QUESTION_CHARS}
      compactAt={1}
      segments={[
        {
          id: "sources",
          label: t("근거 ({count}/{max}개)", {
            count: contexts.length,
            max: MAX_CONTEXT_COUNT,
          }),
          tokens: knownChars,
        },
        {
          id: "history",
          label: t("대화 기록 (최근 {count}/{max}개)", {
            count: recentHistory.length,
            max: MAX_HISTORY_COUNT,
          }),
          tokens: historyChars,
        },
        { id: "question", label: t("질문"), tokens: draft.length },
      ]}
    />
  );
}

function contextKindLabel(kind: AIContext["kind"]): string {
  switch (kind) {
    case "meetings":
      return t("미팅");
    case "feedback":
      return t("피드백");
    case "documents":
      return t("문서");
    case "versions":
      return t("버전");
    case "attachments":
      return t("파일");
    case "recordings":
      return t("녹음");
    case "tasks":
      return t("할 일");
    case "phases":
      return t("연구 단계");
    case "milestones":
      return t("일정");
    case "questions":
      return t("질문");
    case "decisions":
      return t("결정");
    case "materials":
      return t("자료");
  }
}

/**
 * 입력창 받침 윗줄에 놓는 칩. 함께 보낼 기록과 파일은 종류 그림 · 제목 · 빼기로, 올리는 중인 파일은 빼기 대신 진행 고리로 그립니다.
 * 올리기에 실패한 파일은 칩으로 남기지 않고 올리는 쪽이 알림으로 말합니다.
 */
export function ComposerAttachmentCards({
  contexts,
  uploading,
  uploadProgress,
  uploadingFile,
  disabled,
  onRemove,
}: {
  contexts: AIContext[];
  uploading: boolean;
  uploadProgress: number | null;
  uploadingFile?: File | null;
  disabled: boolean;
  onRemove: (index: number) => void;
}) {
  if (!contexts.length && !uploading) return null;
  return (
    <>
      {contexts.map((context, index) => (
        <li
          key={`${context.kind}:${context.id}:${context.page ?? ""}`}
          className="composer-chip"
        >
          {context.kind === "attachments" || context.kind === "versions" ? (
            <FileGlyph fileName={/\.\w{2,4}$/.test(context.title) ? context.title : "file.pdf"} size="sm" />
          ) : (
            <Icon name={sourceIcon(context.kind)} size={16} variant="fill" />
          )}
          <span className="composer-chip-name">{context.title}</span>
          {/* 종류는 그림이 말합니다. 글자로는 낭독에만 남깁니다. */}
          <span className="sr-only">{contextKindLabel(context.kind)}</span>
          {sourcePageLabel(context) && (
            <span className="composer-chip-page">{sourcePageLabel(context)}</span>
          )}
          <Press
            className="composer-chip-remove"
            disabled={disabled}
            aria-label={t("{name} 빼기", { name: context.title })}
            onClick={() => onRemove(index)}
          >
            <Icon name="close" size={14} />
          </Press>
        </li>
      ))}
      {uploading && (
        <li className="composer-chip" data-uploading>
          <FileGlyph fileName={uploadingFile?.name} size="sm" />
          <span className="composer-chip-name">
            {uploadingFile?.name ?? t("파일 올리는 중")}
          </span>
          <ProgressCircle
            size={16}
            value={uploadProgress ?? undefined}
            label={uploadProgress === null ? t("내용 읽는 중") : t("파일 업로드 중")}
          />
        </li>
      )}
    </>
  );
}

/**
 * 입력창 받침 윗줄. 이번 질문에 AI가 무엇을 보고 답하는지를 말하고, 오른쪽 끝에 이번 달 사용량을 둡니다.
 * 고른 것이 없으면 연구 기록 전체를 본다는 한 줄, 고르면 그 요청과 기록이 칩으로 놓입니다.
 */
export function ComposerStrip({
  command,
  onClearCommand,
  scope,
  scopeDetail,
  children,
  usage,
}: {
  command?: { label: string; icon: string } | null;
  onClearCommand: () => void;
  /** 칩만으로 알 수 없는 범위(예: 질문만 보내요) */
  scope?: string;
  scopeDetail?: string;
  children?: ReactNode;
  usage?: ReactNode;
}) {
  return (
    <div className="composer-strip">
      <ul className="composer-chips" aria-label={t("함께 보내는 것")}>
        {command && (
          <li className="composer-chip" data-command>
            <Icon name={command.icon} size={16} variant="fill" />
            <span className="composer-chip-name">{command.label}</span>
            <Press
              className="composer-chip-remove"
              aria-label={t("{label} 선택 해제", { label: command.label })}
              onClick={onClearCommand}
            >
              <Icon name="close" size={14} />
            </Press>
          </li>
        )}
        {children}
        {scope && (
          <li className="composer-scope">
            {!command && <Icon name="folder" size={16} variant="fill" />}
            {scopeDetail ? (
              <Hint label={scopeDetail} position="top-center">
                <span tabIndex={0}>{scope}</span>
              </Hint>
            ) : (
              <span>{scope}</span>
            )}
          </li>
        )}
      </ul>
      {usage}
    </div>
  );
}
