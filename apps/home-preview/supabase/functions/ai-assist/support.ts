// 인용 근거 대조(citation_support). 기획서 5.C 검사 4·5.
// 원문은 서버가 문장 번호로 나누고, 모델은 번호와 판정만 돌려줍니다. 화면에 보일 근거 문장은
// 서버가 번호로 원문에서 꺼내므로 모델이 지어낸 인용문이 들어갈 수 없습니다.
// 이 파일은 다른 파일을 불러오지 않습니다(서버 함수와 테스트가 같은 코드를 씁니다).

export interface SourceSentence {
  index: number;
  page: number | null;
  text: string;
}
export interface SupportClaim {
  id: string;
  text: string;
}
export type SubclaimStatus =
  | "supported"
  | "unsupported"
  | "contradicted"
  | "unclear";
export type SupportVerdict = "supported" | "partial" | "contradicted" | "review";
export interface SupportEvidence {
  index: number;
  page: number | null;
  text: string;
}
export interface SupportSubclaim {
  text: string;
  status: SubclaimStatus;
  note: string;
  evidence: SupportEvidence[];
}
export interface SupportClaimResult {
  claimId: string;
  verdict: SupportVerdict;
  subclaims: SupportSubclaim[];
}
export interface SupportResult {
  /** full: 받은 원문 전체를 문장으로 나눠 보냄. partial: 문장 수 상한에서 잘림 */
  scope: "full" | "partial";
  sentenceCount: number;
  claims: SupportClaimResult[];
}

export const SUPPORT_MAX_SENTENCES = 2000;
export const SUPPORT_MAX_CLAIMS = 20;
const MAX_EVIDENCE = 3;
const NOTE_LIMIT = 300;
const SUBCLAIM_LIMIT = 300;

// 원문 쪽 표식은 화면의 PDF 추출(src/lib/pdf-text.ts)과 같은 형식입니다.
const PAGE_MARK = /^\[(\d{1,4})쪽\]\s*$/u;
// 마침표 뒤에 와도 문장이 끝나지 않는 약어
const ABBREVIATION =
  /(?:\bet al|\be\.g|\bi\.e|\bcf|\bvs|\bFig|\bFigs|\bEq|\bEqs|\bTab|\bNo|\bVol|\bpp?|\bch|\bSec|\bDr|\bMr|\bMs|\bProf|\bapprox|\bca|\bresp|\b[A-Z])\.$/u;

function joinLines(text: string) {
  return text
    // 줄 끝 하이픈은 지우지 않습니다(English-to-German 같은 복합어가 붙어 버림).
    .replace(/(\p{Ll})-\n(\p{Ll})/gu, "$1-$2")
    .replace(/\s+/gu, " ")
    .trim();
}

function splitPage(text: string): string[] {
  const pieces = joinLines(text).split(
    /(?<=[.!?。？！]["”’)]?)\s+(?=["“‘(\[]?[\p{Lu}\p{Lo}\d])/u,
  );
  const merged: string[] = [];
  for (const piece of pieces) {
    const last = merged[merged.length - 1];
    // PDF 글자 추출이 소수를 "3 . 5"처럼 띄운 경우만 같은 문장으로 잇고, "2024. 120" 같은 문장 경계는 유지합니다.
    const decimal = last !== undefined && /\d\s+\.$/u.test(last) && /^\d/u.test(piece);
    if (
      last !== undefined &&
      (decimal || ABBREVIATION.test(last) || last.length < 12)
    )
      merged[merged.length - 1] = `${last} ${piece}`;
    else merged.push(piece);
  }
  return merged.filter((sentence) => sentence.length >= 2);
}

/** 쪽 표식이 있는 원문을 번호 붙은 문장 배열로 나눕니다. 번호는 1부터 셉니다. */
export function splitSourceSentences(
  source: string,
  max = SUPPORT_MAX_SENTENCES,
): { sentences: SourceSentence[]; truncated: boolean } {
  const pages: { page: number | null; lines: string[] }[] = [];
  let sawMark = false;
  for (const line of source.replace(/\r\n?/gu, "\n").split("\n")) {
    const mark = PAGE_MARK.exec(line.trim());
    if (mark) {
      sawMark = true;
      pages.push({ page: Number(mark[1]), lines: [] });
    } else if (pages.length) pages[pages.length - 1].lines.push(line);
    else pages.push({ page: null, lines: [line] });
  }
  const sentences: SourceSentence[] = [];
  for (const { page, lines } of pages) {
    // 쪽 표식 앞에 붙은 안내 문구(읽지 못한 쪽 목록 등)는 원문이 아닙니다.
    if (sawMark && page === null) continue;
    for (const text of splitPage(lines.join("\n"))) {
      if (sentences.length >= max) return { sentences, truncated: true };
      sentences.push({ index: sentences.length + 1, page, text });
    }
  }
  return { sentences, truncated: false };
}

/** 모델에 보낼 원문 문장 목록 */
export function formatSentences(sentences: readonly SourceSentence[]) {
  return sentences
    .map(({ index, page, text }) =>
      page === null ? `S${index} ${text}` : `S${index} (${page}쪽) ${text}`,
    )
    .join("\n");
}

/** 모델에 보낼 점검할 주장 목록 */
export function formatClaims(claims: readonly SupportClaim[]) {
  return claims.map(({ id, text }) => `[${id}] ${text}`).join("\n");
}

export const supportSchema = {
  type: "object",
  properties: {
    results: {
      type: "array",
      items: {
        type: "object",
        properties: {
          claimId: { type: "string" },
          subclaims: {
            type: "array",
            items: {
              type: "object",
              properties: {
                text: { type: "string" },
                status: {
                  type: "string",
                  enum: ["supported", "unsupported", "contradicted", "unclear"],
                },
                sentences: { type: "array", items: { type: "integer" } },
                note: { type: "string" },
              },
              required: ["text", "status", "sentences", "note"],
            },
          },
        },
        required: ["claimId", "subclaims"],
      },
    },
  },
  required: ["results"],
};

const STATUSES = new Set<SubclaimStatus>([
  "supported",
  "unsupported",
  "contradicted",
  "unclear",
]);

const clip = (value: unknown, limit: number) =>
  typeof value === "string" ? value.trim().slice(0, limit) : "";

/** 세부 단언 판정으로 주장 전체 판정을 정합니다(모델의 종합 판정은 받지 않음). */
export function claimVerdict(subclaims: readonly SupportSubclaim[]): SupportVerdict {
  if (!subclaims.length) return "review";
  if (subclaims.some(({ status }) => status === "contradicted"))
    return "contradicted";
  const supported = subclaims.filter(
    ({ status }) => status === "supported",
  ).length;
  if (supported === subclaims.length) return "supported";
  if (supported > 0) return "partial";
  return "review";
}

/**
 * 모델 응답을 검사해 화면에 보낼 결과로 바꿉니다.
 * - 보내지 않은 주장·문장 번호는 버립니다.
 * - '뒷받침함'과 '원문과 다름'은 근거 문장이 있어야 합니다. 없으면 '판단이 어려움'으로 내립니다.
 * - 근거 문장은 번호로 원문에서 꺼냅니다.
 */
export function normalizeSupport(
  data: unknown,
  claims: readonly SupportClaim[],
  sentences: readonly SourceSentence[],
  truncated: boolean,
): SupportResult {
  const byIndex = new Map(sentences.map((s) => [s.index, s]));
  const rows =
    data && typeof data === "object" && Array.isArray((data as { results?: unknown }).results)
      ? ((data as { results: unknown[] }).results)
      : [];
  const found = new Map<string, unknown[]>();
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const { claimId, subclaims } = row as { claimId?: unknown; subclaims?: unknown };
    if (typeof claimId !== "string" || found.has(claimId)) continue;
    found.set(claimId, Array.isArray(subclaims) ? subclaims : []);
  }
  return {
    scope: truncated ? "partial" : "full",
    sentenceCount: sentences.length,
    claims: claims.map(({ id }) => {
      const subclaims = (found.get(id) ?? [])
        .slice(0, 6)
        .flatMap((value): SupportSubclaim[] => {
          if (!value || typeof value !== "object") return [];
          const item = value as Record<string, unknown>;
          const text = clip(item.text, SUBCLAIM_LIMIT);
          if (!text) return [];
          let status = STATUSES.has(item.status as SubclaimStatus)
            ? (item.status as SubclaimStatus)
            : "unclear";
          const evidence = [
            ...new Set(
              Array.isArray(item.sentences)
                ? item.sentences.filter(
                    (n): n is number => Number.isInteger(n) && byIndex.has(n),
                  )
                : [],
            ),
          ]
            .slice(0, MAX_EVIDENCE)
            .map((n) => ({ ...byIndex.get(n)! }));
          if (
            (status === "supported" || status === "contradicted") &&
            !evidence.length
          )
            status = "unclear";
          return [{ text, status, note: clip(item.note, NOTE_LIMIT), evidence }];
        });
      return { claimId: id, verdict: claimVerdict(subclaims), subclaims };
    }),
  };
}
