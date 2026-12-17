import { t } from "@/lib/i18n";
import { supabase } from "../supabase";
import type {
  BibliographyStyle,
  CslItem,
  FormattedReference,
  MatchedWork,
  OpenAccess,
  ResolvedWork,
  SearchWork,
} from ".";

type OpenPdfInput = { doi: string; arxivId?: never } | { arxivId: string; doi?: never };
type OpenPdfResponse =
  | { kind: "link"; url: string; license?: string | null }
  | { kind: "pdf"; file: Blob; oa: OpenAccess };

interface Requests {
  fetch_oa: OpenPdfInput;
  reference_lookup: { doi: string } | { title: string; year?: number };
  resolve: { input: string };
  match: { title: string; authorFamily?: string; year?: number };
  search: {
    query: string;
    confirmed: true;
    fromYear?: number;
    toYear?: number;
    openAccessOnly?: boolean;
    type?:
      | "article"
      | "dissertation"
      | "preprint"
      | "book"
      | "book-chapter"
      | "review"
      | "report"
      | "dataset";
  };
  format: { items: readonly CslItem[]; style: BibliographyStyle };
}

interface Responses {
  fetch_oa: OpenPdfResponse;
  reference_lookup: { item: CslItem | null };
  resolve: { work: ResolvedWork };
  match: { candidates: MatchedWork[] };
  search: { works: SearchWork[]; cached: boolean };
  format: { entries: FormattedReference[] };
}

export function scholarErrorMessage(code: string) {
  if (code === "offline") return t("서지 조회는 온라인에서만 돼요");
  switch (code) {
    case "bad_request":
      return t("서지 조회에 필요한 입력을 확인해 주세요.");
    case "unauthorized":
      return t("로그인이 만료됐어요. 다시 로그인해 주세요.");
    case "not_found":
      return t("서지 정보를 찾지 못했어요. 제목이나 DOI를 확인해 주세요.");
    case "limit_exceeded":
      return t("오늘의 논문 검색 30회를 모두 사용했어요.");
    case "rate_limited":
      return t(
        "외부 서지 서비스에 요청이 몰렸어요. 잠시 뒤 다시 시도해 주세요.",
      );
    case "timeout":
      return t("서지 서비스의 응답이 늦어지고 있어요. 다시 시도해 주세요.");
    default:
      return t("서지 서비스에 연결하지 못했어요. 다시 시도해 주세요.");
  }
}

export class ScholarRequestError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export async function requestScholar<Action extends keyof Requests>(
  mode: "preview" | "connected",
  request: { action: Action } & Requests[Action],
  signal?: AbortSignal,
): Promise<Responses[Action]> {
  if (mode === "preview" || !supabase) {
    throw new ScholarRequestError(
      "offline",
      scholarErrorMessage("offline"),
    );
  }
  const { data, error, response } = await supabase.functions.invoke<Responses[Action]>(
    "scholar",
    { body: request, signal },
  );
  if (error || !data) {
    let code = error?.context?.status === 401 ? "unauthorized" : "unavailable";
    try {
      const value = (await error?.context?.json())?.code;
      if (typeof value === "string") code = value;
    } catch {
      // Keep the HTTP fallback when the response has no JSON body.
    }
    throw new ScholarRequestError(code, scholarErrorMessage(code));
  }
  if (request.action === "fetch_oa" && data instanceof Blob) {
    try {
      const header = response?.headers.get("X-Scholar-OA");
      if (!header) throw new Error();
      const oa = JSON.parse(decodeURIComponent(header)) as OpenAccess;
      if (!oa.url || !oa.license || !oa.source) throw new Error();
      const result: OpenPdfResponse = { kind: "pdf", file: data, oa };
      return result as Responses[Action];
    } catch {
      throw new ScholarRequestError("unavailable", scholarErrorMessage("unavailable"));
    }
  }
  return data;
}
