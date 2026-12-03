import type { OpenAccess } from "../../../src/lib/scholar/index.ts";

export const OPEN_PDF_LIMIT = 30 * 1024 * 1024;
export const arxivIdPattern =
  /^((?:\d{4}\.\d{4,5}|[a-z][a-z.-]*\/\d{7})(?:v\d+)?)$/i;

// Fetch only from known scholarly hosts, including on redirects. Other
// repositories remain available as external links.
const pdfHosts = new Set([
  "arxiv.org",
  "export.arxiv.org",
  "journals.plos.org",
  "www.nature.com",
  "link.springer.com",
  "www.mdpi.com",
  "www.frontiersin.org",
  "pmc.ncbi.nlm.nih.gov",
  "europepmc.org",
  "elifesciences.org",
  "www.science.org",
  "onlinelibrary.wiley.com",
  "www.tandfonline.com",
  "pubs.acs.org",
  "pubs.rsc.org",
  "dl.acm.org",
  "ieeexplore.ieee.org",
  "www.sciencedirect.com",
  "www.cell.com",
  "www.cambridge.org",
  "academic.oup.com",
]);

export function pdfAddress(value: string): URL | undefined {
  try {
    const url = new URL(value);
    if (
      url.protocol === "https:" &&
      !url.port &&
      !url.username &&
      !url.password &&
      pdfHosts.has(url.hostname)
    )
      return url;
  } catch {
    return;
  }
}

const ccBy = /^cc-by(?:-nc(?:-sa|-nd)?|-sa|-nd)?(?:[- ](?:[1-4]\.0|2\.5))?$/i;
export function allowsCopy(value: string | null | undefined) {
  return !!value && (ccBy.test(value) || /^cc0(?:[- ]1\.0)?$/i.test(value));
}

export function arxivLicense(html: string) {
  const link = html.match(
    /<div\b[^>]*class=["']abs-license["'][^>]*>\s*<a\b[^>]*href=["']([^"']+)["']/i,
  )?.[1];
  if (!link) return null;
  const cc = link.match(
    /^https?:\/\/creativecommons\.org\/(?:licenses\/(by(?:-nc(?:-sa|-nd)?|-sa|-nd)?)\/([1-4]\.0|2\.5)|publicdomain\/zero\/(1\.0))\/?$/i,
  );
  if (cc) return cc[3] ? "cc0-1.0" : `cc-${cc[1].toLowerCase()}-${cc[2]}`;
  if (
    /^https?:\/\/arxiv\.org\/licenses\/nonexclusive-distrib\/1\.0\/?$/i.test(
      link,
    )
  )
    return "arxiv-nonexclusive-distrib-1.0";
  return null;
}

export type OpenPdfResult =
  | { kind: "link"; url: string; license?: string | null }
  | { kind: "pdf"; oa: OpenAccess; file: Blob };

export async function downloadOpenPdf(
  fetchExternal: typeof fetch,
  address: string,
  timeoutMs: number,
): Promise<Blob | undefined> {
  let url = pdfAddress(address);
  const signal = AbortSignal.timeout(timeoutMs);
  for (let hop = 0; url && hop <= 4; hop++) {
    const response = await fetchExternal(url, {
      signal,
      redirect: "manual",
      headers: { Accept: "application/pdf" },
    });
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get("Location");
      await response.body?.cancel();
      url = location ? pdfAddress(new URL(location, url).href) : undefined;
      continue;
    }
    if (
      response.status !== 200 ||
      !response.body ||
      response.headers
        .get("Content-Type")
        ?.split(";")[0]
        .trim()
        .toLowerCase() !== "application/pdf" ||
      Number(response.headers.get("Content-Length")) > OPEN_PDF_LIMIT
    ) {
      await response.body?.cancel();
      return;
    }
    const reader = response.body.getReader();
    const chunks: ArrayBuffer[] = [];
    let total = 0;
    const signature = [37, 80, 68, 70, 45]; // %PDF-
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (total + value.length > OPEN_PDF_LIMIT) return;
        for (let i = 0; i < value.length && i + total < signature.length; i++)
          if (value[i] !== signature[i + total]) return;
        total += value.length;
        chunks.push(value.slice().buffer);
      }
      if (total >= signature.length)
        return new Blob(chunks, { type: "application/pdf" });
    } finally {
      await reader.cancel().catch(() => {});
      reader.releaseLock();
    }
    return;
  }
}
