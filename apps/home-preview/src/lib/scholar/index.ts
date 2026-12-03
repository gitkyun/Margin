export interface CslName {
  family?: string;
  given?: string;
  literal?: string;
}

export interface CslItem {
  id?: string | number;
  type?: string;
  title?: string;
  author?: CslName[];
  issued?: { "date-parts": number[][] };
  "container-title"?: string;
  volume?: string;
  issue?: string;
  page?: string;
  publisher?: string;
  DOI?: string;
  URL?: string;
}

export interface OpenAccess {
  url: string;
  license?: string | null;
  version?: string;
  source: "openalex" | "unpaywall" | "arxiv";
  /** Filename assigned to the copy downloaded through scholar. */
  acquiredFileName?: string;
}

export interface WorkMeta {
  doi?: string;
  cslJson: CslItem;
  oa?: OpenAccess;
  cacheDoi?: string;
  verifiedAt?: string;
}

export function containsHangul(value: string): boolean {
  return /\p{Script=Hangul}/u.test(value);
}

const doiPattern = /10\.\d{4,}\/[\p{L}\p{N}._;()/:+\-<>%]+/iu;

export function normalizeDoi(input: string): string | undefined {
  let value = input.trim().replace(/^doi\s*:\s*/i, "");
  if (/^https?:\/\//i.test(value)) {
    try {
      const url = new URL(value);
      if (!/^(?:dx\.)?doi\.org$/i.test(url.hostname)) return;
      value = url.pathname.slice(1);
    } catch {
      return;
    }
  }
  try {
    value = decodeURIComponent(value);
  } catch {
    return;
  }
  if (
    value.length <= 512 &&
    !value.split("/").some((segment) => segment === "." || segment === "..") &&
    /^10\.\d{4,}\/[^\s"\u0000-\u001f\u007f]+$/iu.test(value)
  ) {
    return value.toLowerCase();
  }
}

export function extractDoi(text: string): string | undefined {
  const match = text.match(doiPattern);
  if (!match) return;
  let value = match[0].replace(/[.;:>]+$/, "");
  while (
    value.endsWith(")") &&
    (value.match(/\)/g)?.length ?? 0) > (value.match(/\(/g)?.length ?? 0)
  ) {
    value = value.slice(0, -1);
  }
  return normalizeDoi(value.replace(/[.;:]+$/, ""));
}

export const citationYear = (item: CslItem) =>
  item.issued?.["date-parts"]?.[0]?.[0];
export const familyName = (name?: CslName) =>
  name?.family || name?.literal || name?.given || "";
export const normalizedText = (value = "") =>
  value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "");

function dedupeItem(work: CslItem | WorkMeta): CslItem {
  if (!("cslJson" in work)) return work;
  return { ...work.cslJson, DOI: work.doi ?? work.cslJson.DOI };
}

export function dedupeKey(work: CslItem | WorkMeta): string {
  const item = dedupeItem(work);
  const doi = normalizeDoi(item.DOI ?? "");
  if (doi) return doi;
  const title = normalizedText(item.title);
  const author = normalizedText(familyName(item.author?.[0]));
  const year = citationYear(item);
  return title && author && year !== undefined
    ? JSON.stringify([title, author, year])
    : "";
}

export function isLikelyDuplicate(
  left: CslItem | WorkMeta,
  right: CslItem | WorkMeta,
): boolean {
  const a = dedupeItem(left);
  const b = dedupeItem(right);
  const aDoi = normalizeDoi(a.DOI ?? "");
  const bDoi = normalizeDoi(b.DOI ?? "");
  if (aDoi && bDoi) return aDoi === bDoi;
  const title = normalizedText(a.title);
  const author = normalizedText(familyName(a.author?.[0]));
  const aYear = citationYear(a);
  const bYear = citationYear(b);
  return (
    !!title &&
    title === normalizedText(b.title) &&
    !!author &&
    author === normalizedText(familyName(b.author?.[0])) &&
    aYear !== undefined &&
    bYear !== undefined &&
    Math.abs(aYear - bYear) <= 1
  );
}

export type BibliographyStyle = "apa7" | "ieee" | "acm" | "chicago" | "mla";
export interface FormattedReference {
  text: string;
  parts: { text: string; italic?: true }[];
  style: BibliographyStyle;
  fallback?: "missing_doi";
}

const initials = (given = "") =>
  given
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) =>
      word
        .split("-")
        .map((part) => (part[0] ? part[0].toUpperCase() + "." : ""))
        .join("-"),
    )
    .join(" ");

export function displayName(name: CslName): string {
  if (name.literal) return name.literal;
  if (/\p{Script=Hangul}/u.test((name.family ?? "") + (name.given ?? ""))) {
    return (name.family ?? "") + (name.given ?? "");
  }
  return [name.given, name.family].filter(Boolean).join(" ");
}

const fullStop = (value: string) =>
  value && !/[.!?]$/.test(value) ? value + "." : value;
const pageRange = (page = "") => page.replace(/\s*[-–]+\s*/g, "–");
const sourceUrl = (item: CslItem) => {
  const doi = normalizeDoi(item.DOI ?? "");
  return doi
    ? `https://doi.org/${doi.split("/").map(encodeURIComponent).join("/")}`
    : item.URL;
};

function formatted(
  style: BibliographyStyle,
  parts: FormattedReference["parts"],
): FormattedReference {
  return { style, parts, text: parts.map((part) => part.text).join("") };
}

export function formatApa7(item: CslItem): FormattedReference {
  const names = (item.author ?? [])
    .map((name) =>
      name.literal || /\p{Script=Hangul}/u.test(displayName(name))
        ? displayName(name)
        : [name.family, initials(name.given)].filter(Boolean).join(", "),
    )
    .filter(Boolean);
  const authors =
    names.length > 20
      ? `${names.slice(0, 19).join(", ")}, … ${names.at(-1)}`
      : names.length > 1
        ? `${names.slice(0, -1).join(", ")}, & ${names.at(-1)}`
        : names[0];
  const year = `(${citationYear(item) ?? "n.d."}).`;
  const title = item.title ?? "";
  const parts: FormattedReference["parts"] = [];
  if (item["container-title"]) {
    const heading = authors
      ? [fullStop(authors), year, fullStop(title)]
      : [fullStop(title), year];
    parts.push({ text: heading.filter(Boolean).join(" ") + " " });
    parts.push({
      text: [item["container-title"], item.volume].filter(Boolean).join(", "),
      italic: true,
    });
    if (item.issue) parts.push({ text: `(${item.issue})` });
    if (item.page) parts.push({ text: `, ${pageRange(item.page)}` });
    parts.push({ text: "." });
  } else if (title) {
    if (authors) parts.push({ text: `${fullStop(authors)} ${year} ` });
    parts.push({ text: title, italic: true });
    if (fullStop(title) !== title) parts.push({ text: "." });
    if (!authors) parts.push({ text: ` ${year}` });
    if (item.publisher) parts.push({ text: ` ${fullStop(item.publisher)}` });
  } else {
    parts.push({
      text: [authors && fullStop(authors), year].filter(Boolean).join(" "),
    });
  }
  const url = sourceUrl(item);
  if (url) parts.push({ text: " " + url });
  return formatted("apa7", parts);
}

export function formatIeee(item: CslItem, number = 1): FormattedReference {
  const names = (item.author ?? [])
    .map((name) =>
      name.literal || /\p{Script=Hangul}/u.test(displayName(name))
        ? displayName(name)
        : [initials(name.given), name.family].filter(Boolean).join(" "),
    )
    .filter(Boolean);
  const authors =
    names.length > 6
      ? `${names[0]} et al.`
      : names.length > 1
        ? names.slice(0, -1).join(", ") +
          (names.length > 2 ? ", and " : " and ") +
          names.at(-1)
        : names[0];
  const details = [
    item.volume && `vol. ${item.volume}`,
    item.issue && `no. ${item.issue}`,
    item.page &&
      `${/[-–]/.test(item.page) ? "pp." : "p."} ${pageRange(item.page)}`,
    item.publisher && !item["container-title"] ? item.publisher : undefined,
    citationYear(item),
  ]
    .filter(Boolean)
    .join(", ");
  const parts: FormattedReference["parts"] = [{ text: `[${number}] ` }];
  if (authors)
    parts.push({
      text:
        authors +
        (item.title || item["container-title"] || details ? ", " : ""),
    });
  if (item.title) {
    if (item["container-title"])
      parts.push({
        text: `“${item.title.replace(/\.$/, "")}${/[!?]$/.test(item.title) ? "" : ","}” `,
      });
    else
      parts.push(
        { text: item.title, italic: true },
        { text: details ? ", " : "" },
      );
  }
  if (item["container-title"])
    parts.push(
      { text: item["container-title"], italic: true },
      ...(details ? [{ text: ", " }] : []),
    );
  if (details) parts.push({ text: details });
  const doi = normalizeDoi(item.DOI ?? "");
  if (doi) parts.push({ text: `, doi: ${doi}` });
  else if (item.URL) parts.push({ text: `. [Online]. Available: ${item.URL}` });
  if ((doi || !item.URL) && !/[.!?]$/.test(parts.at(-1)?.text.trim() ?? ""))
    parts.push({ text: "." });
  return formatted("ieee", parts);
}

export function toCslJson(items: readonly CslItem[]): string {
  return JSON.stringify(items, null, 2);
}

const bibTypes: Record<string, string> = {
  "article-journal": "article",
  "paper-conference": "inproceedings",
  book: "book",
  chapter: "incollection",
  thesis: "phdthesis",
  report: "techreport",
};
const risTypes: Record<string, string> = {
  "article-journal": "JOUR",
  "paper-conference": "CONF",
  book: "BOOK",
  chapter: "CHAP",
  thesis: "THES",
  report: "RPRT",
  manuscript: "UNPB",
};
const cslType = (types: Record<string, string>, type?: string) =>
  Object.keys(types).find((key) => types[key] === type) ?? "document";

const exportName = (name: CslName) =>
  name.literal ??
  [name.family, name.given].filter(Boolean).join(name.family ? ", " : "");

function parseName(raw: string): CslName {
  const name = raw.trim();
  if (name.startsWith("{") && name.endsWith("}"))
    return { literal: name.slice(1, -1) };
  const comma = name.indexOf(",");
  if (comma >= 0)
    return {
      family: name.slice(0, comma).trim(),
      given: name.slice(comma + 1).trim(),
    };
  const lastSpace = name.lastIndexOf(" ");
  if (lastSpace < 0) return { family: name };
  return { family: name.slice(lastSpace + 1), given: name.slice(0, lastSpace) };
}

const compact = (value: string) => value.replace(/\s+/g, " ").trim();
const bibEscape = (value: string) =>
  compact(value).replace(/[\\{}%&#_$]/g, "\\$&");
const bibText = (value: string) => value.replace(/\\([\\{}%&#_$])/g, "$1");

export function toBibTeX(items: readonly CslItem[]): string {
  const used = new Set<string>();
  return items
    .map((item, index) => {
      const rawKey = String(
        item.id ?? `${familyName(item.author?.[0])}${citationYear(item) ?? ""}`,
      ).replace(/[^\p{L}\p{N}:._-]/gu, "");
      const base = rawKey || `ref${index + 1}`;
      let key = base;
      for (let suffix = 2; used.has(key); suffix++) key = base + "-" + suffix;
      used.add(key);
      const fields = {
        title: item.title && bibEscape(item.title),
        author: item.author
          ?.map((name) =>
            name.literal
              ? `{${bibEscape(name.literal)}}`
              : bibEscape(exportName(name)),
          )
          .join(" and "),
        year: citationYear(item),
        [item.type === "paper-conference" || item.type === "chapter"
          ? "booktitle"
          : "journal"]:
          item["container-title"] && bibEscape(item["container-title"]),
        volume: item.volume && bibEscape(item.volume),
        number: item.issue && bibEscape(item.issue),
        pages: item.page && bibEscape(item.page),
        publisher: item.publisher && bibEscape(item.publisher),
        doi: item.DOI && bibEscape(item.DOI),
        url: item.URL && bibEscape(item.URL),
      };
      const lines = Object.entries(fields)
        .filter(([, value]) => value !== undefined && value !== "")
        .map(([field, value]) => `  ${field} = {${value}}`);
      return `@${bibTypes[item.type ?? ""] ?? "misc"}{${key},\n${lines.join(",\n")}\n}`;
    })
    .join("\n\n");
}

// Read delimited values before splitting fields. Titles and corporate names can contain commas and braces.
function bibValue(text: string, start: number): { end: number; value: string } {
  const open = text[start];
  if (open !== "{" && open !== '"') {
    const value = text.slice(start).match(/^[^#,}\s)]+/)?.[0] ?? "";
    return { end: start + value.length, value };
  }
  let depth = 0;
  for (let end = start + 1; end < text.length; end++) {
    const ch = text[end];
    if (ch === "\\") {
      end++;
      continue;
    }
    if (
      (ch === "}" && depth === 0 && open === "{") ||
      (ch === '"' && depth === 0 && open === '"')
    ) {
      return { end: end + 1, value: text.slice(start + 1, end) };
    }
    if (ch === "{") depth++;
    if (ch === "}") depth--;
  }
  return { end: text.length, value: "" };
}

function bibAuthors(value: string): CslName[] {
  const authors = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < value.length; index++) {
    if (value[index] === "\\") {
      index++;
      continue;
    }
    if (value[index] === "{") depth++;
    if (value[index] === "}") depth--;
    const separator = depth === 0 && /^\s+and\s+/i.exec(value.slice(index));
    if (separator) {
      authors.push(parseName(bibText(value.slice(start, index))));
      start = index + separator[0].length;
      index = start - 1;
    }
  }
  authors.push(parseName(bibText(value.slice(start))));
  return authors.filter((name) => familyName(name));
}

const issued = (value?: string) => {
  const year = value?.match(/^\d{4}(?!\d)/)?.[0];
  return year ? { "date-parts": [[Number(year)]] } : undefined;
};

export function parseBibTeX(text: string): CslItem[] {
  const items: CslItem[] = [];
  const entries = /@([a-z]+)\s*([({])/gi;
  const strings: Record<string, string> = Object.assign(Object.create(null), {
    jan: "January",
    feb: "February",
    mar: "March",
    apr: "April",
    may: "May",
    jun: "June",
    jul: "July",
    aug: "August",
    sep: "September",
    oct: "October",
    nov: "November",
    dec: "December",
  });
  for (let entry; (entry = entries.exec(text));) {
    const type = entry[1].toLowerCase();
    const close = entry[2] === "{" ? "}" : ")";
    let cursor = entries.lastIndex;
    let id: string | undefined;
    if (type === "comment" || type === "preamble") {
      if (close === "}") entries.lastIndex = bibValue(text, cursor - 1).end;
      else {
        while (cursor < text.length && text[cursor] !== close)
          cursor = Math.max(cursor + 1, bibValue(text, cursor).end);
        entries.lastIndex = cursor + 1;
      }
      continue;
    }
    if (type !== "string") {
      const key = /^[^\s,{}()]+\s*,/.exec(text.slice(cursor).trimStart());
      if (!key) continue;
      cursor +=
        text.slice(cursor).length -
        text.slice(cursor).trimStart().length +
        key[0].length;
      id = key[0].slice(0, -1).trim();
    }
    const fields: Record<string, string> = Object.create(null);
    while (cursor < text.length) {
      cursor += /^[\s,]*/.exec(text.slice(cursor))![0].length;
      if (text[cursor] === close) {
        cursor++;
        break;
      }
      const field = /^([\w-]+)\s*=\s*/.exec(text.slice(cursor));
      if (!field) break;
      cursor += field[0].length;
      let value = "";
      for (;;) {
        const token = bibValue(text, cursor);
        value += /[{""]/.test(text[cursor] ?? "")
          ? token.value
          : (strings[token.value.toLowerCase()] ?? token.value);
        cursor = token.end + /^\s*/.exec(text.slice(token.end))![0].length;
        if (text[cursor] !== "#") break;
        cursor += /^#\s*/.exec(text.slice(cursor))![0].length;
      }
      fields[field[1].toLowerCase()] = value;
    }
    entries.lastIndex = Math.max(cursor, entries.lastIndex);
    if (type === "string") {
      Object.assign(strings, fields);
      continue;
    }
    const get = (field: string) =>
      fields[field]
        ? bibText(fields[field].replace(/(?<!\\)[{}]/g, ""))
        : undefined;
    items.push({
      id,
      type: cslType(bibTypes, type),
      title: get("title"),
      author: fields.author ? bibAuthors(fields.author) : undefined,
      issued: issued(get("year")),
      "container-title": get("journal") ?? get("booktitle"),
      volume: get("volume"),
      issue: get("number"),
      page: get("pages"),
      publisher: get("publisher"),
      DOI: get("doi"),
      URL: get("url"),
    });
  }
  return items;
}

export function toRIS(items: readonly CslItem[]): string {
  return items
    .map((item) => {
      const fields = [
        ["TY", risTypes[item.type ?? ""] ?? "GEN"],
        ["ID", item.id],
        ["TI", item.title],
        ...(item.author ?? []).map((name) => [
          "AU",
          exportName({ ...name, literal: name.literal && `{${name.literal}}` }),
        ]),
        ["PY", citationYear(item)],
        ["T2", item["container-title"]],
        ["VL", item.volume],
        ["IS", item.issue],
        ["SP", item.page?.split(/[-–]+/, 2)[0]],
        ["EP", item.page?.split(/[-–]+/, 2)[1]],
        ["PB", item.publisher],
        ["DO", item.DOI],
        ["UR", item.URL],
      ];
      return fields
        .filter(([, value]) => value !== undefined && value !== "")
        .map(([key, value]) => `${key}  - ${compact(String(value))}`)
        .concat("ER  - ")
        .join("\n");
    })
    .join("\n\n");
}

export function parseRIS(text: string): CslItem[] {
  const items: CslItem[] = [];
  let fields: Record<string, string[]> | undefined;
  let lastTag = "";
  const finish = () => {
    if (!fields) return;
    const first = (...tags: string[]) =>
      tags.map((tag) => fields?.[tag]?.[0]).find(Boolean);
    items.push({
      id: first("ID"),
      type: cslType(risTypes, first("TY")),
      title: first("TI", "T1"),
      author: (fields.AU ?? fields.A1)?.filter(Boolean).map(parseName),
      issued: issued(first("PY", "Y1", "DA")),
      "container-title": first("JO", "JF", "T2", "JA"),
      volume: first("VL"),
      issue: first("IS"),
      page: [first("SP"), first("EP")].filter(Boolean).join("-") || undefined,
      publisher: first("PB"),
      DOI: first("DO"),
      URL: first("UR"),
    });
    fields = undefined;
    lastTag = "";
  };
  for (const line of text.replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const tag = /^([A-Z0-9]{2})\s{2}-\s*(.*)$/.exec(line);
    if (!tag) {
      const values = fields?.[lastTag];
      if (values && /^\s+\S/.test(line))
        values[values.length - 1] += " " + line.trim();
      continue;
    }
    const [, key, value] = tag;
    if (key === "TY") {
      finish();
      fields = {};
    }
    if (key === "ER") {
      finish();
      continue;
    }
    if (fields) (fields[key] ??= []).push(value.trim());
    lastTag = key;
  }
  finish();
  return items;
}

export type InTextCitation = {
  text: string;
  start: number;
  end: number;
} & (
  | { kind: "number"; number: number }
  | {
      kind: "author-year";
      author: string;
      year: number;
      suffix?: string;
      coauthor?: string;
    }
);

export function findInTextCitations(
  text: string,
  style: BibliographyStyle | "author-year" | "numeric",
): InTextCitation[] {
  const citations: InTextCitation[] = [];
  if (style === "ieee" || style === "acm" || style === "numeric") {
    for (const match of text.matchAll(/\[\s*\d+(?:\s*[–—,-]\s*\d+)*\s*\]/g)) {
      const position = {
        text: match[0],
        start: match.index,
        end: match.index + match[0].length,
      };
      for (const group of match[0].slice(1, -1).split(",")) {
        const range = /^\s*(\d+)\s*(?:[–—-]\s*(\d+)\s*)?$/.exec(group);
        if (!range) continue;
        const from = Number(range[1]);
        const end = Number(range[2] ?? range[1]);
        if (
          !Number.isSafeInteger(from) ||
          !Number.isSafeInteger(end) ||
          from < 1 ||
          end - from > 1000
        )
          continue;
        for (let number = from; number <= end; number++)
          citations.push({ kind: "number", number, ...position });
      }
    }
    return citations;
  }

  const surname = String.raw`[\p{L}\p{M}]+(?:[’'-][\p{L}\p{M}]+)*`;
  const koreanAnd = /와|과/u.source;
  const author = (name: string) =>
    String.raw`(${name})(?:\s+et\s+al\.|(?:\s*&\s*|\s+and\s+|(?:${koreanAnd})\s*)(${name}))?`;
  const year = String.raw`((?:1[5-9]|20|21)\d{2})([a-z]?)`;
  const separator =
    style === "chicago" ? String.raw`(?:\s*,\s*|\s+)` : String.raw`\s*,\s*`;
  const parenthetical = new RegExp(
    String.raw`^\s*${author(String.raw`${surname}(?:\s+${surname})*?`)}${separator}${year}(?:\s*,[^;()]*)?\s*$`,
    "iu",
  );
  const narrative = new RegExp(
    String.raw`(?<![\p{L}\p{M}])${author(surname)}\s*\(\s*${year}\s*\)`,
    "giu",
  );
  for (const match of text.matchAll(/\(([^()\n]+)\)/g)) {
    const entries = match[1].split(";");
    const parsed = entries.map((entry) => parenthetical.exec(entry));
    if (!parsed.every((entry) => entry !== null)) continue;
    let start = match.index + 1;
    for (let index = 0; index < parsed.length; index++) {
      const [, firstAuthor, coauthor, value, suffix] = parsed[index]!;
      const entry = entries[index];
      const startOffset = start + entry.length - entry.trimStart().length;
      const endOffset = start + entry.trimEnd().length;
      const citationStart = parsed.length === 1 ? match.index : startOffset;
      const citationEnd =
        parsed.length === 1 ? match.index + match[0].length : endOffset;
      citations.push({
        kind: "author-year",
        author: firstAuthor,
        coauthor,
        year: Number(value),
        suffix: suffix || undefined,
        text: text.slice(citationStart, citationEnd),
        start: citationStart,
        end: citationEnd,
      });
      start += entry.length + 1;
    }
  }
  for (const match of text.matchAll(narrative)) {
    citations.push({
      kind: "author-year",
      author: match[1],
      coauthor: match[2],
      year: Number(match[3]),
      suffix: match[4] || undefined,
      text: match[0],
      start: match.index,
      end: match.index + match[0].length,
    });
  }
  return citations.sort((a, b) => a.start - b.start);
}

export function matchCitationsToReferences(
  citations: readonly InTextCitation[],
  references: readonly CslItem[],
) {
  const used = new Set<number>();
  const matches: {
    citation: InTextCitation;
    reference: CslItem;
    referenceIndex: number;
  }[] = [];
  const unmatchedCitations: InTextCitation[] = [];
  for (const citation of citations) {
    const possible =
      citation.kind === "number"
        ? [citation.number - 1]
        : references.flatMap((reference, index) => {
            const author = reference.author?.[0];
            const cited = normalizedText(citation.author);
            return (normalizedText(familyName(author)) === cited ||
              normalizedText(author && displayName(author)) === cited) &&
              citationYear(reference) === citation.year &&
              (!citation.coauthor ||
                normalizedText(familyName(reference.author?.[1])) ===
                  normalizedText(citation.coauthor))
              ? [index]
              : [];
          });
    const index = possible.length === 1 ? possible[0] : -1;
    if (!references[index]) {
      unmatchedCitations.push(citation);
      continue;
    }
    used.add(index);
    matches.push({
      citation,
      reference: references[index],
      referenceIndex: index,
    });
  }
  return {
    matches,
    unmatchedCitations,
    uncitedReferences: references.filter((_, index) => !used.has(index)),
  };
}

export type FieldStatus = "match" | "variant" | "mismatch" | "missing";

const venueAliases: readonly (readonly [string, string])[] = [
  ["NeurIPS NIPS", "Neural Information Processing Systems"],
  ["ICML", "International Conference on Machine Learning"],
  ["ICLR", "International Conference on Learning Representations"],
  ["CHI", "Human Factors in Computing Systems"],
  ["CSCW", "Computer Supported Cooperative Work"],
  ["UIST", "User Interface Software and Technology"],
  ["ACL", "Association for Computational Linguistics"],
  ["EMNLP", "Empirical Methods in Natural Language Processing"],
  ["NAACL", "North American Chapter of the Association for Computational Linguistics"],
  ["CVPR", "Computer Vision and Pattern Recognition"],
  ["ICCV", "International Conference on Computer Vision"],
  ["ECCV", "European Conference on Computer Vision"],
  ["AAAI", "Association for the Advancement of Artificial Intelligence"],
  ["IJCAI", "International Joint Conference on Artificial Intelligence"],
  ["KDD", "Knowledge Discovery and Data Mining"],
  ["WWW", "World Wide Web"],
];

const venueWords = (value: string) =>
  (value.toLowerCase().match(/[\p{L}\p{M}\p{N}]+\.?/gu) ?? [])
    .filter((word) => !/^(of|the|and|for|in|on)\.?$/u.test(word));

function venueCore(value: string) {
  return value
    .replace(/\b(?:advances in|proceedings of)\s+/giu, "")
    .replace(/\((?:vol(?:ume)?\.?\s+\d+[^)]*|\s*\d{4}\s*)\)\s*$/iu, "")
    .replace(/\b(?:\d{4}|\d+(?:st|nd|rd|th)|annual)\b|['’]\d{2}\b/giu, " ")
    .replace(/\b(?:meeting of|conference on)\s+/giu, " ")
    .replace(/^\s*the\s+/iu, "")
    .trim();
}

const venueKey = (value: string) => venueWords(value).join(" ").replace(/\./gu, "");

const knownVenues = venueAliases.map(([aliases, name]) => ({
  aliases: aliases.toLowerCase().split(" "),
  key: venueKey(venueCore(name)),
}));

function venueAlias(key: string) {
  return knownVenues.find(({ aliases, key: full }) =>
    key === full || aliases.some((alias) =>
      key === alias || key === alias + " " + full || key === full + " " + alias,
    ),
  );
}

function venueWordAbbreviation(short: string, full: string) {
  const shortWords = venueWords(short);
  const abbreviated = shortWords.map((word) => word.replace(/\.$/u, ""));
  const expanded = venueWords(full).map((word) => word.replace(/\.$/u, ""));
  if (abbreviated.length !== expanded.length ||
      !abbreviated.every((word, index) => expanded[index].startsWith(word)))
    return false;
  const prefixes = abbreviated.filter((word, index) => word !== expanded[index]);
  return prefixes.some((word) => word.length >= 3) &&
    (prefixes.length >= 2 || shortWords.some((word, index) =>
      word.endsWith(".") && abbreviated[index] !== expanded[index],
    ));
}

function venueInitials(short: string, full: string) {
  const acronym = venueCore(short).replace(/\.$/u, "");
  return /^[A-Z]{2,12}$/u.test(acronym) &&
    !venueAlias(acronym.toLowerCase()) &&
    [full, venueCore(full)].some((form) => {
      const words = venueWords(form);
      return words.length >= 2 &&
        words.map((word) => word[0]).join("") === acronym.toLowerCase();
    });
}

function compareVenues(a?: string, b?: string): FieldStatus {
  if (!a?.trim() || !b?.trim()) return "missing";
  if (a === b) return "match";
  const left = a.normalize("NFKC");
  const right = b.normalize("NFKC");
  if (venueKey(left) && venueKey(left) === venueKey(right)) return "variant";

  const koreanCore = (value: string) =>
    normalizedText(value).match(/^(\p{Script=Hangul}{2,}?)(?:학회지|논문지)?$/u)?.[1];
  const korean = koreanCore(left);
  if (korean && korean === koreanCore(right)) return "variant";

  const leftCore = venueKey(venueCore(left));
  const rightCore = venueKey(venueCore(right));
  const known = venueAlias(leftCore);
  if ((leftCore && leftCore === rightCore) || (known && known === venueAlias(rightCore)))
    return "variant";
  if (
    venueWordAbbreviation(venueCore(left), venueCore(right)) ||
    venueWordAbbreviation(venueCore(right), venueCore(left)) ||
    venueInitials(left, right) ||
    venueInitials(right, left)
  ) return "variant";

  // Allow a short core within a decorated name, while keeping distinct full names distinct.
  const containsCore = (short: string, long: string, original: string) => {
    if (short.split(" ").length < 3 || long === venueKey(original)) return false;
    const padded = " " + long + " ";
    const core = " " + short + " ";
    if (!padded.includes(core)) return false;
    return !/\b(?:workshops?|companion|symposium|posters?|findings|journal|transactions|review|bulletin|letters)\b/u.test(
      padded.replace(core, " "),
    );
  };
  return containsCore(leftCore, rightCore, right) ||
    containsCore(rightCore, leftCore, left)
    ? "variant"
    : "mismatch";
}

export function compareBibFields(
  entered: CslItem,
  found: CslItem,
): Record<
  "title" | "authors" | "year" | "journal" | "pages" | "doi",
  FieldStatus
> {
  const compare = (
    a: string | undefined,
    b: string | undefined,
    normalize: (value: string) => string = normalizedText,
  ): FieldStatus => {
    if (!a?.trim() || !b?.trim()) return "missing";
    if (a === b) return "match";
    return normalize(a) && normalize(a) === normalize(b)
      ? "variant"
      : "mismatch";
  };
  const left = entered.author?.filter((name) => familyName(name)) ?? [];
  const right = found.author?.filter((name) => familyName(name)) ?? [];
  let authors: FieldStatus = "missing";
  if (left.length && right.length) {
    authors = "mismatch";
    if (
      left.length === right.length &&
      left.every((a, index) => {
        const b = right[index];
        if (normalizedText(displayName(a)) === normalizedText(displayName(b)))
          return true;
        const shortGiven = (name: CslName) =>
          normalizedText(initials(name.given));
        return (
          normalizedText(familyName(a)) === normalizedText(familyName(b)) &&
          (!a.given ||
            !b.given ||
            (shortGiven(a) === shortGiven(b) &&
              (normalizedText(a.given) === shortGiven(a) ||
                normalizedText(b.given) === shortGiven(b))))
        );
      })
    )
      authors = left.every(
        (name, index) => displayName(name) === displayName(right[index]),
      )
        ? "match"
        : "variant";
  }
  const aYear = citationYear(entered);
  const bYear = citationYear(found);
  const preprint = (item: CslItem) =>
    ["manuscript", "preprint", "posted-content"].includes(item.type ?? "") ||
    /^(?:10\.48550\/arxiv\.)/i.test(normalizeDoi(item.DOI ?? "") ?? "") ||
    /\b(?:arxiv|biorxiv|medrxiv|preprint)\b/i.test(
      item["container-title"] ?? "",
    );
  const year: FieldStatus =
    aYear === undefined || bYear === undefined
      ? "missing"
      : aYear === bYear
        ? "match"
        : Math.abs(aYear - bYear) === 1 &&
            (preprint(entered) || preprint(found))
          ? "variant"
          : "mismatch";
  return {
    title: compare(entered.title, found.title),
    authors,
    year,
    journal: compareVenues(entered["container-title"], found["container-title"]),
    pages: compare(entered.page, found.page, pageRange),
    doi: compare(entered.DOI, found.DOI, (value) => normalizeDoi(value) ?? ""),
  };
}

export interface ResolvedWork extends WorkMeta {
  doi: string;
  cacheDoi: string;
  verifiedAt: string;
  source: "doi" | "crossref" | "openalex";
  openAlexId?: string;
}

export interface MatchedWork {
  cslJson: CslItem;
  source: "crossref" | "openalex";
  score: number;
  matches: {
    title: boolean | null;
    firstAuthor: boolean | null;
    year: boolean | "near" | null;
  };
}

export interface SearchWork extends WorkMeta {
  openAlexId?: string;
  title: string;
  authors: CslName[];
  year?: number;
  journal?: string;
  isOpenAccess?: boolean;
  citationCount?: number;
  abstractExcerpt?: string;
}
