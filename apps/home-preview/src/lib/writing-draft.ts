import {
  recordBase,
  type DocumentRecord,
  type DocumentVersion,
  type WorkspaceData,
} from "./domain";
import { t } from "./i18n";

export type DocumentVisibility = "private" | "shared";

export interface WritingDraft {
  title: string | null;
  content: Record<string, unknown>;
  visibility?: DocumentVisibility | null;
  baseUpdatedAt: string | null;
}

export interface DocumentSnapshot {
  title: string;
  content: unknown;
  text?: string;
  visibility?: DocumentVisibility;
}

export interface DocumentSnapshotDiff {
  titleChanged: boolean;
  contentChanged: boolean;
  textChanged: boolean;
  formattingOnly: boolean;
  visibilityChanged: boolean;
  any: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isVisibility(value: unknown): value is DocumentVisibility {
  return value === "private" || value === "shared";
}

function sameDocumentContent(before: unknown, after: unknown) {
  // jsonb may return object keys in a different order than Tiptap.
  function ordered(value: unknown) {
    return JSON.stringify(value ?? null, (_, item: unknown) =>
      isRecord(item)
        ? Object.fromEntries(
            Object.keys(item)
              .sort()
              .map((key) => [key, item[key]]),
          )
        : item,
    );
  }
  return ordered(before) === ordered(after);
}

/**
 * 제목·본문 구조(서식 포함)·공개 범위의 차이를 공통 기준으로 비교한다(WRT-01·03·04·05).
 * 본문 텍스트는 같아도 서식이나 구조(JSON)가 다르면 `formattingOnly: true`로 잡는다.
 */
export function hasDocumentSnapshotDiff(
  before: DocumentSnapshot,
  after: DocumentSnapshot,
): DocumentSnapshotDiff {
  const titleChanged = before.title.trim() !== after.title.trim();
  const contentChanged = !sameDocumentContent(before.content, after.content);
  const textChanged =
    before.text !== undefined && after.text !== undefined
      ? before.text !== after.text
      : contentChanged;
  const formattingOnly = contentChanged && !textChanged;
  const visibilityChanged =
    before.visibility !== undefined &&
    after.visibility !== undefined &&
    before.visibility !== after.visibility;
  return {
    titleChanged,
    contentChanged,
    textChanged,
    formattingOnly,
    visibilityChanged,
    any: titleChanged || contentChanged || textChanged || visibilityChanged,
  };
}

/**
 * 이 브라우저에 남은 문서 작성본을 읽는다. 저장본과 같거나 형식이 맞지 않으면 null.
 * 편집기를 만들기 전에 호출해 초기 내용으로 넘긴다. 편집기 생성 뒤 setContent로
 * 덮어쓰면 화면이 붙기 전에 실패할 수 있기 때문이다.
 */
export function restoreWritingDraft(
  raw: string | null,
  savedContent: unknown,
  savedTitle?: string,
  savedVisibility?: DocumentVisibility,
): WritingDraft | null {
  if (raw === null) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(value) || !isRecord(value.content)) return null;
  const draftVisibility = isVisibility(value.visibility)
    ? value.visibility
    : null;
  const sameContent = sameDocumentContent(value.content, savedContent);
  const sameTitle =
    savedTitle === undefined ||
    typeof value.title !== "string" ||
    value.title === savedTitle;
  const sameVisibility =
    savedVisibility === undefined ||
    draftVisibility === null ||
    draftVisibility === savedVisibility;
  if (sameContent && sameTitle && sameVisibility) return null;
  return {
    title:
      typeof value.title === "string" && value.title.trim()
        ? value.title
        : null,
    content: value.content,
    ...(draftVisibility ? { visibility: draftVisibility } : {}),
    baseUpdatedAt:
      typeof value.baseUpdatedAt === "string" ? value.baseUpdatedAt : null,
  };
}

/** Older versions have no snapshot visibility, even if the record has a visibility default. */
export function snapshotVisibility(
  version: object,
): DocumentVisibility | undefined {
  const value =
    "snapshotVisibility" in version ? version.snapshotVisibility : undefined;
  return isVisibility(value) ? value : undefined;
}

export interface WritingRestoreRequest {
  requestKey: string;
  documentId: string;
  versionId: string;
  baseUpdatedAt: string;
  draft?: {
    title: string;
    content: Record<string, unknown>;
    text: string;
    visibility: DocumentVisibility;
  };
}

export function readWritingRestoreRequest(
  raw: string | null,
  documentId: string,
): WritingRestoreRequest | null {
  try {
    const value: unknown = JSON.parse(raw ?? "null");
    if (
      !isRecord(value) ||
      value.documentId !== documentId ||
      typeof value.requestKey !== "string" ||
      typeof value.versionId !== "string" ||
      typeof value.baseUpdatedAt !== "string"
    )
      return null;
    const draft = value.draft;
    if (
      draft !== undefined &&
      (!isRecord(draft) ||
        typeof draft.title !== "string" ||
        !isRecord(draft.content) ||
        typeof draft.text !== "string" ||
        !isVisibility(draft.visibility))
    )
      return null;
    return value as unknown as WritingRestoreRequest;
  } catch {
    return null;
  }
}

export function versionScope(document: { visibility?: DocumentVisibility }) {
  return { snapshotVisibility: document.visibility ?? "private" };
}

/** Runs inside the preview workspace's read/write transaction. */
export function restorePreviewVersion(
  workspace: Pick<WorkspaceData, "documents" | "documentVersions">,
  request: WritingRestoreRequest,
  userId: string,
): DocumentRecord {
  const index = workspace.documents.findIndex(
    (doc) => doc.id === request.documentId,
  );
  const stored = workspace.documents[index];
  if (!stored || stored.archivedAt)
    throw new Error(t("문서를 찾을 수 없어요."));

  const versions = workspace.documentVersions.filter(
    (item) => item.documentId === stored.id,
  );
  const source = versions.find((item) => item.id === request.versionId);
  if (!source) throw new Error(t("버전을 찾을 수 없어요."));
  if (versions.some((item) => item.id === request.requestKey)) return stored;
  if (stored.updatedAt !== request.baseUpdatedAt)
    throw new Error(t("다른 창에서 문서가 바뀌었어요."));

  const scope = stored.visibility ?? "private";
  const before = request.draft ?? stored;
  if (request.draft && request.draft.visibility !== scope)
    throw new Error(t("공개 범위를 저장한 뒤 복원해 주세요."));
  const previous = versions.reduce<DocumentVersion | undefined>(
    (latest, item) => (!latest || item.number > latest.number ? item : latest),
    undefined,
  );
  let number = previous?.number ?? 0;
  function append(
    snapshot: Pick<DocumentVersion, "title" | "content" | "text">,
    id?: string,
  ) {
    const item = {
      ...recordBase(stored.researchId),
      ...(id ? { id } : {}),
      documentId: stored.id,
      createdBy: userId,
      updatedBy: userId,
      number: ++number,
      ...versionScope(stored),
      title: snapshot.title,
      content: snapshot.content,
      text: snapshot.text,
    };
    workspace.documentVersions.push(item);
  }

  if (
    !previous ||
    hasDocumentSnapshotDiff(
      { ...previous, visibility: snapshotVisibility(previous) },
      { ...before, visibility: scope },
    ).any
  )
    append(before);

  const restored: DocumentRecord = {
    ...stored,
    title: source.title,
    content: source.content,
    text: source.text,
    updatedBy: userId,
    updatedAt: new Date().toISOString(),
    revision: stored.revision + 1,
  };
  workspace.documents[index] = restored;
  append(restored, request.requestKey);
  return restored;
}
