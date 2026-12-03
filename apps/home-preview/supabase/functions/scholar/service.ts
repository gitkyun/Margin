import {
  allowsCopy,
  arxivIdPattern,
  arxivLicense,
  downloadOpenPdf,
  pdfAddress,
  type OpenPdfResult,
} from "./open-pdf.ts";
import {
  type BibliographyStyle,
  type CslItem,
  type CslName,
  type FormattedReference,
  type OpenAccess,
  type MatchedWork,
  type ResolvedWork,
  type SearchWork,
  citationYear,
  containsHangul,
  extractDoi,
  familyName,
  formatApa7,
  formatIeee,
  normalizeDoi,
  normalizedText,
} from "../../../src/lib/scholar/index.ts";

type Json = Record<string, unknown>;
const object = (value: unknown): Json =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Json)
    : {};
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const string = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim() ? value.trim() : undefined;
const scalar = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value)
    ? String(value)
    : string(value);
const first = (value: unknown) => string(value) ?? string(list(value)[0]);
const integer = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isSafeInteger(value) ? value : undefined;

function publicUrl(value: unknown) {
  try {
    const url = new URL(string(value) ?? "");
    if (
      ["https:", "http:"].includes(url.protocol) &&
      !url.username &&
      !url.password
    )
      return url.href;
  } catch {
    return;
  }
}

export interface ScholarStore {
  readWork(doi: string): Promise<ResolvedWork | undefined>;
  writeWork(work: ResolvedWork): Promise<void>;
  reserveSearch(userId: string): Promise<boolean>;
}

interface Options {
  fetch?: typeof fetch;
  now?: () => Date;
  timeoutMs?: number;
  retryDelayMs?: number;
  mailto?: string;
  openAlexKey?: string;
}

export type ScholarCode =
  | "bad_request"
  | "not_found"
  | "limit_exceeded"
  | "rate_limited"
  | "timeout"
  | "unavailable";
export class ScholarError extends Error {
  readonly code: ScholarCode;
  readonly status: number;

  constructor(code: ScholarCode, status: number, message: string) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

const badInput = () =>
  new ScholarError(
    "bad_request",
    400,
    "서지 조회에 필요한 입력을 확인해 주세요.",
  );
const notFound = () =>
  new ScholarError("not_found", 404, "서지 정보를 찾지 못했어요.");
const timeout = () =>
  new ScholarError(
    "timeout",
    504,
    "서지 서비스의 응답이 늦어지고 있어요. 다시 시도해 주세요.",
  );
const unavailable = () =>
  new ScholarError(
    "unavailable",
    502,
    "서지 서비스에 연결하지 못했어요. 다시 시도해 주세요.",
  );

const cslTypes: Record<string, string> = {
  "journal-article": "article-journal",
  article: "article-journal",
  "proceedings-article": "paper-conference",
  proceedings: "paper-conference",
  "conference-paper": "paper-conference",
  "book-chapter": "chapter",
  dissertation: "thesis",
  "posted-content": "manuscript",
  preprint: "manuscript",
};

function toCsl(value: Json, doi?: string): CslItem {
  const author = list(value.author).flatMap((raw) => {
    const name = object(raw);
    const entry = {
      family: string(name.family),
      given: string(name.given),
      literal: string(name.literal) ?? string(name.name),
    };
    return familyName(entry) ? [entry] : [];
  });
  const date =
    value.issued ??
    value.published ??
    value["published-print"] ??
    value["published-online"];
  const dateParts = list(object(date)["date-parts"])
    .map((part) =>
      list(part).filter(
        (piece): piece is number =>
          typeof piece === "number" && Number.isSafeInteger(piece),
      ),
    )
    .filter((part) => part.length);
  const type = string(value.type);
  return {
    id: string(value.id) ?? integer(value.id),
    type: type ? (cslTypes[type] ?? type) : undefined,
    title: first(value.title),
    author: author.length ? author : undefined,
    issued: dateParts.length ? { "date-parts": dateParts } : undefined,
    "container-title": first(value["container-title"]),
    volume: scalar(value.volume),
    issue: scalar(value.issue),
    page: scalar(value.page),
    publisher: first(value.publisher),
    DOI: doi ?? normalizeDoi(string(value.DOI) ?? ""),
    URL: publicUrl(value.URL),
  };
}

function openAlexCsl(value: Json, doi?: string): CslItem {
  const location = object(value.primary_location);
  const venue = object(location.source);
  const biblio = object(value.biblio);
  const year = integer(value.publication_year);
  const pages = [
    ...new Set(
      [scalar(biblio.first_page), scalar(biblio.last_page)].filter(Boolean),
    ),
  ].join("-");
  return toCsl(
    {
      id: value.id,
      title: string(value.title) ?? value.display_name,
      type: value.type,
      author: list(value.authorships).map((item) => {
        const name = string(object(object(item).author).display_name);
        if (!name) return {};
        const pieces = name.split(/\s+/);
        // OpenAlex names are display strings. Preserve the original spelling.
        const family = /\p{Script=Hangul}/u.test(name)
          ? pieces.length > 1
            ? pieces[0]
            : name
          : pieces.at(-1);
        return { literal: name, family };
      }),
      issued: year ? { "date-parts": [[year]] } : undefined,
      "container-title": venue.display_name,
      volume: biblio.volume,
      issue: biblio.issue,
      page: pages,
      DOI: value.doi,
      URL: location.landing_page_url,
    },
    doi,
  );
}

function oaLocation(
  raw: unknown,
  source: OpenAccess["source"],
  alternateUrl?: unknown,
): OpenAccess | undefined {
  const location = object(raw);
  const url =
    publicUrl(location.url_for_pdf) ??
    publicUrl(location.pdf_url) ??
    publicUrl(location.url) ??
    publicUrl(location.landing_page_url) ??
    publicUrl(alternateUrl);
  if (url)
    return {
      url,
      license: string(location.license) ?? null,
      version: string(location.version),
      source,
    };
}

function openAlexOa(value: Json) {
  const open = object(value.open_access);
  return oaLocation(
    value.best_oa_location,
    "openalex",
    open.is_oa === true ? open.oa_url : undefined,
  );
}

function titleSimilarity(expected: string, actual: string) {
  const normalizedExpected = normalizedText(expected);
  if (!normalizedExpected) return 0;
  if (normalizedExpected === normalizedText(actual)) return 1;

  const words = (title: string) =>
    new Set(title.normalize("NFKC").toLowerCase().match(/[\p{L}\p{N}]+/gu));
  const left = words(expected);
  const right = words(actual);
  const shared = [...left].filter((word) => right.has(word)).length;
  return shared >= 3 ? (2 * shared) / (left.size + right.size) : 0;
}

function scoreCandidate(
  csl: CslItem,
  source: MatchedWork["source"],
  title: string,
  family?: string,
  year?: number,
): MatchedWork[] {
  if (!csl.title) return [];
  const similarity = titleSimilarity(title, csl.title);
  if (similarity < 0.85) return [];

  const actualFamily = normalizedText(familyName(csl.author?.[0]));
  const firstAuthor =
    family && actualFamily ? actualFamily === normalizedText(family) : null;
  const actualYear = citationYear(csl);
  const distance =
    year === undefined || actualYear === undefined
      ? undefined
      : Math.abs(year - actualYear);
  const yearMatch =
    distance === undefined ? null : distance === 1 ? "near" : distance === 0;
  const typeScore =
    csl.type === "manuscript" ? 2 :
    ["article-journal", "paper-conference", "chapter"].includes(csl.type ?? "") ? 4 : 0;
  const authorScore = firstAuthor === null ? 0 : firstAuthor ? 30 : -30;
  let yearScore = 0;
  if (distance === 0) yearScore = 30;
  else if (distance === 1) yearScore = 15;
  else if (distance !== undefined) yearScore = -15 - Math.min(distance, 10);

  return [
    {
      cslJson: csl,
      source,
      score: Math.round(similarity * 100) + authorScore + yearScore + typeScore,
      matches: { title: similarity === 1, firstAuthor, year: yearMatch },
    },
  ];
}

function cleanBibliography(value: string) {
  return value
    .replace(/\(\s*\)/g, "")
    .replace(/,\s*edited by\s*(?=[,.;]|$)/gi, "")
    .replace(/(?:,\s*){2,}/g, ", ")
    .replace(/,\s*(?=[.;])/g, "")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;])/g, "$1")
    .trim();
}

function abstractExcerpt(raw: unknown) {
  const words: string[] = [];
  for (const [word, positions] of Object.entries(object(raw))) {
    for (const position of list(positions)) {
      if (
        typeof position === "number" &&
        Number.isInteger(position) &&
        position >= 0 &&
        position < 800
      )
        words[position] = word;
    }
  }
  const text = words.join(" ").trim();
  const sentences = new Intl.Segmenter(undefined, {
    granularity: "sentence",
  }).segment(text);
  return (
    Array.from(sentences, (sentence) => sentence.segment)
      .slice(0, 2)
      .join("")
      .trim()
      .slice(0, 2000) || undefined
  );
}

function searchWork(value: Json): SearchWork | undefined {
  const csl = openAlexCsl(value);
  if (!csl.title) return;
  const oa = openAlexOa(value);
  const isOpen = object(value.open_access).is_oa;
  return {
    openAlexId: string(value.id),
    title: csl.title,
    authors: csl.author ?? [],
    year: citationYear(csl),
    journal: csl["container-title"],
    doi: csl.DOI,
    cslJson: csl,
    oa,
    isOpenAccess: typeof isOpen === "boolean" ? isOpen : oa ? true : undefined,
    citationCount: integer(value.cited_by_count),
    abstractExcerpt: abstractExcerpt(value.abstract_inverted_index),
  };
}

const doiPath = (doi: string) =>
  doi.split("/").map(encodeURIComponent).join("/");
const arxivId = /^(\d{4}\.\d{4,5}|[a-z][a-z.-]*\/\d{7})(?:v\d+)?$/i;

function doiFromInput(input: string): string | undefined {
  const direct = normalizeDoi(input);
  if (direct) return direct;
  let id = input.replace(/^arxiv\s*:\s*/i, "");
  if (/^https?:\/\//i.test(input)) {
    const url = new URL(input);
    if (
      ["arxiv.org", "www.arxiv.org", "export.arxiv.org"].includes(url.hostname)
    ) {
      id = url.pathname
        .replace(/^\/(?:abs|pdf|html)\//, "")
        .replace(/\.pdf$/i, "");
    } else {
      return (
        extractDoi(decodeURIComponent(url.pathname)) ??
        normalizeDoi(url.searchParams.get("doi") ?? "")
      );
    }
  }
  const arxiv = id.match(arxivId);
  if (arxiv) return normalizeDoi(`10.48550/arxiv.${arxiv[1]}`);
}

const registrarHosts = new Set([
  "doi.org",
  "api.crossref.org",
  "data.crossref.org",
  "api.datacite.org",
  "data.datacite.org",
  "citation.crosscite.org",
  "data.medra.org",
  "www.medra.org",
]);

// Stable article routes whose publisher page exposes a DOI without a DOI in the path.
const articleRoutes: Record<string, RegExp> = {
  "ieeexplore.ieee.org": /^\/document\/\d+\/?$/,
  "pubmed.ncbi.nlm.nih.gov": /^\/\d+\/?$/,
  "www.nature.com": /^\/articles\/[a-z0-9.-]+\/?$/i,
  "www.sciencedirect.com": /^\/science\/article\/(?:abs\/)?pii\/[a-z0-9]+\/?$/i,
};

function articleUrl(input: string): string | undefined {
  try {
    const url = new URL(input);
    if (
      url.protocol === "https:" &&
      !url.port &&
      !url.username &&
      !url.password &&
      articleRoutes[url.hostname]?.test(url.pathname)
    )
      return url.origin + url.pathname;
  } catch {
    return;
  }
}

function citationDoi(html: string) {
  for (const tag of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attributes = Object.fromEntries(
      Array.from(
        tag[0].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g),
        (match) => [match[1].toLowerCase(), match[2] ?? match[3]],
      ),
    );
    if (attributes.name?.toLowerCase() === "citation_doi") {
      const doi = normalizeDoi(
        attributes.content?.replace(/&amp;/gi, "&") ?? "",
      );
      if (doi) return doi;
    }
  }
}

const externalStyles = {
  acm: "association-for-computing-machinery",
  chicago: "chicago-author-date",
  mla: "modern-language-association",
};
const styles = ["apa7", "ieee", ...Object.keys(externalStyles)];
const searchTypes = [
  "article",
  "dissertation",
  "preprint",
  "book",
  "book-chapter",
  "review",
  "report",
  "dataset",
];
const segment = (value: unknown, length: number) => {
  const text = string(value);
  if (!text || text.length > length || /[\r\n\u0000]/.test(text))
    throw badInput();
  return text;
};
const yearFilter = (value: unknown) => {
  if (value === undefined) return;
  const year = integer(value);
  if (year === undefined || year < 1000 || year > 2200) throw badInput();
  return year;
};

export function createScholarService(options: Options = {}) {
  const fetchExternal = options.fetch ?? fetch;
  const now = options.now ?? (() => new Date());
  const mailto = options.mailto?.trim();
  const headers = mailto
    ? { "User-Agent": `Margin Scholar (mailto:${mailto})` }
    : undefined;
  const queryCache = new Map<
    string,
    { expires: number; works: SearchWork[] }
  >();
  const searchInFlight = new Map<string, Promise<SearchWork[]>>();
  const crossrefWaiters: (() => void)[] = [];
  let crossrefActive = 0;

  async function request<T>(
    address: string,
    read: (response: Response) => Promise<T>,
    requestHeaders?: HeadersInit,
    negotiate = false,
  ): Promise<T | undefined> {
    const retryLimit =
      negotiate || new URL(address).hostname === "api.crossref.org" ? 2 : 1;
    // Long cooldowns should go to the fallback within the caller's lookup window.
    const retryUntil = now().getTime() + (options.timeoutMs ?? 5000);
    for (let attempt = 0; attempt <= retryLimit; attempt++) {
      const signal = AbortSignal.timeout(options.timeoutMs ?? 5000);
      try {
        let url = new URL(address);
        let response = await fetchExternal(url, {
          headers: requestHeaders,
          signal,
          redirect: "manual",
        });
        for (
          let redirects = 0;
          negotiate &&
          [301, 302, 303, 307, 308].includes(response.status) &&
          redirects < 4;
          redirects++
        ) {
          const target = response.headers.get("Location");
          if (!target) throw unavailable();
          url = new URL(target, url);
          if (
            url.protocol !== "https:" ||
            url.port ||
            url.username ||
            url.password ||
            !registrarHosts.has(url.hostname)
          )
            throw unavailable();
          await response.body?.cancel();
          response = await fetchExternal(url, {
            headers: requestHeaders,
            signal,
            redirect: "manual",
          });
        }
        if (response.ok) return await read(response);
        await response.body?.cancel();
        if ([404, 410].includes(response.status)) return;
        if (response.status === 429) {
          const retryAfter = response.headers.get("Retry-After")?.trim();
          const currentTime = now().getTime();
          let delay = (options.retryDelayMs ?? 350) * 2 ** attempt;
          if (retryAfter) {
            const retryMs = /^\d+$/.test(retryAfter)
              ? Number(retryAfter) * 1000
              : Date.parse(retryAfter) - currentTime;
            if (!Number.isNaN(retryMs)) delay = Math.max(0, retryMs);
          }
          if (attempt < retryLimit && currentTime + delay <= retryUntil) {
            await new Promise((resolve) => setTimeout(resolve, delay));
            continue;
          }
          throw new ScholarError(
            "rate_limited",
            429,
            "외부 서지 서비스의 요청이 몰렸어요. 잠시 뒤 다시 시도해 주세요.",
          );
        }
        throw unavailable();
      } catch (error) {
        if (
          signal.aborted ||
          (error instanceof Error && error.name === "TimeoutError")
        )
          throw timeout();
        if (error instanceof ScholarError) throw error;
        throw unavailable();
      }
    }
  }

  const json = (response: Response) => response.json();
  const text = (response: Response) => response.text();

  // DOI negotiation can redirect to Crossref, so it shares the same slots.
  async function withCrossrefSlot<T>(action: () => Promise<T>): Promise<T> {
    if (crossrefActive < 3) crossrefActive++;
    else await new Promise<void>((resume) => crossrefWaiters.push(resume));
    try {
      return await action();
    } finally {
      const next = crossrefWaiters.shift();
      if (next) next();
      else crossrefActive--;
    }
  }

  async function crossref(params: URLSearchParams, doi?: string) {
    if (mailto) params.set("mailto", mailto);
    const address = new URL(
      doi
        ? `https://api.crossref.org/works/${doiPath(doi)}`
        : "https://api.crossref.org/works",
    );
    address.search = params.toString();
    return object(
      await withCrossrefSlot(() => request(address.href, json, headers)),
    ).message;
  }

  function openAlex(params: URLSearchParams, doi?: string) {
    const address = new URL(
      doi
        ? `https://api.openalex.org/works/https://doi.org/${doiPath(doi)}`
        : "https://api.openalex.org/works",
    );
    address.search = params.toString();
    const key = options.openAlexKey?.trim();
    return request(
      address.href,
      json,
      key ? { Authorization: `Bearer ${key}` } : undefined,
    );
  }

  async function openAlexAccess(doi: string) {
    try {
      const record = object(await openAlex(new URLSearchParams(), doi));
      return { oa: openAlexOa(record), openAlexId: string(record.id) };
    } catch (error) {
      if (!(error instanceof ScholarError)) throw error;
      return {};
    }
  }

  async function resolve(
    input: unknown,
    store: ScholarStore,
  ): Promise<ResolvedWork> {
    const value = segment(input, 2048);
    let doi: string | undefined;
    try {
      doi = doiFromInput(value);
    } catch {
      throw badInput();
    }
    if (!doi) {
      const url = articleUrl(value);
      if (!url) throw badInput();
      doi = citationDoi((await request(url, text)) ?? "");
      if (!doi) throw notFound();
    }
    const cached = await store.readWork(doi);
    if (cached) {
      if (cached.oa || cached.openAlexId) return cached;
      const enrichment = await openAlexAccess(doi);
      if (!enrichment.oa && !enrichment.openAlexId) return cached;
      const work = { ...cached, ...enrichment };
      await store.writeWork(work);
      return work;
    }
    const failures: ScholarError[] = [];
    let open: Json = {};
    let source: ResolvedWork["source"] = "doi";
    let csl: CslItem = {};
    try {
      csl = toCsl(
        object(
          await withCrossrefSlot(() =>
            request(
              `https://doi.org/${doiPath(doi)}`,
              json,
              { Accept: "application/vnd.citationstyles.csl+json" },
              true,
            ),
          ),
        ),
        doi,
      );
    } catch (error) {
      if (error instanceof ScholarError) failures.push(error);
      else throw error;
    }
    if (!csl.title) {
      source = "crossref";
      try {
        csl = toCsl(object(await crossref(new URLSearchParams(), doi)), doi);
      } catch (error) {
        if (error instanceof ScholarError) failures.push(error);
        else throw error;
      }
    }
    if (!csl.title) {
      source = "openalex";
      try {
        open = object(await openAlex(new URLSearchParams(), doi));
        csl = openAlexCsl(open, doi);
      } catch (error) {
        if (error instanceof ScholarError) failures.push(error);
        else throw error;
      }
    }
    if (!csl.title) {
      throw (
        failures.find(
          (error) => error.code === "timeout" || error.code === "rate_limited",
        ) ??
        failures[0] ??
        notFound()
      );
    }
    let oa = openAlexOa(open);
    let openAlexId = string(open.id);
    if (mailto) {
      const url = new URL(`https://api.unpaywall.org/v2/${doiPath(doi)}`);
      url.searchParams.set("email", mailto);
      try {
        oa =
          oaLocation(
            object(await request(url.href, json)).best_oa_location,
            "unpaywall",
          ) ?? oa;
      } catch (error) {
        // OA enrichment is optional. Return the resolved metadata even if Unpaywall is down.
        if (!(error instanceof ScholarError)) throw error;
      }
    }
    if (!oa && source !== "openalex") {
      const enrichment = await openAlexAccess(doi);
      oa = enrichment.oa;
      openAlexId = enrichment.openAlexId;
    }
    const work = {
      doi,
      source,
      cslJson: csl,
      oa,
      openAlexId,
      cacheDoi: doi,
      verifiedAt: now().toISOString(),
    };
    await store.writeWork(work);
    return work;
  }

  async function match(input: Json): Promise<MatchedWork[]> {
    const title = segment(input.title, 500);
    const family =
      input.authorFamily === undefined
        ? undefined
        : segment(input.authorFamily, 100);
    const year = yearFilter(input.year);
    const params = new URLSearchParams({
      "query.bibliographic": [title, family, year].filter(Boolean).join(" "),
      rows: "3",
    });
    const crossrefCandidates = async () => {
      const result = object(await crossref(params));
      return list(result.items).slice(0, 3).flatMap((value) =>
        scoreCandidate(toCsl(object(value)), "crossref", title, family, year),
      );
    };
    if (year !== undefined)
      params.set("filter", `from-pub-date:${year - 1},until-pub-date:${year + 1}`);
    let candidates: MatchedWork[] = [];
    let crossrefLimit: ScholarError | undefined;
    try {
      candidates = await crossrefCandidates();
      if (year !== undefined && candidates.length === 0) {
        params.delete("filter");
        candidates = await crossrefCandidates();
      }
    } catch (error) {
      if (!(error instanceof ScholarError) || error.code !== "rate_limited")
        throw error;
      crossrefLimit = error;
    }

    const strongMatch = candidates.some(
      ({ matches }) => matches.title && matches.year === true,
    );
    if (!strongMatch) {
      try {
        const params = new URLSearchParams({ search: title, per_page: "10" });
        const found = object(await openAlex(params));
        if (crossrefLimit && !Array.isArray(found.results)) throw crossrefLimit;
        for (const value of list(found.results)) {
          const csl = openAlexCsl(object(value));
          candidates.push(...scoreCandidate(csl, "openalex", title, family, year));
        }
      } catch (error) {
        if (!(error instanceof ScholarError)) throw error;
        if (crossrefLimit) throw crossrefLimit;
      }
    }

    const seenDois = new Set<string>();
    return candidates
      .sort((left, right) => right.score - left.score)
      .filter(({ cslJson: { DOI } }) => {
        if (!DOI) return true;
        if (seenDois.has(DOI)) return false;
        seenDois.add(DOI);
        return true;
      })
      .slice(0, 3);
  }

  async function reserveSearch(userId: string, store: ScholarStore) {
    if (!(await store.reserveSearch(userId))) {
      throw new ScholarError(
        "limit_exceeded",
        429,
        "오늘의 논문 검색 30회를 모두 사용했어요.",
      );
    }
  }

  async function fetchOa(input: Json, userId: string, store: ScholarStore): Promise<OpenPdfResult> {
    const id = input.arxivId === undefined ? undefined : segment(input.arxivId, 100);
    const doi = input.doi === undefined ? undefined : normalizeDoi(segment(input.doi, 512));
    const arxiv = id ?? doi?.match(/^10\.48550\/arxiv\.(.+)$/i)?.[1];
    if ((input.doi !== undefined && !doi) || (id && doi) ||
        (!arxiv && !doi) || (arxiv && !arxivIdPattern.test(arxiv))) throw badInput();

    const fallback = arxiv
      ? `https://arxiv.org/pdf/${arxiv}`
      : `https://doi.org/${doiPath(doi!)}`;
    if (!arxiv && !mailto) return { kind: "link", url: fallback };

    await reserveSearch(userId, store);
    let oa: OpenAccess | undefined;
    let link: OpenAccess | undefined;
    if (arxiv) {
      const abs = `https://arxiv.org/abs/${arxiv}`;
      const html = await request(abs, text);
      if (html) {
        // Pin the PDF to the version whose abstract advertised the license.
        const canonical = html.match(/<meta\s+property=["']og:url["']\s+content=["']https:\/\/arxiv\.org\/abs\/([^"'<>]+)["']/i)?.[1];
        const versioned = /v\d+$/i.test(arxiv)
          ? arxiv
          : canonical?.replace(/v\d+$/i, "") === arxiv && /v\d+$/i.test(canonical)
            ? canonical
            : undefined;
        link = { url: fallback, license: arxivLicense(html), version: versioned, source: "arxiv" };
        if (versioned && allowsCopy(link.license)) {
          oa = { ...link, url: `https://arxiv.org/pdf/${versioned}` };
        }
      }
    } else {
      const url = new URL(`https://api.unpaywall.org/v2/${doiPath(doi!)}`);
      url.searchParams.set("email", mailto!);
      const result = object(await request(url.href, json));
      const locations = [result.best_oa_location, ...list(result.oa_locations)];
      link = locations.map((location) => oaLocation(location, "unpaywall")).find(Boolean);
      for (const location of locations) {
        const candidate = oaLocation(location, "unpaywall");
        const pdfUrl = string(object(location).url_for_pdf);
        if (candidate && allowsCopy(candidate.license) && pdfUrl && pdfAddress(pdfUrl)) {
          oa = { ...candidate, url: pdfUrl };
          break;
        }
      }
    }

    if (oa) {
      try {
        const file = await downloadOpenPdf(fetchExternal, oa.url, options.timeoutMs ?? 15_000);
        if (file) return { kind: "pdf", oa, file };
      } catch (error) {
        if (error instanceof Error && error.name === "TimeoutError") throw timeout();
        throw unavailable();
      }
    }
    return { kind: "link", url: link?.url ?? fallback, license: link?.license };
  }

  async function lookupReference(input: Json, userId: string, store: ScholarStore) {
    if (input.doi !== undefined) {
      const doi = normalizeDoi(segment(input.doi, 512));
      if (!doi) throw badInput();
      await reserveSearch(userId, store);
      const { cslJson } = await resolve(doi, store);
      return { item: cslJson };
    }
    const title = segment(input.title, 500);
    if (containsHangul(title)) throw badInput();
    const year = yearFilter(input.year);
    await reserveSearch(userId, store);
    const candidates = await match({ title, year });
    const best = candidates.find(({ matches }) => matches.title && matches.year !== false);
    return { item: best?.cslJson ?? null };
  }

  async function search(input: Json, userId: string, store: ScholarStore) {
    if (input.confirmed !== true) throw badInput();
    const query = segment(input.query, 250).replace(/\s+/g, " ");
    if (containsHangul(query)) throw badInput();
    const from = yearFilter(input.fromYear);
    const to = yearFilter(input.toYear);
    if (from && to && from > to) throw badInput();
    if (
      input.openAccessOnly !== undefined &&
      typeof input.openAccessOnly !== "boolean"
    )
      throw badInput();
    const type = string(input.type);
    if (input.type !== undefined && (!type || !searchTypes.includes(type)))
      throw badInput();
    const params = new URLSearchParams({ search: query, per_page: "20" });
    const filters = [
      from && `from_publication_date:${from}-01-01`,
      to && `to_publication_date:${to}-12-31`,
      input.openAccessOnly && "is_oa:true",
      type && `type:${type}`,
    ].filter(Boolean);
    if (filters.length) params.set("filter", filters.join(","));
    const key = params.toString();
    const cached = queryCache.get(key);
    if (cached && cached.expires > now().getTime())
      return { works: cached.works, cached: true };
    const requestKey = userId + ":" + key;
    const pending = searchInFlight.get(requestKey);
    if (pending) return { works: await pending, cached: true };
    const fetchWorks = (async () => {
      await reserveSearch(userId, store);
      const result = object(await openAlex(params));
      const works = list(result.results).flatMap((value) => {
        const work = searchWork(object(value));
        return work ? [work] : [];
      });
      queryCache.delete(key);
      queryCache.set(key, { expires: now().getTime() + 15 * 60 * 1000, works });
      if (queryCache.size > 256)
        queryCache.delete(queryCache.keys().next().value!);
      return works;
    })();
    searchInFlight.set(requestKey, fetchWorks);
    try {
      return { works: await fetchWorks, cached: false };
    } finally {
      searchInFlight.delete(requestKey);
    }
  }

  async function format(input: Json): Promise<FormattedReference[]> {
    if (
      !Array.isArray(input.items) ||
      typeof input.style !== "string" ||
      !styles.includes(input.style)
    )
      throw badInput();
    const style = input.style as BibliographyStyle;
    if (style !== "apa7" && style !== "ieee" && input.items.length > 30)
      throw badInput();
    const items = input.items.map((item) => {
      if (!item || typeof item !== "object" || Array.isArray(item))
        throw badInput();
      return toCsl(object(item));
    });
    const entries: FormattedReference[] = [];
    for (let offset = 0; offset < items.length; offset += 3) {
      const batch = await Promise.all(
        items
          .slice(offset, offset + 3)
          .map(async (item, index): Promise<FormattedReference> => {
            if (style === "apa7") return formatApa7(item);
            if (style === "ieee") return formatIeee(item, offset + index + 1);
            if (!item.DOI)
              return { ...formatApa7(item), fallback: "missing_doi" };
            const doi = item.DOI;
            const raw = await withCrossrefSlot(() =>
              request(
                `https://doi.org/${doiPath(doi)}`,
                text,
                {
                  Accept: `text/x-bibliography; style=${externalStyles[style]}; locale=en-US`,
                },
                true,
              ),
            );
            const value = cleanBibliography(raw ?? "");
            if (!value) throw notFound();
            return { style, text: value, parts: [{ text: value }] };
          }),
      );
      entries.push(...batch);
    }
    return entries;
  }

  return async (body: unknown, userId: string, store: ScholarStore) => {
    const input = object(body);
    switch (input.action) {
      case "resolve":
        return { work: await resolve(input.input, store) };
      case "match":
        return { candidates: await match(input) };
      case "search":
        return await search(input, userId, store);
      case "format":
        return { entries: await format(input) };
      case "fetch_oa":
        return await fetchOa(input, userId, store);
      case "reference_lookup":
        return await lookupReference(input, userId, store);
      default:
        throw badInput();
    }
  };
}
