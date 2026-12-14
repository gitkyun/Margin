import { t } from "@/lib/i18n";
import { formatDateTime, kstToday, type DocumentRecord } from "@/lib/domain";
import type { DraftExport } from "@/lib/navigation-guard";
import { restoreWritingDraft } from "@/lib/writing-draft";

/**
 * 로그아웃 전 초안 정리(O9, 07 기획안): 저장을 먼저 시도하고, 저장하지 못한 내용은 내보내기를 확인한 뒤 지운다.
 * 이 파일은 화면 없이 계산만 합니다. 대화상자는 components/LogoutDraftsDialog.tsx에 있습니다.
 */

const WRITING_PREFIX = "rms-writing-draft:";

function writingPrefix(userId: string) {
  return `${WRITING_PREFIX}${userId}:`;
}

/** 문서 편집기(ProseMirror) 내용에서 글만 뽑습니다. 문단은 빈 줄, 목록은 "- "로 나눕니다. */
export function documentText(node: unknown): string {
  if (!node || typeof node !== "object") return "";
  const { type, text, content } = node as {
    type?: string;
    text?: unknown;
    content?: unknown;
  };
  if (type === "text") return typeof text === "string" ? text : "";
  if (type === "hardBreak") return "\n";
  const parts = Array.isArray(content) ? content.map(documentText) : [];
  switch (type) {
    case "doc":
      return parts.filter(Boolean).join("\n\n");
    case "bulletList":
    case "orderedList":
    case "blockquote":
    case "table":
      return parts.join("\n");
    case "listItem":
      return `- ${parts.join("\n")}`;
    case "tableRow":
      return parts.join("\t");
    default:
      return parts.join("");
  }
}

/** 이 브라우저에만 남아 있고 서버 저장본과 다른 문서 작성본 */
export function unsavedWritingCopies(
  userId: string,
  documents: Pick<DocumentRecord, "id" | "title" | "content" | "visibility">[],
  storage: Storage = localStorage,
): DraftExport[] {
  const prefix = writingPrefix(userId);
  const copies: DraftExport[] = [];
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (!key?.startsWith(prefix)) continue;
    const documentId = key.slice(prefix.length);
    const saved = documents.find((document) => document.id === documentId);
    const draft = restoreWritingDraft(
      storage.getItem(key),
      saved?.content,
      saved?.title,
      saved?.visibility ?? "private",
    );
    if (!draft) continue;
    copies.push({
      key: `document:${documentId}`,
      title: t("문서 · {title}", {
        title: draft.title?.trim() || saved?.title || t("제목 없음"),
      }),
      text: documentText(draft.content),
    });
  }
  return copies;
}

/** 로그아웃할 때 이 사용자의 문서 작성본을 이 브라우저에서 모두 지웁니다(같은 기기를 다른 사람이 쓸 수 있어요). */
export function clearWritingCopies(
  userId: string,
  storage: Storage = localStorage,
) {
  const prefix = writingPrefix(userId);
  const keys: string[] = [];
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (key?.startsWith(prefix)) keys.push(key);
  }
  for (const key of keys) storage.removeItem(key);
}

/** 화면에서 받은 초안과 브라우저 작성본을 합칩니다. 같은 문서는 화면 쪽(더 최근)을 씁니다. */
export function mergeDrafts(screens: DraftExport[], copies: DraftExport[]) {
  const keys = new Set(screens.map((entry) => entry.key).filter(Boolean));
  return [
    ...screens,
    ...copies.filter((entry) => !entry.key || !keys.has(entry.key)),
  ];
}

/** 내려받을 글 파일의 내용. 메모장으로 열어도 읽히게 제목과 본문만 씁니다. */
export function draftBackupText(entries: DraftExport[], at = new Date()) {
  const head = [
    t("마진에서 저장하지 못한 내용"),
    t("{time}에 로그아웃하기 전에 내려받았어요.", {
      time: formatDateTime(at.toISOString()),
    }),
  ].join("\n");
  const body = entries.map(
    (entry) => `${entry.title}\n\n${entry.text.trim() || t("(내용 없음)")}`,
  );
  return `${[head, ...body].join("\n\n----------\n\n")}\n`;
}

export function draftBackupFileName(at = new Date()) {
  return `margin-drafts-${kstToday(at)}.txt`;
}

/** 글 파일을 내려받습니다. 윈도 메모장이 한글을 바로 읽도록 UTF-8 BOM을 붙입니다. */
export function downloadText(text: string, fileName: string) {
  const url = URL.createObjectURL(
    new Blob([`﻿${text}`], { type: "text/plain;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.rel = "noopener";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
