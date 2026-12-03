import { containsHangul, extractDoi } from ".";

export const PDF_REFERENCE_LOOKUP_LIMIT = 10;
export type PdfReferenceQuery =
  { doi: string } | { title: string; year?: number };

const section =
  /^\s*(?:(?:\d+(?:\.\d+)*\.?|[IVX]+\.)\s+)?(?:references|bibliography|참고\s*문헌)\s*[:.]?\s*$/iu;
const followingSection =
  /^(?:appendix|appendices|acknowledg(?:e)?ments|supplementary materials?|부록|감사의 글)(?:\s+[A-Z\d]+)?[.:]?$/iu;
const number = /^(?:\[\d+\]|\d+[.)])\s*/u;
const yearPattern = /\b(?:18|19|20)\d{2}\b/u;
// APA alphabetic entries commonly begin with a family name followed by initials.
const apaStart =
  /^[\p{L}][\p{L}\p{M} .’'\-]{0,60},\s*(?:[\p{Lu}]\.\s*|[\p{Lu}]\p{Ll}+[.,])/u;

export function splitPdfReferences(text: string): string[] {
  const lines = text.split(/\r?\n/u);
  let heading = lines.length - 1;
  while (heading >= 0 && !section.test(lines[heading])) heading--;
  if (heading < 0) return [];
  const entries: string[] = [];
  let entry = "";
  let blank = false;
  for (const raw of lines.slice(heading + 1)) {
    const line = raw.trim();
    if (followingSection.test(line)) break;
    if (/^\[\d+쪽\]$|^\d+$/u.test(line)) continue;
    if (!line) {
      blank = true;
      continue;
    }
    const numbered = number.test(line);
    if (
      entry &&
      (numbered ||
        (!number.test(entry) &&
          yearPattern.test(entry) &&
          (apaStart.test(line) || (blank && yearPattern.test(line)))))
    ) {
      entries.push(entry);
      entry = "";
    }
    // Preserve hyphenated words and join PDF line breaks in DOI/URL tokens.
    const joinToken =
      /[\/-]$/u.test(entry) &&
      /(?:https?:\/\/|\b10\.\d{4,}\/)[^\s]*$/iu.test(entry);
    const splitWord = /[\p{L}]-$/u.test(entry) && /^\p{Ll}/u.test(line);
    entry += (entry && !joinToken && !splitWord ? " " : "") + line;
    blank = false;
  }
  if (entry) entries.push(entry);
  return entries;
}

function getQuery(entry: string): PdfReferenceQuery | undefined {
  const doi = extractDoi(entry);
  if (doi) return { doi };
  const body = entry.replace(number, "");
  const apaYear = body.match(
    /\(\s*((?:18|19|20)\d{2})(?:[a-z]|,\s*[^)]*)?\s*\)\s*\.?\s*/u,
  );
  const quoted = body.match(/[“"]([^”"]{6,500})[”"]/u)?.[1];
  const afterYear = apaYear
    ? body.slice(apaYear.index! + apaYear[0].length)
    : "";
  const title = (quoted ?? afterYear.split(/\.\s|\shttps?:\/\//u)[0])
    ?.replace(/[.,]+$/u, "")
    .trim();
  if (!title || title.length < 6 || title.length > 500 || containsHangul(title))
    return;
  const year = apaYear?.[1] ?? body.match(yearPattern)?.[0];
  return { title, year: year ? Number(year) : undefined };
}

export function pdfReferenceQueries(text: string) {
  const entries = splitPdfReferences(text);
  const queries: PdfReferenceQuery[] = [];
  const keys = new Set<string>();
  for (const entry of entries) {
    const query = getQuery(entry);
    if (!query) continue;
    const key =
      "doi" in query ? query.doi : `${query.year}:${query.title.toLowerCase()}`;
    if (keys.has(key)) continue;
    keys.add(key);
    queries.push(query);
  }
  queries.sort(
    (first, second) => Number("doi" in second) - Number("doi" in first),
  );
  return { entries: entries.length, queries };
}
