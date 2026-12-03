import { findInTextCitations } from ".";
import { currentLang } from "@/lib/i18n";
import { textHash } from "@/lib/recording-marks";
import { modelCatalog } from "../../../supabase/functions/ai-assist/models";
import { maxOutputFor } from "../../../supabase/functions/ai-assist/tuning";
import {
  UNCITED_LIMIT,
  UNCITED_MODEL,
  UNCITED_THINKING,
  uncitedPayload,
  uncitedPrompt,
  uncitedSchema,
  type UncitedResult,
  type UncitedSentence,
} from "../../../supabase/functions/ai-assist/uncited-shared";

export { UNCITED_LIMIT };

export interface SavedUncited extends Omit<UncitedResult, "rows"> {
  revision: number;
  rows: (UncitedResult["rows"][number] & { hash: string })[];
}

export function uncitedHash(text: string) {
  return textHash(text.normalize("NFC").replace(/\s+/gu, " ").trim());
}

const segmenter = new Intl.Segmenter(["ko", "en"], { granularity: "sentence" });

/** 원고 본문에서 인용 좌표와 겹치지 않는 문장만 고릅니다. 번호는 후보의 순서입니다. */
export function uncitedSentences(body: string) {
  const sentences: (UncitedSentence & { start: number; end: number })[] = [];
  for (const { 0: line, index: offset } of body.matchAll(/[^\r\n]+/gu)) {
    const citations = [
      ...findInTextCitations(line, "chicago"),
      ...findInTextCitations(line, "numeric"),
      // MLA의 저자·쪽 표기는 기존 저자–연도 파서 범위 밖입니다.
      ...[
        ...line.matchAll(
          /\([\p{Lu}\p{Lo}][\p{L}\p{M}’' -]+\s+\d+(?:[–-]\d+)?\)/gu,
        ),
      ].map((match) => ({
        start: match.index,
        end: match.index + match[0].length,
      })),
    ];
    const parts = [...segmenter.segment(line)];
    const cited = new Set<number>();
    for (const { start, end } of citations) {
      const first = parts.findIndex(
        (part) => part.index + part.segment.length > start,
      );
      if (first < 0) continue;
      for (let i = first; i < parts.length && parts[i].index < end; i++)
        cited.add(i);
      // 마침표 뒤에 따로 붙은 인용도 바로 앞 문장에 속할 수 있습니다.
      if (
        first > 0 &&
        (line[start] === "(" || line[start] === "[") &&
        !line.slice(parts[first].index, start).trim()
      )
        cited.add(first - 1);
    }
    parts.forEach(({ segment, index }, part) => {
      const text = segment.trim();
      if (cited.has(part) || !/[\p{L}\p{N}]/u.test(text)) return;
      const start =
        offset + index + segment.length - segment.trimStart().length;
      sentences.push({
        index: sentences.length + 1,
        text,
        start,
        end: start + text.length,
      });
    });
  }
  return sentences;
}

export function estimateUncitedCredits(sentences: readonly UncitedSentence[]) {
  const model = modelCatalog.find(({ id }) => id === UNCITED_MODEL)!;
  // 서버의 예약 한도와 같은 방식으로 입력의 UTF-8 바이트와 출력 상한을 셉니다.
  const input =
    new TextEncoder().encode(
      uncitedPrompt(currentLang()) +
        uncitedPayload(sentences) +
        JSON.stringify(uncitedSchema),
    ).length + 2048;
  const output = maxOutputFor(
    "citation_uncited",
    UNCITED_THINKING,
    model.thinking,
  );
  return Math.ceil(
    (input * model.inputPrice! + output * model.outputPrice!) / 1000,
  );
}
