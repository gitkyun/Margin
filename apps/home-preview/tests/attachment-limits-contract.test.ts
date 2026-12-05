import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ASSISTANT_ATTACHMENT_EXTENSIONS,
  ASSISTANT_ATTACHMENT_MIME_TYPES,
  ATTACHMENT_TEXT_MAX,
  assertAttachmentText,
  assistantAccept,
  attachmentMime,
} from "@/lib/attachment-limits";
import { ASSISTANT_ACCEPT } from "@/lib/use-file-drop";

// QA-27: 첨부 형식·글자 수 한도가 화면·파일 서버·DB에서 달랐다(화면은 이미지 허용·12만 자,
// 파일 서버·DB는 이미지 거부·8만 자). 화면 공용 값이 서버 두 곳의 실제 값과 같은지 파일을 읽어 대조한다.

const root = resolve(__dirname, "..");

function worker() {
  const source = readFileSync(resolve(root, "file-worker/index.js"), "utf8");
  const bucket = /"research-private":\s*\[([^\]]*)\]/.exec(source)?.[1] ?? "";
  const mimes = [...bucket.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  const extensions =
    /\\\.\(([a-z0-9|]+)\)\$\//.exec(source)?.[1].split("|") ?? [];
  return { mimes, extensions };
}

/** rms_save_record를 마지막으로 정의한 마이그레이션의 attachments 검사 */
function database() {
  const dir = resolve(root, "supabase/migrations");
  const file = readdirSync(dir)
    .filter((name) => name.endsWith(".sql"))
    .sort()
    .filter((name) =>
      readFileSync(resolve(dir, name), "utf8").includes(
        "when 'attachments' then",
      ),
    )
    .at(-1)!;
  const sql = readFileSync(resolve(dir, file), "utf8");
  const block = sql.slice(
    sql.indexOf("when 'attachments' then"),
    sql.indexOf("when ", sql.indexOf("when 'attachments' then") + 10),
  );
  const textMax = Number(
    /rms_optional_text\(v,'text',(\d+)\)/.exec(block)?.[1] ?? NaN,
  );
  const list = /v->>'mimeType' not in \(([^)]*)\)/.exec(block)?.[1] ?? "";
  const mimes = [...list.matchAll(/'([^']+)'/g)].map((m) => m[1]);
  return { file, textMax, mimes };
}

describe("연구 도우미 첨부 한도: 화면 = 파일 서버 = DB", () => {
  it("화면이 받는 MIME은 DB가 받는 목록과 같다", () => {
    const db = database();
    expect(db.mimes.length).toBeGreaterThan(0);
    expect([...ASSISTANT_ATTACHMENT_MIME_TYPES].sort()).toEqual(
      [...db.mimes].sort(),
    );
  });

  it("화면이 받는 MIME·확장자는 파일 서버(research-private)가 모두 받는다", () => {
    const w = worker();
    expect(w.mimes.length).toBeGreaterThan(0);
    for (const mime of ASSISTANT_ATTACHMENT_MIME_TYPES)
      expect(w.mimes).toContain(mime);
    for (const ext of ASSISTANT_ATTACHMENT_EXTENSIONS)
      expect(w.extensions).toContain(ext);
  });

  it("본문 글자 수 한도는 DB 한도와 같다", () => {
    expect(ATTACHMENT_TEXT_MAX).toBe(database().textMax);
  });

  it("AI 문서 읽기(extract_document) 결과 한도도 DB 한도와 같다", () => {
    const validation = readFileSync(
      resolve(root, "supabase/functions/ai-assist/validation.ts"),
      "utf8",
    );
    const cap = Number(
      /export const EXTRACT_DOCUMENT_TEXT_MAX = (\d+);/.exec(validation)?.[1] ??
        NaN,
    );
    expect(cap).toBe(database().textMax);
    expect(cap).toBe(ATTACHMENT_TEXT_MAX);
    const server = readFileSync(
      resolve(root, "supabase/functions/ai-assist/index.ts"),
      "utf8",
    );
    // extract_document 답은 이 상수로만 검사한다(번역 한도 90000을 함께 쓰지 않는다).
    expect(server).toMatch(
      /input\.mode === "extract_document"\s*\?\s*normalizeAnswer\(candidateData, EXTRACT_DOCUMENT_TEXT_MAX\)/,
    );
    expect(server).not.toMatch(
      /"extract_document" \|\| input\.mode === "translate_paper"/,
    );
  });

  it("저장 전 본문 검사: 한도까지는 그대로, 넘으면 자르지 않고 나눠 첨부하라고 알린다", () => {
    const max = "가".repeat(ATTACHMENT_TEXT_MAX);
    expect(assertAttachmentText(max)).toBe(max);
    expect(() => assertAttachmentText(`${max}가`)).toThrow(
      "80,000자 이하로 나눠서",
    );
  });

  it("연구 도우미 첨부: 한도 초과 PDF는 AI 읽기로 넘기지 않고, AI가 읽은 본문도 저장 전에 검사한다", () => {
    const page = readFileSync(
      resolve(root, "src/pages/ResearchAssistant.tsx"),
      "utf8",
    );
    expect(page).toMatch(/mode === "connected" && canReadWithAI\(pdfError\)/);
    expect(page).toContain("text: assertAttachmentText(aiText)");
  });

  it("이미지는 서버가 받지 않으므로 화면에서도 고를 수 없다", () => {
    expect(attachmentMime("png")).toBeUndefined();
    expect(attachmentMime("jpg")).toBeUndefined();
    expect(Object.keys(ASSISTANT_ACCEPT).some((m) => m.startsWith("image/"))).toBe(
      false,
    );
    expect(ASSISTANT_ACCEPT).toEqual(assistantAccept());
  });

  it("연구 도우미 화면은 공용 값만 쓰고 예전 한도를 다시 적지 않는다", () => {
    const page = readFileSync(
      resolve(root, "src/pages/ResearchAssistant.tsx"),
      "utf8",
    );
    expect(page).toContain("ATTACHMENT_TEXT_MAX");
    expect(page).not.toMatch(/120000|image\/png|image\/jpeg|image\/webp/);
    const pdf = readFileSync(resolve(root, "src/lib/pdf-text.ts"), "utf8");
    expect(pdf).not.toContain("48000");
  });
});
