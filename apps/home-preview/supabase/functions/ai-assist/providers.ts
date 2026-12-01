import { readGrounding, type WebGrounding } from "./grounding.ts";
import type { ModelDefinition } from "./models.ts";
import { generationUrl } from "./models.ts";
export interface TokenUsage {
  searchQueries?: number;
  input: number;
  output: number;
  cached: number;
  cacheWrite: number;
  reasoning: number;
  known: boolean;
}
export interface ProviderResult {
  grounding?: WebGrounding;
  response: Response;
  text: string;
  usage: TokenUsage;
  /** 제공사가 생성을 멈춘 이유(STOP, MAX_TOKENS 등). 응답이 없으면 비어 있습니다. */
  finishReason?: string;
}
export interface InlineMediaPart {
  mimeType: string;
  data: string;
}
export interface TranscribeOptions {
  model: ModelDefinition;
  inlineParts: InlineMediaPart[];
  useConfig?: boolean;
  signal: AbortSignal;
  apiKey: string;
  projectId: string;
  provider: string;
}
interface RequestOptions {
  webSearch?: boolean;
  model: ModelDefinition;
  system: string;
  prompt: string;
  inlineParts?: InlineMediaPart[];
  schema: unknown;
  thinking?: string;
  maxOutput: number;
  signal: AbortSignal;
  apiKey: string;
  projectId: string;
  provider: string;
}
export async function generate(
  options: RequestOptions,
): Promise<ProviderResult> {
  const {
    webSearch = false,
    model,
    system,
    prompt,
    inlineParts,
    schema,
    thinking,
    maxOutput,
    signal,
    apiKey,
    projectId,
    provider,
  } = options;
  const headers = {
    "Content-Type": "application/json",
    "x-goog-api-key": apiKey,
  };
  const url = generationUrl(provider, model.id, projectId);
  const parts: Array<
    { text: string } | { inlineData: { mimeType: string; data: string } }
  > = [
    ...(inlineParts ?? []).map((part) => ({
      inlineData: { mimeType: part.mimeType, data: part.data },
    })),
    { text: prompt },
  ];
  const body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts }],
    ...(webSearch ? { tools: [{ googleSearch: {} }] } : {}),
    generationConfig: {
      ...(thinking
        ? { thinkingConfig: { thinkingLevel: thinking.toUpperCase() } }
        : {}),
      ...(!webSearch
        ? { responseMimeType: "application/json", responseSchema: schema }
        : {}),
      maxOutputTokens: maxOutput,
    },
  };
  const response = await fetch(url, {
    method: "POST",
    headers,
    signal,
    body: JSON.stringify(body),
  });
  if (!response.ok)
    return {
      response,
      text: "",
      usage: {
        input: 0,
        output: 0,
        cached: 0,
        cacheWrite: 0,
        reasoning: 0,
        known: false,
      },
    };
  const data = await response.json();
  const n = (value: unknown) =>
    typeof value === "number" && Number.isFinite(value) && value >= 0
      ? value
      : 0;
  const u = data.usageMetadata;
  // 생성한 토큰 전체(답변+생각)는 총합에서 요청 입력과 도구 결과 입력을 뺀 값입니다.
  // Google 검색 결과 입력은 별도 토큰 청구 대상이 아니며 검색어 요금으로 정산합니다. 제공사 경로마다 답변 수에
  // 생각 토큰이 들어 있는지가 달라질 수 있어, 총합이 있으면 그 값을 쓰고 없을 때만 더합니다.
  const generated =
    typeof u?.totalTokenCount === "number" &&
    typeof u?.promptTokenCount === "number"
      ? Math.max(
          n(u.candidatesTokenCount),
          n(u.totalTokenCount) -
            n(u.promptTokenCount) -
            n(u.toolUsePromptTokenCount),
        )
      : n(u?.candidatesTokenCount) + n(u?.thoughtsTokenCount);
  const grounded = readGrounding(data.candidates?.[0]);
  const finishReason = data.candidates?.[0]?.finishReason;
  return {
    response,
    text: grounded.text,
    ...(typeof finishReason === "string" ? { finishReason } : {}),
    ...(webSearch ? { grounding: grounded.grounding } : {}),
    usage: {
      ...(webSearch && grounded.searchQueries !== undefined
        ? { searchQueries: grounded.searchQueries }
        : {}),
      input: n(u?.promptTokenCount),
      cached: n(u?.cachedContentTokenCount),
      output: generated,
      reasoning: n(u?.thoughtsTokenCount),
      cacheWrite: 0,
      known:
        (!webSearch || grounded.searchQueries !== undefined) &&
        !!u &&
        typeof u.promptTokenCount === "number" &&
        typeof u.candidatesTokenCount === "number",
    },
  };
}

function parseOffsetSeconds(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
    return value;
  }
  if (typeof value === "string") {
    const match = value.trim().match(/^(\d+(?:\.\d+)?)s?$/i);
    if (match) return Number(match[1]);
  }
  if (value && typeof value === "object") {
    const obj = value as { seconds?: unknown; nanos?: unknown };
    const sec = Number(obj.seconds ?? 0);
    const nanos = Number(obj.nanos ?? 0);
    if (Number.isFinite(sec) && sec >= 0) {
      return sec + (Number.isFinite(nanos) ? nanos / 1e9 : 0);
    }
  }
  return null;
}

function formatTimestamp(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) return "";
  const total = Math.floor(seconds);
  const hours = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function formatSpeaker(
  raw: unknown,
  seen: Map<string, number>,
): string {
  if (typeof raw !== "string" && typeof raw !== "number") return "";
  const key = String(raw).trim();
  if (!key) return "";
  if (/^(?:spk[_-]?|speaker[ _-]?|s)?\d+$/i.test(key)) {
    let idx = seen.get(key);
    if (idx === undefined) {
      idx = seen.size + 1;
      seen.set(key, idx);
    }
    return `화자 ${idx}`;
  }
  return key.slice(0, 40);
}

interface TranscriptSegmentDraft {
  timestamp: string;
  speaker: string;
  text: string;
}

function extractTranscribeSegments(data: unknown): TranscriptSegmentDraft[] {
  const candidates = (data as { candidates?: unknown[] })?.candidates;
  const parts = (
    candidates?.[0] as { content?: { parts?: Record<string, unknown>[] } }
  )?.content?.parts;
  if (!Array.isArray(parts) || !parts.length) return [];

  const seenSpeakers = new Map<string, number>();
  const structured: TranscriptSegmentDraft[] = [];
  const textChunks: string[] = [];

  for (const part of parts) {
    if (!part || typeof part !== "object") continue;
    const at = part.audioTranscription as Record<string, unknown> | undefined;
    if (at && typeof at === "object") {
      const words = Array.isArray(at.words)
        ? (at.words as Record<string, unknown>[])
        : [];
      const text = typeof at.text === "string" ? at.text.trim() : "";
      const speaker = formatSpeaker(
        at.speakerLabel ?? at.speakerTag ?? words[0]?.speakerLabel ?? words[0]?.speakerTag,
        seenSpeakers,
      );
      const startSec = parseOffsetSeconds(
        at.startOffset ?? at.startTime ?? words[0]?.startOffset ?? words[0]?.startTime,
      );
      if (text) {
        structured.push({
          timestamp: formatTimestamp(startSec),
          speaker,
          text,
        });
      } else if (words.length) {
        let curSpeaker = "";
        let curTimestamp = "";
        let curWords: string[] = [];
        const flush = () => {
          const joined = curWords.join(" ").trim();
          if (joined) {
            structured.push({
              timestamp: curTimestamp,
              speaker: curSpeaker,
              text: joined,
            });
          }
          curWords = [];
        };
        for (const w of words) {
          const wordText = typeof w.word === "string" ? w.word.trim() : "";
          if (!wordText) continue;
          const spk = formatSpeaker(
            w.speakerLabel ?? w.speakerTag,
            seenSpeakers,
          );
          const ts = formatTimestamp(
            parseOffsetSeconds(w.startOffset ?? w.startTime),
          );
          if (curWords.length && spk && curSpeaker && spk !== curSpeaker) {
            flush();
          }
          if (!curWords.length) {
            curSpeaker = spk;
            curTimestamp = ts;
          }
          curWords.push(wordText);
        }
        flush();
      }
      continue;
    }
    if (typeof part.text === "string" && part.text.trim()) {
      textChunks.push(part.text.trim());
    }
  }

  if (structured.length) return structured;
  const combined = textChunks.join("\n").trim();
  if (!combined) return [];
  try {
    const parsed = JSON.parse(combined) as { segments?: unknown[] };
    if (Array.isArray(parsed?.segments) && parsed.segments.length) {
      return parsed.segments
        .filter((s): s is Record<string, unknown> => !!s && typeof s === "object")
        .map((s) => ({
          timestamp: typeof s.timestamp === "string" ? s.timestamp.trim() : "",
          speaker: typeof s.speaker === "string" ? s.speaker.trim() : "",
          text: typeof s.text === "string" ? s.text.trim() : "",
        }))
        .filter((s) => Boolean(s.text));
    }
  } catch {
    /* plain text output from audio transcription model */
  }
  return combined
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const m = line.match(
        /^(?:\[(\d{1,2}:\d{2}(?::\d{2})?)\]\s*)?(?:([^:\[\]]{1,30}):\s+)?(.+)$/,
      );
      if (m && (m[1] || m[2])) {
        return {
          timestamp: m[1] ?? "",
          speaker: m[2] ? formatSpeaker(m[2], seenSpeakers) : "",
          text: m[3].trim(),
        };
      }
      return { timestamp: "", speaker: "", text: line };
    })
    .filter((s) => Boolean(s.text));
}

export async function transcribeAudio(
  options: TranscribeOptions,
): Promise<ProviderResult> {
  const {
    model,
    inlineParts,
    useConfig = true,
    signal,
    apiKey,
    projectId,
    provider,
  } = options;
  const headers = {
    "Content-Type": "application/json",
    "x-goog-api-key": apiKey,
  };
  const url = generationUrl(provider, model.id, projectId);
  const body: Record<string, unknown> = {
    contents: [
      {
        role: "user",
        parts: inlineParts.map((part) => ({
          inlineData: { mimeType: part.mimeType, data: part.data },
        })),
      },
    ],
  };
  if (useConfig) {
    body.generationConfig = {
      audioTranscriptionConfig: {
        languageCodes: ["ko-KR", "en-US"],
        mode: "VERBATIM",
        diarization: true,
        wordTimestamp: true,
      },
    };
  }
  const response = await fetch(url, {
    method: "POST",
    headers,
    signal,
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    return {
      response,
      text: "",
      usage: {
        input: 0,
        output: 0,
        cached: 0,
        cacheWrite: 0,
        reasoning: 0,
        known: false,
      },
    };
  }
  const data = await response.json();
  const n = (value: unknown) =>
    typeof value === "number" && Number.isFinite(value) && value >= 0
      ? value
      : 0;
  const u = data.usageMetadata;
  const generated =
    typeof u?.totalTokenCount === "number" &&
    typeof u?.promptTokenCount === "number"
      ? Math.max(
          n(u.candidatesTokenCount),
          n(u.totalTokenCount) -
            n(u.promptTokenCount) -
            n(u.toolUsePromptTokenCount),
        )
      : n(u?.candidatesTokenCount) + n(u?.thoughtsTokenCount);
  const segments = extractTranscribeSegments(data);
  const finishReason = data.candidates?.[0]?.finishReason;
  return {
    response,
    text: segments.length ? JSON.stringify({ segments }) : "",
    ...(typeof finishReason === "string" ? { finishReason } : {}),
    usage: {
      input: n(u?.promptTokenCount),
      cached: n(u?.cachedContentTokenCount),
      output: generated,
      reasoning: n(u?.thoughtsTokenCount),
      cacheWrite: 0,
      known:
        !!u &&
        typeof u.promptTokenCount === "number" &&
        (typeof u.candidatesTokenCount === "number" ||
          typeof u.totalTokenCount === "number"),
    },
  };
}

export function usageCredits(
  model: ModelDefinition,
  usage: TokenUsage,
): number {
  if (
    !usage.known ||
    model.inputPrice === undefined ||
    model.outputPrice === undefined
  )
    throw new Error("USAGE_UNCONFIRMED");
  const fresh = Math.max(0, usage.input - usage.cached - usage.cacheWrite);
  // 토큰 × (백만 토큰당 USD) = 마이크로달러. 1크레딧 = 1000마이크로달러이므로
  // 크레딧을 소수 셋째 자리에서 올림하면 마이크로달러를 정수로 올림한 뒤 1000으로 나눈 값입니다.
  return (
    Math.ceil(
      fresh * model.inputPrice +
        usage.cached * (model.cachedInputPrice ?? model.inputPrice) +
        usage.cacheWrite * model.inputPrice * 1.25 +
        usage.output * model.outputPrice +
        (usage.searchQueries ?? 0) * GOOGLE_SEARCH_QUERY_CREDITS * 1000,
    ) / 1000
  );
}
export function reserveCredits(
  model: ModelDefinition,
  system: string,
  prompt: string,
  schema: unknown,
  maxOutput: number,
  webSearch = false,
  extraInputTokens = 0,
): number {
  // UTF-8 bytes conservatively bound text tokens; include schema and request framing.
  const input =
    new TextEncoder().encode(system + prompt + JSON.stringify(schema)).length +
    2048 +
    Math.max(0, extraInputTokens);
  return (
    Math.ceil(input * model.inputPrice! + maxOutput * model.outputPrice!) /
      1000 +
    (webSearch ? GOOGLE_SEARCH_QUERY_CREDITS * WEB_SEARCH_RESERVE_QUERIES : 0)
  );
}

// Published $14/1,000 queries, 1 credit = $0.001; project free quota/discounts excluded.
// https://cloud.google.com/model-garden/pricing (checked 2026-11-16)
export const GOOGLE_SEARCH_QUERY_CREDITS = 14;
// Reservation headroom, not a provider-enforced query cap. Actual reported queries settle afterward.
export const WEB_SEARCH_RESERVE_QUERIES = 16;
