import { createClient } from "https://esm.sh/@supabase/supabase-js@2.118.0";
import { allowedOrigins } from "../project-invite/origins.ts";
import type { CslItem, OpenAccess } from "../../../src/lib/scholar/index.ts";
import {
  createScholarService,
  ScholarError,
  type ScholarStore,
} from "./service.ts";

const origins = allowedOrigins(Deno.env.get("ALLOWED_ORIGINS"));
const scholar = createScholarService({
  mailto: Deno.env.get("SCHOLAR_MAILTO"),
  openAlexKey: Deno.env.get("OPENALEX_API_KEY"),
});
const authOptions = { persistSession: false, autoRefreshToken: false };

interface CacheRow {
  doi: string;
  openalex_id: string | null;
  csl_json: CslItem;
  oa: OpenAccess | null;
  source: "doi" | "crossref" | "openalex";
  fetched_at: string;
}

Deno.serve(async (request) => {
  const origin = request.headers.get("Origin") ?? "";
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": origin,
    Vary: "Origin",
    "Access-Control-Expose-Headers": "X-Scholar-OA",
    "Access-Control-Allow-Headers":
      "authorization,apikey,content-type,x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };
  const reply = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers });
  const fail = (status: number, code: string, error: string) =>
    reply(status, { code, error });
  if (!origins.includes(origin))
    return new Response("Origin not allowed", { status: 403 });
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers });
  if (request.method !== "POST")
    return fail(405, "bad_request", "요청 방식을 확인해 주세요.");
  const authorization = request.headers.get("Authorization") ?? "";
  if (!authorization.startsWith("Bearer "))
    return fail(401, "unauthorized", "다시 로그인해 주세요.");

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anonKey || !serviceKey)
      return fail(503, "unavailable", "서지 서비스를 사용할 수 없어요.");
    const client = createClient(url, anonKey, {
      global: { headers: { Authorization: authorization } },
      auth: authOptions,
    });
    const { data: auth, error: authError } = await client.auth.getUser();
    if (authError || !auth.user)
      return fail(401, "unauthorized", "다시 로그인해 주세요.");

    let input: unknown;
    try {
      const sizeLimit = 128 * 1024;
      if (Number(request.headers.get("Content-Length")) > sizeLimit)
        throw new Error();
      const value = await request.text();
      if (new TextEncoder().encode(value).byteLength > sizeLimit)
        throw new Error();
      input = JSON.parse(value);
    } catch {
      return fail(
        400,
        "bad_request",
        "서지 조회에 필요한 입력을 확인해 주세요.",
      );
    }

    const service = createClient(url, serviceKey, { auth: authOptions });
    const store: ScholarStore = {
      async readWork(doi) {
        const { data, error } = await client
          .from("rms_work_cache")
          .select("*")
          .eq("doi", doi)
          .maybeSingle<CacheRow>();
        if (error) throw error;
        if (data)
          return {
            doi: data.doi,
            cacheDoi: data.doi,
            cslJson: data.csl_json,
            oa: data.oa ?? undefined,
            openAlexId: data.openalex_id ?? undefined,
            source: data.source,
            verifiedAt: data.fetched_at,
          };
      },
      async writeWork(work) {
        const { data: inserted, error } = await service.from("rms_work_cache").upsert(
          {
            doi: work.doi,
            csl_json: work.cslJson,
            oa: work.oa ?? null,
            openalex_id: work.openAlexId ?? null,
            source: work.source,
            fetched_at: work.verifiedAt,
          },
          { onConflict: "doi", ignoreDuplicates: true },
        ).select("doi");
        if (error) throw error;
        if (!inserted?.length && (work.oa || work.openAlexId)) {
          const update = service
            .from("rms_work_cache")
            .update({
              oa: work.oa ?? null,
              openalex_id: work.openAlexId ?? null,
            })
            .eq("doi", work.doi)
            .is("oa", null);
          const { error: enrichmentError } = await (
            work.oa ? update : update.is("openalex_id", null)
          );
          if (enrichmentError) throw enrichmentError;
        }
      },
      async reserveSearch(userId) {
        const { data, error } = await service.rpc("rms_take_scholar_search", {
          p_user_id: userId,
        });
        if (error) throw error;
        return data === true;
      },
    };
    const result = await scholar(input, auth.user.id, store);
    if ("kind" in result && result.kind === "pdf") {
      return new Response(result.file, {
        headers: {
          ...headers,
          "Content-Type": "application/pdf",
          "X-Scholar-OA": encodeURIComponent(JSON.stringify(result.oa)),
          "Cache-Control": "no-store",
        },
      });
    }
    return reply(200, result);
  } catch (error) {
    if (error instanceof ScholarError)
      return fail(error.status, error.code, error.message);
    return fail(
      500,
      "unavailable",
      "서지 서비스에 연결하지 못했어요. 다시 시도해 주세요.",
    );
  }
});
