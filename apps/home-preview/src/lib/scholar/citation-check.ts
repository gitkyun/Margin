import { readCitationStyle } from "../research-profile";
import { textHash } from "../recording-marks";
import {
  citationYear,
  compareBibFields,
  displayName,
  extractDoi,
  familyName,
  findInTextCitations,
  matchCitationsToReferences,
  normalizeDoi,
  type CslItem,
  type CslName,
  type ResolvedWork,
} from ".";
import { requestScholar, ScholarRequestError } from "./client";

const heading =
  /^(?:#{1,6}\s*)?(?:\d+[.)]?\s+)?(?:참고\s*문헌|인용\s*문헌|references|bibliography|works cited)\s*[:：]?$/iu;
const numbering = /^\s*(?:\[(\d+)\]|(\d+)[.)])\s*/u;
const yearToken = /\b((?:1[5-9]|20|21)\d{2})[a-z]?\b/iu;
const apaYear =
  /\(\s*(?:((?:1[5-9]|20|21)\d{2})[a-z]?(?:[,년][^)]*)?|n\.d\.|연도 미상)\s*\)\s*\.?/iu;
const nonPaper =
  /\[(?:computer software|software|data\s*set|web\s*page|website|소프트웨어|데이터\s*셋|웹\s*페이지|웹\s*사이트)\]/iu;
const quotedTitle = /["“「『]([^"”」』]+)["”」』]/u;

export interface ReferenceEntry {
  text: string;
  hash: string;
  number?: number;
  item: CslItem;
  excluded: boolean;
}

const normalizeReference = (text: string) =>
  text.normalize("NFC").trim().replace(/\s+/gu, " ");

export const referenceHash = (text: string) =>
  textHash(normalizeReference(text));

function names(text: string): CslName[] {
  const cleaned = text.trim().replace(/[,;\s]+$/u, "");
  if (!cleaned) return [];
  // APA 적치(성, 이니셜) 뒤의 저자 구분 쉼표와 일반 저자 목록을 함께 처리합니다.
  return cleaned
    .replace(/(,\s*(?:\p{Lu}\.\s*)+),\s*/gu, "$1 & ")
    .split(/\s*(?:,?\s+(?:and|&)\s+|\s*&\s*|;)\s*/iu)
    .flatMap((value) =>
      /^(?:\p{Lu}\.\s*)+/u.test(value.trim()) ? value.split(",") : [value],
    )
    .map((value) => value.trim())
    .filter(Boolean)
    .map((value) => {
      const inverted = /^([^,]+),\s*(.+)$/u.exec(value);
      if (inverted) return { family: inverted[1], given: inverted[2] };
      const natural = /^((?:\p{Lu}\.\s*)+)\s*(.+)$/u.exec(value);
      if (natural) return { family: natural[2], given: natural[1].trim() };
      const western = /^(.+)\s+([\p{L}\p{M}’'-]+)\.?$/u.exec(value);
      if (western && /^[\p{Script=Latin}]/u.test(value))
        return { family: western[2], given: western[1] };
      return { family: value.replace(/\.$/u, "") };
    });
}

function entryFromText(text: string): ReferenceEntry {
  const label = numbering.exec(text);
  const body = text.replace(numbering, "").replace(/\s+/gu, " ");
  const doi = extractDoi(body);
  const metadata = body
    .replace(/(?:doi\s*:\s*)?(?:https?:\/\/\S+|10\.\d{4,}\/\S+)/giu, "")
    .replace(nonPaper, "")
    .trim();
  const quoted = quotedTitle.exec(metadata);
  const date = apaYear.exec(metadata);
  const chicago = /\.\s*((?:1[5-9]|20|21)\d{2})[a-z]?\.\s+/iu.exec(metadata);
  const boundary = date ?? chicago;
  const year = boundary
    ? boundary[1]
    : yearToken.exec(
        quoted ? metadata.slice(quoted.index + quoted[0].length) : metadata,
      )?.[1];
  const authorText = quoted
    ? metadata
        .slice(0, quoted.index)
        .replace(/\.\s*(?:1[5-9]|20|21)\d{2}[a-z]?\.\s*$/iu, "")
    : boundary
      ? metadata.slice(0, boundary.index)
      : "";
  const afterAuthor = boundary
    ? metadata.slice(boundary.index + boundary[0].length).trim()
    : "";
  const title = quoted?.[1] ?? afterAuthor.split(/\.\s+(?=\S)/u)[0];
  const publication = quoted
    ? metadata.slice(quoted.index + quoted[0].length).replace(/^[.,\s]+/u, "")
    : afterAuthor.slice(title.length).replace(/^[.,\s]+/u, "");
  const pages = /\b(?:pp?\.\s*)?(\d+\s*[-–—]\s*\d+)/iu.exec(publication);
  const journalWithVolume = /^(.+?),\s*(?:vol\.\s*)?\d+(?:\b|\()/iu.exec(
    publication,
  )?.[1];
  const bareJournal =
    date && !quoted && !pages && /^\p{L}[^,]*$/u.test(publication)
      ? publication
      : undefined;
  const journal = journalWithVolume ?? bareJournal;
  const explicitType = nonPaper.test(body);
  const web =
    !doi &&
    /https?:\/\//iu.test(body) &&
    !journal &&
    !pages &&
    /\b(?:retrieved|accessed|website)\b|검색일|접속일/iu.test(body);
  return {
    text,
    hash: referenceHash(text),
    number: label ? Number(label[1] ?? label[2]) : undefined,
    excluded: explicitType || web,
    item: {
      title: title.trim().replace(/[.,;\s]+$/u, "") || undefined,
      author: names(authorText),
      issued: year ? { "date-parts": [[Number(year)]] } : undefined,
      "container-title": journal,
      page: pages?.[1],
      DOI: doi,
    },
  };
}

function startsReference(line: string) {
  if (numbering.test(line)) return true;
  if (/^\s/u.test(line)) return false;
  const start =
    apaYear.exec(line) ??
    /\.\s*(?:1[5-9]|20|21)\d{2}[a-z]?\.\s/u.exec(line) ??
    quotedTitle.exec(line);
  return (
    !!start &&
    start.index > 0 &&
    start.index < 160 &&
    /^[\p{L}\p{M}][^:!?]{0,158}$/u.test(line.slice(0, start.index).trim())
  );
}

/** 본문 인용이 들어 있는 문장(마침표·물음표·느낌표·줄바꿈 기준)을 꺼냅니다. */
export function citationSentence(body: string, start: number, end: number) {
  const before = body.slice(0, start);
  const boundary = /(?:[.!?。？！](?=\s)|\n)/gu;
  let from = 0;
  for (const match of before.matchAll(boundary))
    from = match.index + match[0].length;
  const after = body.slice(end);
  const stop = /[.!?。？！](?=\s|$)|\n/u.exec(after);
  const to = end + (stop ? stop.index + (stop[0] === "\n" ? 0 : 1) : after.length);
  const raw = body.slice(from, to);
  const lead = raw.length - raw.trimStart().length;
  return {
    text: raw.trim(),
    start: from + lead,
    end: from + lead + raw.trim().length,
  };
}

export function readManuscript(text: string, citationStyle?: string) {
  const lines = text.split(/\r?\n/u);
  let headingAt = lines.length - 1;
  while (headingAt >= 0 && !heading.test(lines[headingAt].trim())) headingAt--;
  const groups: string[] = [];
  let previous = "";
  for (const line of lines.slice(
    headingAt < 0 ? lines.length : headingAt + 1,
  )) {
    const clean = line.trim();
    if (clean) {
      if (
        !groups.length ||
        startsReference(line) ||
        (!previous && !/^\s/u.test(line) && !/^https?:\/\//iu.test(clean))
      ) {
        groups.push(clean);
      } else {
        groups[groups.length - 1] += "\n" + clean;
      }
    }
    previous = clean;
  }
  const references = groups.map(entryFromText);
  const body = headingAt < 0 ? text : lines.slice(0, headingAt).join("\n");
  const style = readCitationStyle(citationStyle);
  const citations = (
    style
      ? findInTextCitations(body, style)
      : [
          ...findInTextCitations(body, "chicago"),
          ...findInTextCitations(body, "numeric"),
        ]
  ).sort((a, b) => a.start - b.start);
  const items = references.map(({ item }) => item);
  const numeric: CslItem[] = [];
  references.forEach(({ item, number }, index) => {
    const label = number ?? index + 1;
    // 번호를 배열 위치로 해석하는 기존 짝짓기 함수에 목록의 표기 번호를 넘깁니다.
    if (Number.isSafeInteger(label) && label > 0 && label <= 100_000)
      numeric[label - 1] = item;
  });
  const authorMatches = matchCitationsToReferences(
    citations.filter((citation) => citation.kind === "author-year"),
    items,
  );
  const numberMatches = matchCitationsToReferences(
    citations.filter((citation) => citation.kind === "number"),
    numeric,
  );
  const allMatches = [...authorMatches.matches, ...numberMatches.matches];
  const cited = new Set(allMatches.map(({ reference }) => reference));
  // 목록 항목마다 그 항목을 인용한 본문 문장(같은 문장은 한 번)
  const claims = references.map(() => [] as ReturnType<typeof citationSentence>[]);
  for (const { citation, reference } of allMatches.sort(
    (a, b) => a.citation.start - b.citation.start,
  )) {
    const index = items.indexOf(reference);
    if (index < 0) continue;
    const sentence = citationSentence(body, citation.start, citation.end);
    if (sentence.text && !claims[index].some((c) => c.start === sentence.start))
      claims[index].push(sentence);
  }
  return {
    body,
    hasHeading: headingAt >= 0,
    sectionOffset:
      headingAt < 0
        ? text.length
        : lines.slice(0, headingAt + 1).join("\n").length + 1,
    references,
    citations,
    unmatchedCitations: [
      ...authorMatches.unmatchedCitations,
      ...numberMatches.unmatchedCitations,
    ].sort((a, b) => a.start - b.start),
    uncitedReferences: references.filter(({ item }) => !cited.has(item)),
    claims,
  };
}

export type BibVerdict =
  "match" | "mismatch" | "not-found" | "excluded" | "unverified";
type BibField = keyof ReturnType<typeof compareBibFields>;
export interface BibCheck {
  verdict: BibVerdict;
  fields: { field: BibField; entered: string; found: string; status?: "variant" }[];
  source?: ResolvedWork["source"];
  reason?: string;
  doi?: string;
}

function fieldValues(item: CslItem): Record<BibField, string> {
  return {
    title: item.title ?? "",
    authors: item.author?.map(displayName).join(", ") ?? "",
    year: String(citationYear(item) ?? ""),
    journal: item["container-title"] ?? "",
    pages: item.page ?? "",
    doi: item.DOI ?? "",
  };
}

export function compareReference(
  entered: CslItem,
  found: CslItem,
  source: ResolvedWork["source"],
): BibCheck {
  const comparison = compareBibFields(entered, found);
  const left = fieldValues(entered);
  const right = fieldValues(found);
  const fields = (Object.keys(comparison) as BibField[])
    .filter((field) => comparison[field] === "mismatch")
    .map((field) => ({ field, entered: left[field], found: right[field] }));
  const journalVariant = comparison.journal === "variant"
    ? [{ field: "journal", entered: left.journal, found: right.journal, status: "variant" } as const]
    : [];
  return {
    verdict: fields.length ? "mismatch" : "match",
    fields: [...fields, ...journalVariant],
    source,
    doi: normalizeDoi(found.DOI ?? ""),
  };
}

export function summarizeChecks(results: readonly BibCheck[]) {
  const counts: Record<BibVerdict, number> = {
    match: 0,
    mismatch: 0,
    "not-found": 0,
    excluded: 0,
    unverified: 0,
  };
  for (const result of results) counts[result.verdict]++;
  return counts;
}

export function isCurrentCheck(
  check: { entryHash: string; entryText: string },
  entries: readonly ReferenceEntry[],
) {
  const key = normalizeReference(check.entryText);
  return entries.some(
    (entry) =>
      entry.hash === check.entryHash && normalizeReference(entry.text) === key,
  );
}

async function checkReference(
  entry: ReferenceEntry,
  mode: "preview" | "connected",
  signal: AbortSignal,
): Promise<BibCheck> {
  if (entry.excluded) return { verdict: "excluded", fields: [] };
  const item = entry.item;
  try {
    if (item.DOI) {
      const { work } = await requestScholar(
        mode,
        { action: "resolve", input: item.DOI },
        signal,
      );
      if (["dataset", "software", "webpage"].includes(work.cslJson.type ?? ""))
        return {
          verdict: "excluded",
          fields: [],
          source: work.source,
          doi: work.doi,
        };
      return compareReference(
        item,
        { ...work.cslJson, DOI: work.cslJson.DOI ?? work.doi },
        work.source,
      );
    }
    if (!item.title || item.title.length > 500)
      return { verdict: "unverified", fields: [], reason: "title" };
    const author = familyName(item.author?.[0]);
    const { candidates } = await requestScholar(
      mode,
      {
        action: "match",
        title: item.title,
        authorFamily: author && author.length <= 100 ? author : undefined,
        year: citationYear(item),
      },
      signal,
    );
    const ranked = candidates
      .filter(({ matches }) => matches.title === true)
      .map(({ cslJson, matches, source }) => ({
        cslJson,
        source,
        score: (matches.firstAuthor ? 2 : 0) + (matches.year ? 1 : 0),
      }))
      .sort((a, b) => b.score - a.score);
    if (!ranked.length) return { verdict: "not-found", fields: [] };
    if (ranked[1]?.score === ranked[0].score)
      return {
        verdict: "unverified",
        fields: [],
        reason: "ambiguous",
      };
    const { cslJson: found, source } = ranked[0];
    if (["dataset", "software", "webpage"].includes(found.type ?? ""))
      return {
        verdict: "excluded",
        fields: [],
        source,
        doi: found.DOI,
      };
    return compareReference(item, found, source);
  } catch (error) {
    const code =
      error instanceof ScholarRequestError ? error.code : "unavailable";
    return code === "not_found"
      ? { verdict: "not-found", fields: [] }
      : { verdict: "unverified", fields: [], reason: code };
  }
}

// Separate queues keep titles sequential and permit two DOI lookups across writing tabs.
const resolveQueue = { limit: 2, active: 0, waiters: [] as (() => void)[] };
const matchQueue = { limit: 1, active: 0, waiters: [] as (() => void)[] };

export async function runCitationChecks(
  entries: readonly ReferenceEntry[],
  mode: "preview" | "connected",
  signal: AbortSignal,
  onResult: (
    entry: ReferenceEntry,
    result: BibCheck,
    index: number,
  ) => Promise<void>,
) {
  const indexed = entries.map((entry, index) => ({ entry, index }));
  async function worker(pending: typeof indexed, queue: typeof resolveQueue) {
    for (const { entry, index } of pending) {
      if (signal.aborted) return;
      if (queue.active >= queue.limit)
        await new Promise<void>((resume) => queue.waiters.push(resume));
      else queue.active++;
      let result: BibCheck;
      try {
        if (signal.aborted) return;
        const requestSignal = AbortSignal.any([
          signal,
          AbortSignal.timeout(40_000),
        ]);
        result = await checkReference(entry, mode, requestSignal);
        if (requestSignal.aborted)
          result = { verdict: "unverified", fields: [], reason: "timeout" };
      } finally {
        const resume = queue.waiters.shift();
        if (resume) resume();
        else queue.active--;
      }
      if (signal.aborted) return;
      await onResult(entry, result, index);
    }
  }
  const dois = indexed.filter(({ entry }) => entry.item.DOI && !entry.excluded);
  await Promise.all([
    worker(
      dois.filter((_, index) => index % 2 === 0),
      resolveQueue,
    ),
    worker(
      dois.filter((_, index) => index % 2 === 1),
      resolveQueue,
    ),
    worker(
      indexed.filter(({ entry }) => !entry.item.DOI || entry.excluded),
      matchQueue,
    ),
  ]);
}
