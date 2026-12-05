import { t } from "@/lib/i18n";

/**
 * 연구 도우미 첨부 파일(attachments)의 형식·글자 수 한도. 한곳에서만 정합니다(QA-27, COP-02).
 *
 * 서버의 같은 값과 맞아야 해요. `tests/attachment-limits-contract.test.ts`가 아래 두 곳을 읽어 대조합니다.
 * - 파일 서버 `file-worker/index.js`: `research-private` 버킷이 받는 MIME과 저장 경로 확장자
 * - DB `rms_save_record`의 `attachments` 검사(최신 정의 마이그레이션): MIME 목록과 `text` 글자 수
 *
 * 이미지(PNG·JPG·WEBP)는 파일 서버와 DB가 받지 않아 화면에서도 고를 수 없게 했어요.
 * 이미지를 받으려면 파일 서버·DB를 함께 바꾼 뒤 여기에 더합니다.
 */
export const ASSISTANT_ATTACHMENT_TYPES = [
  { ext: "pdf", mime: "application/pdf" },
  { ext: "txt", mime: "text/plain" },
  { ext: "md", mime: "text/markdown" },
] as const;

export type AssistantAttachmentExt =
  (typeof ASSISTANT_ATTACHMENT_TYPES)[number]["ext"];

export const ASSISTANT_ATTACHMENT_EXTENSIONS: readonly string[] =
  ASSISTANT_ATTACHMENT_TYPES.map((type) => type.ext);

export const ASSISTANT_ATTACHMENT_MIME_TYPES: readonly string[] =
  ASSISTANT_ATTACHMENT_TYPES.map((type) => type.mime);

/** 파일 이름의 확장자(소문자). 없으면 빈 글자. */
export function attachmentExt(fileName: string): string {
  const dot = fileName.lastIndexOf(".");
  return dot < 0 ? "" : fileName.slice(dot + 1).toLowerCase();
}

/** 받는 확장자면 그 MIME, 아니면 undefined. */
export function attachmentMime(ext: string): string | undefined {
  return ASSISTANT_ATTACHMENT_TYPES.find((type) => type.ext === ext)?.mime;
}

/** react-dropzone `accept` 값. */
export function assistantAccept(): Record<string, string[]> {
  return Object.fromEntries(
    ASSISTANT_ATTACHMENT_TYPES.map((type) => [type.mime, [`.${type.ext}`]]),
  );
}

/**
 * 첨부 파일 본문의 최대 글자 수. DB가 `attachments.text`에 허용하는 값(가장 엄격한 서버 한도)과 같습니다.
 * PDF는 쪽 머리(`[n쪽]`)와 안내 줄을 포함한 저장 글자 수로 셉니다.
 */
export const ATTACHMENT_TEXT_MAX = 80000;

/** 한도를 넘었을 때 문구. */
export function attachmentTooLongMessage(): string {
  return t("글자 수가 너무 많아요. {count}자 이하로 나눠서 첨부해 주세요.", {
    count: ATTACHMENT_TEXT_MAX.toLocaleString(),
  });
}

/**
 * 저장하기 전에 본문 글자 수를 확인합니다. 넘으면 자르지 않고 나눠 첨부하라고 알려요
 * (자르면 논문 뒷부분을 읽지 않은 채 답할 수 있어요).
 */
export function assertAttachmentText(text: string): string {
  if (text.length > ATTACHMENT_TEXT_MAX)
    throw new Error(attachmentTooLongMessage());
  return text;
}
