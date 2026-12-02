import { describe, expect, it } from "vitest";
import type { DocumentRecord, DocumentVersion } from "../src/lib/domain";
import {
  hasDocumentSnapshotDiff,
  restoreWritingDraft,
  restorePreviewVersion,
  snapshotVisibility,
  readWritingRestoreRequest,
} from "../src/lib/writing-draft";

const docA = {
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text: "서론" }] }],
};
const docABold = {
  type: "doc",
  content: [
    {
      type: "paragraph",
      content: [{ type: "text", text: "서론", marks: [{ type: "bold" }] }],
    },
  ],
};
const docB = {
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text: "본론" }] }],
};

describe("restoreWritingDraft (WRT-01)", () => {
  it("제목·본문·공개 범위가 모두 서버 저장본과 같으면 null을 돌려준다", () => {
    const raw = JSON.stringify({
      title: "초안",
      content: docA,
      visibility: "private",
      baseUpdatedAt: "2026-12-01T00:00:00Z",
    });
    expect(restoreWritingDraft(raw, docA, "초안", "private")).toBeNull();
  });

  it("본문은 같아도 공개 범위만 다르면 초안을 복원한다", () => {
    const raw = JSON.stringify({
      title: "초안",
      content: docA,
      visibility: "shared",
      baseUpdatedAt: "2026-12-01T00:00:00Z",
    });
    const restored = restoreWritingDraft(raw, docA, "초안", "private");
    expect(restored).toEqual({
      title: "초안",
      content: docA,
      visibility: "shared",
      baseUpdatedAt: "2026-12-01T00:00:00Z",
    });
  });

  it("제목만 다르거나 서식만 달라도 초안을 복원한다", () => {
    const titleOnly = JSON.stringify({
      title: "수정한 제목",
      content: docA,
      visibility: "private",
    });
    expect(restoreWritingDraft(titleOnly, docA, "초안", "private")?.title).toBe(
      "수정한 제목",
    );

    const formatOnly = JSON.stringify({
      title: "초안",
      content: docABold,
      visibility: "private",
    });
    expect(
      restoreWritingDraft(formatOnly, docA, "초안", "private")?.content,
    ).toEqual(docABold);
  });

  it("손상된 JSON이거나 content가 객체가 아니면 null", () => {
    expect(restoreWritingDraft("{broken", docA, "초안", "private")).toBeNull();
    expect(
      restoreWritingDraft(JSON.stringify({ title: "x" }), docA),
    ).toBeNull();
  });
});

describe("hasDocumentSnapshotDiff (WRT-01·03·04·05)", () => {
  it("글자는 같지만 서식(JSON)만 다르면 formattingOnly로 감지한다", () => {
    const diff = hasDocumentSnapshotDiff(
      { title: "초안", content: docA, text: "서론", visibility: "private" },
      { title: "초안", content: docABold, text: "서론", visibility: "private" },
    );
    expect(diff).toEqual({
      titleChanged: false,
      contentChanged: true,
      textChanged: false,
      formattingOnly: true,
      visibilityChanged: false,
      any: true,
    });
  });

  it("제목만 바뀌거나 공개 범위만 바뀐 경우도 구분한다", () => {
    const titleDiff = hasDocumentSnapshotDiff(
      { title: "초안", content: docA, text: "서론", visibility: "private" },
      { title: "새 제목", content: docA, text: "서론", visibility: "private" },
    );
    expect(titleDiff.titleChanged).toBe(true);
    expect(titleDiff.contentChanged).toBe(false);
    expect(titleDiff.any).toBe(true);

    const visDiff = hasDocumentSnapshotDiff(
      { title: "초안", content: docA, text: "서론", visibility: "private" },
      { title: "초안", content: docA, text: "서론", visibility: "shared" },
    );
    expect(visDiff.visibilityChanged).toBe(true);
    expect(visDiff.any).toBe(true);

    const textDiff = hasDocumentSnapshotDiff(
      { title: "초안", content: docA, text: "서론" },
      { title: "초안", content: docB, text: "본론" },
    );
    expect(textDiff.textChanged).toBe(true);
    expect(textDiff.formattingOnly).toBe(false);
  });
});

it("이전 버전의 기본 공개 범위와 실제 저장 당시 공개 범위를 구분한다", () => {
  expect(snapshotVisibility({ visibility: "shared" })).toBeUndefined();
  expect(
    snapshotVisibility({ visibility: "shared", snapshotVisibility: "private" }),
  ).toBe("private");
});

it("새로고침 뒤 같은 복원 요청을 읽되 다른 문서나 손상된 초안은 무시한다", () => {
  const request = {
    documentId: "doc",
    versionId: "old",
    requestKey: "request",
    baseUpdatedAt: "2026-12-02T00:00:00Z",
    draft: {
      title: "내 초안",
      text: "서론",
      content: docA,
      visibility: "private",
    },
  };
  expect(readWritingRestoreRequest(JSON.stringify(request), "doc")).toEqual(
    request,
  );
  expect(
    readWritingRestoreRequest(JSON.stringify(request), "other"),
  ).toBeNull();
  expect(
    readWritingRestoreRequest(
      JSON.stringify({ ...request, draft: null }),
      "doc",
    ),
  ).toBeNull();
});

it("미리보기 복원은 초안을 보존하고 같은 요청의 버전을 한 번만 추가한다", () => {
  const base = {
    researchId: "research",
    createdAt: "2026-12-02T00:00:00Z",
    updatedAt: "2026-12-02T00:00:00Z",
  };
  const doc: DocumentRecord = {
    ...base,
    id: "doc",
    title: "현재 문서",
    type: "manuscript",
    content: docB,
    text: "본론",
    revision: 2,
    visibility: "private",
  };
  const source: DocumentVersion = {
    ...base,
    id: "source",
    documentId: doc.id,
    number: 1,
    title: "이전 문서",
    content: docA,
    text: "서론",
  };
  const workspace = { documents: [doc], documentVersions: [source] };
  const request = {
    requestKey: "receipt",
    documentId: doc.id,
    versionId: source.id,
    baseUpdatedAt: doc.updatedAt,
    draft: {
      title: "미저장 초안",
      content: docABold,
      text: "서론",
      visibility: "private" as const,
    },
  };
  expect(() =>
    restorePreviewVersion(
      workspace,
      { ...request, baseUpdatedAt: "old" },
      "owner",
    ),
  ).toThrow();
  expect(workspace).toEqual({ documents: [doc], documentVersions: [source] });
  const restored = restorePreviewVersion(workspace, request, "owner");
  expect(restored).toMatchObject({
    title: "이전 문서",
    content: docA,
    revision: 3,
    visibility: "private",
  });
  expect(restorePreviewVersion(workspace, request, "owner")).toEqual(restored);
  expect(workspace.documentVersions).toMatchObject([
    source,
    {
      title: "미저장 초안",
      content: docABold,
      number: 2,
      snapshotVisibility: "private",
    },
    {
      title: "이전 문서",
      content: docA,
      number: 3,
      snapshotVisibility: "private",
    },
  ]);
});

it("서버 JSON의 키 순서만 달라졌다면 본문이나 서식 변경으로 보지 않는다", () => {
  const reordered = { content: docA.content, type: docA.type };
  expect(
    hasDocumentSnapshotDiff(
      { title: "초안", content: reordered, text: "서론" },
      { title: "초안", content: docA, text: "서론" },
    ).any,
  ).toBe(false);
  expect(
    restoreWritingDraft(
      JSON.stringify({ title: "초안", content: reordered }),
      docA,
      "초안",
    ),
  ).toBeNull();
});
