import { afterEach, expect, it, vi } from "vitest";
const researchId = "11111111-1111-4111-8111-111111111111",
  runId = "22222222-2222-4222-8222-222222222222";
afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});
async function endpoint(
  calendar = false,
  modelOutput?: unknown,
  override?: (url: string) => Response | undefined,
) {
  let handler: (request: Request) => Promise<Response>;
  const calls: { url: string; body: any; headers: Headers }[] = [];
  vi.stubGlobal("Deno", {
    env: {
      get: (key: string) =>
        (
          ({
            SUPABASE_URL: "https://test.supabase.co",
            SUPABASE_ANON_KEY: "public-key",
            SUPABASE_SERVICE_ROLE_KEY: "server-key",
            GEMINI_API_KEY: "test-google-key",
            GEMINI_PROVIDER: "vertex",
            GEMINI_PROJECT_ID: "project",
          }) as Record<string, string>
        )[key],
    },
    serve: (fn: any) => {
      handler = fn;
    },
  });
  vi.stubGlobal("fetch", async (input: any, init: any = {}) => {
    const url = String(input),
      body = init.body ? JSON.parse(init.body) : undefined,
      headers = new Headers(init.headers);
    calls.push({ url, body, headers });
    const replaced = override?.(url);
    if (replaced) return replaced;
    if (url.endsWith("/auth/v1/user"))
      return Response.json({
        id: "33333333-3333-4333-8333-333333333333",
        email_confirmed_at: "2026-01-01",
        user_metadata: {
          preferences: { instructions: "PRIVATE INSTRUCTIONS" },
        },
      });
    if (url.includes("/rpc/"))
      return Response.json(
        url.endsWith("rms_ai_start")
          ? { run_id: runId, held: true }
          : url.endsWith("rms_ai_complete")
            ? { settled: true, closed: true, charged: 14.1, accepted: true }
            : url.endsWith("rms_ai_begin_v2")
              ? runId
              : true,
      );
    if (url.includes("/rms_ai_credit_ledger"))
      return Response.json([{ amount: -14.1 }]);
    if (url.includes("/rms_researches"))
      return Response.json([
        { data: { name: "PRIVATE RESEARCH", purpose: "PRIVATE PURPOSE" } },
      ]);
    if (url.includes("/rms_records"))
      return Response.json(
        calendar
          ? [
              {
                id: "44444444-4444-4444-8444-444444444444",
                kind: "meetings",
                data: {
                  title: "미팅",
                  date: "2026-11-20",
                  time: "14:00",
                  status: "preparing",
                },
              },
            ]
          : [],
      );
    if (url.includes("aiplatform.googleapis.com"))
      return Response.json({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: modelOutput !== undefined ? JSON.stringify(modelOutput) : calendar
                    ? '\u007b"answer":"11월 20일 14:00에 미팅이 있어요 [근거 1]."\u007d'
                    : "공식 표준이에요.",
                },
              ],
            },
            groundingMetadata: {
              webSearchQueries: ["official standard"],
              groundingChunks: [
                {
                  web: { uri: "https://www.w3.org/TR/WCAG22/", title: "WCAG" },
                },
              ],
            },
          },
        ],
        usageMetadata: {
          promptTokenCount: 10,
          candidatesTokenCount: 10,
          totalTokenCount: 20,
        },
      });
    throw new Error("Unexpected route: " + url);
  });
  await import("./index.ts");
  return { handler: handler!, calls };
}
it("uses the real Google tool and never sends research/profile/history in a web request", async () => {
  const { handler, calls } = await endpoint();
  const response = await handler(
    new Request("https://test.supabase.co/functions/v1/ai-assist", {
      method: "POST",
      headers: {
        Authorization: "Bearer user-token",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        mode: "ask_research",
        researchId,
        clientRunId: runId,
        question: "공식 표준을 검색해 줘",
        sourceText: "",
        webSearch: true,
      }),
    }),
  );
  expect(response.status).toBe(200);
  const result = await response.json();
  expect(result.webGrounding.sources).toHaveLength(1);
  expect(result.answer).toContain("공식 표준");
  const provider = calls.find((call) =>
    call.url.includes("aiplatform.googleapis.com"),
  )!;
  expect(provider.body.tools).toEqual([{ googleSearch: {} }]);
  expect(JSON.stringify(provider.body)).not.toContain("PRIVATE");
  expect(provider.body.generationConfig.responseSchema).toBeUndefined();
  expect(calls.some((call) => call.url.includes("/rms_researches"))).toBe(
    false,
  );
  const finish = calls.find((call) => call.url.endsWith("rms_ai_complete"))!;
  expect(finish.body.p_contexts).toEqual([]);
  expect(finish.body.p_output.webGrounding.sources).toHaveLength(1);
});
it("loads calendar through the caller's RLS token and returns actual source snapshots", async () => {
  const { handler, calls } = await endpoint(true);
  const response = await handler(
    new Request("https://test.supabase.co/functions/v1/ai-assist", {
      method: "POST",
      headers: {
        Authorization: "Bearer user-token",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        mode: "ask_research",
        researchId,
        clientRunId: runId,
        question: "다음 일정은?",
        sourceText: "",
        calendar: true,
        history: [{ role: "user", text: "PRIVATE HISTORY" }],
      }),
    }),
  );
  expect(response.status).toBe(200);
  const result = await response.json();
  expect(result.contexts[0].text).toContain("2026-11-20");
  const records = calls.find((call) => call.url.includes("/rms_records"))!;
  expect(records.headers.get("Authorization")).toBe("Bearer user-token");
  expect(records.headers.get("apikey")).toBe("public-key");
  const provider = calls.find((call) =>
    call.url.includes("aiplatform.googleapis.com"),
  )!;
  expect(JSON.stringify(provider.body)).not.toContain("PRIVATE");
  expect(provider.body.tools).toBeUndefined();
  expect(provider.body.generationConfig.responseSchema).toBeDefined();
});
it("reads the whole research through the caller's RLS token even when nothing is attached", async () => {
  const { handler, calls } = await endpoint(true);
  const response = await handler(
    new Request("https://test.supabase.co/functions/v1/ai-assist", {
      method: "POST",
      headers: {
        Authorization: "Bearer user-token",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        mode: "ask_research",
        researchId,
        clientRunId: runId,
        question: "다음 미팅이 언제야?",
      }),
    }),
  );
  expect(response.status).toBe(200);
  const result = await response.json();
  // 응답과 실행 기록에는 어떤 기록을 읽었는지만 남기고 본문은 다시 저장하지 않는다.
  expect(result.contexts).toEqual([
    {
      id: "44444444-4444-4444-8444-444444444444",
      kind: "meetings",
      title: "미팅 · 미팅",
    },
  ]);
  const records = calls.find((call) => call.url.includes("/rms_records"))!;
  expect(records.headers.get("Authorization")).toBe("Bearer user-token");
  expect(records.url).toContain("documents");
  expect(records.url).not.toContain("conversations");
  expect(records.url).not.toContain("aiCandidates");
  const provider = calls.find((call) =>
    call.url.includes("aiplatform.googleapis.com"),
  )!;
  expect(JSON.stringify(provider.body)).toContain("2026-11-20");
  const finish = calls.find((call) => call.url.endsWith("rms_ai_complete"))!;
  expect(JSON.stringify(finish.body.p_contexts)).not.toContain("2026-11-20");
});
it("tells the student what is missing when a request has no record to work on", async () => {
  const { handler, calls } = await endpoint();
  const response = await handler(
    new Request("https://test.supabase.co/functions/v1/ai-assist", {
      method: "POST",
      headers: {
        Authorization: "Bearer user-token",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        mode: "organize_meeting",
        researchId,
        clientRunId: runId,
        question: "최근 미팅 정리해 줘",
      }),
    }),
  );
  expect(response.status).toBe(409);
  expect((await response.json()).error.message ?? "").toContain("미팅");
  expect(
    calls.some((call) => call.url.includes("aiplatform.googleapis.com")),
  ).toBe(false);
});

it("sends only picked citation_uncited candidates and settles the run through the existing credit path", async () => {
  const sentence = { index: 1, text: "쓰기 도구는 연구 시간을 절반으로 줄여요." };
  const { handler, calls } = await endpoint(false, {
    results: [
      { index: 1, reason: "causal", note: "실험 근거를 확인해 보세요.", text: "PRIVATE INVENTED" },
      { index: 91, reason: "statistic", note: "보내지 않은 문장" },
    ],
  });
  const response = await handler(new Request("https://test.supabase.co/functions/v1/ai-assist", {
    method: "POST",
    headers: { Authorization: "Bearer user-token", "Content-Type": "application/json" },
    body: JSON.stringify({
      mode: "citation_uncited", researchId, clientRunId: runId,
      sentences: [sentence], totalCount: 1,
      sourceText: "PRIVATE MANUSCRIPT", question: "PRIVATE QUESTION",
      history: [{ role: "user", text: "PRIVATE HISTORY" }],
    }),
  }));
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({
    model: "gemini-4-hydrogen", creditsUsed: 14.1,
    uncited: {
      scope: "full", sentenceCount: 1, totalCount: 1,
      rows: [{ ...sentence, reason: "causal", note: "실험 근거를 확인해 보세요." }],
    },
  });
  const provider = calls.find((call) => call.url.includes("aiplatform.googleapis.com"))!;
  expect(JSON.parse(provider.body.contents[0].parts[0].text)).toEqual({
    task: "citation_uncited", sentences: [sentence],
  });
  expect(JSON.stringify(provider.body)).not.toContain("PRIVATE");
  expect(calls.some(({ url }) => /rms_researches|rms_records/.test(url))).toBe(false);
  expect(calls.find(({ url }) => url.endsWith("rms_ai_start"))?.body).toMatchObject({
    p_mode: "citation_uncited", p_model: "gemini-4-hydrogen", p_thinking: "low",
  });
  const complete = calls.find(({ url }) => url.endsWith("rms_ai_complete"))!;
  expect(complete.body.p_contexts).toEqual([]);
  expect(JSON.stringify(complete.body.p_output)).not.toContain(sentence.text);
});

it("tells the screen how long to wait on the per-minute limit, apart from monthly credits", async () => {
  const { handler, calls } = await endpoint(false, undefined, (url) =>
    url.endsWith("rms_ai_start")
      ? Response.json(
          {
            code: "P0001",
            message: "AI 사용 한도에 도달했습니다. 잠시 뒤 다시 시도해 주세요.",
          },
          { status: 400 },
        )
      : undefined,
  );
  const response = await handler(
    new Request("https://test.supabase.co/functions/v1/ai-assist", {
      method: "POST",
      headers: {
        Authorization: "Bearer user-token",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        mode: "ask_research",
        researchId,
        clientRunId: runId,
        question: "이번 주에 끝낼 일",
      }),
    }),
  );
  expect(response.status).toBe(429);
  expect((await response.json()).error).toMatchObject({
    code: "RATE_LIMITED",
    retryAfter: 60,
  });
  expect(
    calls.some((call) => call.url.includes("aiplatform.googleapis.com")),
  ).toBe(false);
});

it("sends today's date in Korea time with a research question", async () => {
  const { handler, calls } = await endpoint(true);
  const response = await handler(
    new Request("https://test.supabase.co/functions/v1/ai-assist", {
      method: "POST",
      headers: {
        Authorization: "Bearer user-token",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        mode: "ask_research",
        researchId,
        clientRunId: runId,
        question: "이번 주에 끝낼 일",
      }),
    }),
  );
  expect(response.status).toBe(200);
  const provider = calls.find((call) =>
    call.url.includes("aiplatform.googleapis.com"),
  )!;
  const payload = JSON.parse(provider.body.contents[0].parts[0].text);
  const today = new Date(Date.now() + 9 * 3600 * 1000)
    .toISOString()
    .slice(0, 10);
  expect(payload.today.date).toBe(today);
  expect(payload.today.weekStart <= today && today <= payload.today.weekEnd).toBe(
    true,
  );
  expect(JSON.stringify(provider.body.systemInstruction ?? provider.body)).toContain(
    "today는 한국 시간",
  );
});
