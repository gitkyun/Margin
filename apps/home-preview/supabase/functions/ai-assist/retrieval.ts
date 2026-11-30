import { embeddingUrl } from "./models.ts";
import type { OverflowChunk, WorkspaceContext } from "./workspace.ts";

export const EMBEDDING_MODEL = "gemini-embedding-2";
export const EMBEDDING_DIMS = 768;
export const EMBEDDING_PRICE_PER_M = 0.2;
const MAX_CANDIDATES = 24;
const CONCURRENCY = 6;
const EMBED_TIMEOUT_MS = 8000;

function termsOf(text: string): Set<string> {
  const cleaned = text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ");
  const tokens = cleaned.split(/\s+/).filter((w) => w.length >= 2);
  const out = new Set<string>(tokens);
  for (const token of tokens) {
    if (token.length >= 3) {
      for (let i = 0; i <= token.length - 2; i++) {
        out.add(token.slice(i, i + 2));
      }
    }
  }
  return out;
}

export function lexicalScore(queryTerms: Set<string>, text: string): number {
  if (!queryTerms.size || !text.trim()) return 0;
  const docTerms = termsOf(text);
  if (!docTerms.size) return 0;
  let hits = 0;
  for (const term of queryTerms) {
    if (docTerms.has(term)) hits++;
  }
  return hits / Math.sqrt(queryTerms.size * Math.max(1, docTerms.size));
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? dot / denom : 0;
}

async function embedOne(
  text: string,
  options: {
    provider: string;
    projectId: string;
    apiKey: string;
    signal: AbortSignal;
  },
): Promise<{ values: number[]; tokens: number } | null> {
  const url = embeddingUrl(
    options.provider,
    EMBEDDING_MODEL,
    options.projectId,
  );
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), EMBED_TIMEOUT_MS);
  const onParentAbort = () => controller.abort();
  options.signal.addEventListener("abort", onParentAbort, { once: true });
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": options.apiKey,
      },
      signal: controller.signal,
      body: JSON.stringify({
        content: { parts: [{ text: text.slice(0, 8000) }] },
        output_dimensionality: EMBEDDING_DIMS,
      }),
    });
    if (!response.ok) return null;
    const data = await response.json().catch(() => null);
    const values = data?.embedding?.values;
    if (!Array.isArray(values) || !values.length) return null;
    const tokenCount = data?.embedding?.statistics?.token_count;
    return {
      values: values as number[],
      tokens:
        typeof tokenCount === "number" && Number.isFinite(tokenCount)
          ? tokenCount
          : Math.ceil(text.length / 4),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    options.signal.removeEventListener("abort", onParentAbort);
  }
}

async function mapLimited<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;
  const worker = async () => {
    while (cursor < items.length) {
      const index = cursor++;
      results[index] = await fn(items[index]);
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, worker),
  );
  return results;
}

export async function retrieveRelevantPassages(options: {
  query: string;
  chunks: OverflowChunk[];
  maxChars: number;
  provider: string;
  projectId: string;
  apiKey: string;
  signal: AbortSignal;
}): Promise<{ passages: WorkspaceContext[]; tokens: number }> {
  const { query, chunks, maxChars, provider, projectId, apiKey, signal } =
    options;
  if (!query.trim() || !chunks.length || maxChars <= 200) {
    return { passages: [], tokens: 0 };
  }
  const queryTerms = termsOf(query);
  const preScored = chunks
    .map((chunk, index) => ({
      chunk,
      index,
      lexical: lexicalScore(queryTerms, `${chunk.title}\n${chunk.text}`),
    }))
    .sort((a, b) => b.lexical - a.lexical || a.index - b.index)
    .slice(0, MAX_CANDIDATES);

  let tokens = 0;
  const queryVec = await embedOne(query, {
    provider,
    projectId,
    apiKey,
    signal,
  });
  let ranked = preScored.map((item) => ({
    ...item,
    score: item.lexical,
  }));

  if (queryVec) {
    tokens += queryVec.tokens;
    const chunkVecs = await mapLimited(preScored, CONCURRENCY, (item) =>
      embedOne(`${item.chunk.title}\n${item.chunk.text}`, {
        provider,
        projectId,
        apiKey,
        signal,
      }),
    );
    ranked = preScored
      .map((item, idx) => {
        const vec = chunkVecs[idx];
        if (vec) tokens += vec.tokens;
        const sim = vec ? cosineSimilarity(queryVec.values, vec.values) : 0;
        return {
          ...item,
          score: vec ? 0.85 * sim + 0.15 * item.lexical : item.lexical,
        };
      })
      .sort((a, b) => b.score - a.score || a.index - b.index);
  }

  let left = maxChars;
  const passages: WorkspaceContext[] = [];
  for (const item of ranked) {
    if (item.score <= 0 && passages.length > 0) break;
    const context: WorkspaceContext = {
      id: item.chunk.id,
      kind: item.chunk.kind,
      title: `${item.chunk.title} (관련 발췌)`,
      text: item.chunk.text,
    };
    const size = context.title.length + context.text.length + 16;
    if (size > left) continue;
    passages.push(context);
    left -= size;
  }
  return { passages, tokens };
}
