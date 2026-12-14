import { describe, expect, it } from "vitest";
import {
  clearWritingCopies,
  documentText,
  draftBackupFileName,
  draftBackupText,
  mergeDrafts,
  unsavedWritingCopies,
} from "@/lib/logout-drafts";

/** localStorage와 같은 모양의 메모리 저장소 */
function memoryStorage(entries: Record<string, string>): Storage {
  const map = new Map(Object.entries(entries));
  return {
    get length() {
      return map.size;
    },
    key: (index) => [...map.keys()][index] ?? null,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => void map.set(key, value),
    removeItem: (key) => void map.delete(key),
    clear: () => map.clear(),
  };
}

const paragraph = (text: string) => ({
  type: "paragraph",
  content: [{ type: "text", text }],
});
const doc = (...content: unknown[]) => ({ type: "doc", content });

describe("로그아웃 전 초안(O9)", () => {
  it("편집기 내용을 메모장에서 읽히는 글로 바꾼다", () => {
    expect(
      documentText(
        doc(
          paragraph("첫 문단"),
          {
            type: "bulletList",
            content: [
              { type: "listItem", content: [paragraph("하나")] },
              { type: "listItem", content: [paragraph("둘")] },
            ],
          },
          {
            type: "paragraph",
            content: [
              { type: "text", text: "줄" },
              { type: "hardBreak" },
              { type: "text", text: "바꿈" },
            ],
          },
        ),
      ),
    ).toBe("첫 문단\n\n- 하나\n- 둘\n\n줄\n바꿈");
    expect(documentText(null)).toBe("");
  });

  it("서버 저장본과 다른 이 사용자의 작성본만 고르고, 같은 내용과 다른 사람 것은 뺀다", () => {
    const saved = doc(paragraph("저장한 글"));
    const storage = memoryStorage({
      "rms-writing-draft:me:changed": JSON.stringify({
        title: "2장",
        content: doc(paragraph("고친 글")),
      }),
      "rms-writing-draft:me:same": JSON.stringify({
        title: "3장",
        content: saved,
      }),
      "rms-writing-draft:other:changed": JSON.stringify({
        title: "남의 글",
        content: doc(paragraph("다른 사람")),
      }),
      unrelated: "x",
    });
    const copies = unsavedWritingCopies(
      "me",
      [
        { id: "changed", title: "2장", content: saved, visibility: "private" },
        { id: "same", title: "3장", content: saved, visibility: "private" },
      ],
      storage,
    );
    expect(copies).toEqual([
      { key: "document:changed", title: "문서 · 2장", text: "고친 글" },
    ]);
  });

  it("로그아웃하면 이 사용자의 작성본만 지운다", () => {
    const storage = memoryStorage({
      "rms-writing-draft:me:a": "{}",
      "rms-writing-draft:me:b": "{}",
      "rms-writing-draft:other:a": "{}",
    });
    clearWritingCopies("me", storage);
    expect(storage.length).toBe(1);
    expect(storage.key(0)).toBe("rms-writing-draft:other:a");
  });

  it("같은 문서는 화면에서 받은 최신 초안을 쓰고 브라우저 작성본은 뺀다", () => {
    const screen = { key: "document:a", title: "문서 · 2장", text: "화면" };
    const copy = { key: "document:a", title: "문서 · 2장", text: "예전" };
    const other = { key: "document:b", title: "문서 · 3장", text: "남은 것" };
    const memo = { title: "미팅 메모", text: "메모" };
    expect(mergeDrafts([screen, memo], [copy, other])).toEqual([
      screen,
      memo,
      other,
    ]);
  });

  it("내려받는 파일은 제목·본문만 담고, 빈 초안은 ‘내용 없음’으로 적는다", () => {
    const at = new Date("2026-12-12T21:05:00+09:00");
    const text = draftBackupText(
      [
        { title: "문서 · 2장", text: "고친 글\n" },
        { title: "미팅 메모", text: "  " },
      ],
      at,
    );
    expect(text.startsWith("마진에서 저장하지 못한 내용\n")).toBe(true);
    expect(text).toContain("----------\n\n문서 · 2장\n\n고친 글");
    expect(text).toContain("미팅 메모\n\n(내용 없음)");
    expect(text.endsWith("\n")).toBe(true);
    expect(draftBackupFileName(at)).toBe("margin-drafts-2026-12-12.txt");
  });
});
