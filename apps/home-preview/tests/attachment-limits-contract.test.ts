import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ASSISTANT_ATTACHMENT_EXTENSIONS,
  ASSISTANT_ATTACHMENT_MIME_TYPES,
  ATTACHMENT_TEXT_MAX,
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
