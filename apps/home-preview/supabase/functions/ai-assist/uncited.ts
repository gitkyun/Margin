import { AIError, type AIInput } from "./validation.ts";

import {
  UNCITED_LIMIT,
  UNCITED_MODEL,
  UNCITED_THINKING,
  uncitedPayload,
  type UncitedResult,
  type UncitedSentence,
  type UncitedReason,
  reasons,
} from "./uncited-shared.ts";
export { uncitedPrompt, uncitedSchema } from "./uncited-shared.ts";

interface UncitedInput extends Omit<AIInput, "mode"> {
  mode: "citation_uncited";
  sentences: UncitedSentence[];
  totalCount: number;
}

const uuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function validateUncited(input: Record<string, unknown>): UncitedInput {
  const invalid = () =>
    new AIError("INVALID_INPUT", "확인할 원고 문장을 확인해 주세요.");
  const { clientRunId, researchId, sentences, totalCount } = input;
  if (
    typeof researchId !== "string" ||
    !uuid.test(researchId) ||
    typeof clientRunId !== "string" ||
    !uuid.test(clientRunId) ||
    input.webSearch ||
    input.calendar ||
    !Array.isArray(sentences) ||
    !sentences.length
  )
    throw invalid();
  const total = totalCount ?? sentences.length;
  if (
    typeof total !== "number" ||
    !Number.isSafeInteger(total) ||
    total < sentences.length ||
    (total > sentences.length && sentences.length < UNCITED_LIMIT)
  )
    throw invalid();

  const picked: UncitedSentence[] = [];
  let previous = 0;
  for (const row of sentences.slice(0, UNCITED_LIMIT)) {
    if (
      !row ||
      !Number.isSafeInteger(row.index) ||
      row.index <= previous ||
      typeof row.text !== "string" ||
      !row.text.trim()
    )
      throw invalid();
    picked.push({ index: row.index, text: row.text });
    previous = row.index;
  }
  return {
    mode: "citation_uncited",
    researchId,
    clientRunId,
    model: UNCITED_MODEL,
    thinking: UNCITED_THINKING,
    sourceText: uncitedPayload(picked),
    sentences: picked,
    totalCount: total,
  };
}

export function normalizeUncited(
  data: unknown,
  sentences: readonly UncitedSentence[],
  totalCount: number,
): UncitedResult {
  const results = (data as { results?: unknown } | null)?.results;
  if (!Array.isArray(results))
    throw new AIError(
      "INVALID_OUTPUT",
      "인용 점검 결과를 읽지 못했어요. 다시 시도해 주세요.",
      502,
    );

  const byIndex = new Map<number, { reason: UncitedReason; note: string }>();
  const sent = new Set(sentences.map(({ index }) => index));
  for (const row of results) {
    if (
      !row ||
      !sent.has(row.index) ||
      byIndex.has(row.index) ||
      !reasons.includes(row.reason) ||
      typeof row.note !== "string"
    )
      continue;
    byIndex.set(row.index, {
      reason: row.reason,
      note: row.note.trim().slice(0, 240),
    });
  }
  return {
    scope: totalCount > sentences.length ? "partial" : "full",
    sentenceCount: sentences.length,
    totalCount,
    rows: sentences.flatMap((sentence) => {
      const judgment = byIndex.get(sentence.index);
      return judgment ? [{ ...sentence, ...judgment }] : [];
    }),
  };
}
