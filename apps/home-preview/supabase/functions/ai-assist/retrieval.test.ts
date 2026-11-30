import { afterEach, describe, expect, it, vi } from "vitest";
import { retrieveRelevantPassages } from "./retrieval";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Vertex AI gemini-embedding-2 semantic retrieval", () => {
  it("ranks semantically closest overflow passages using Vertex embedContent", async () => {
    const urls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        urls.push(url);
        const body = JSON.parse(String(init?.body ?? "{}"));
        const text = String(body.content?.parts?.[0]?.text ?? "");
        const values = text.includes("인터뷰 대상") || text.includes("표본")
          ? [0.99, 0.05]
          : [0.05, 0.99];
        return Response.json({
          embedding: {
            values,
            statistics: { token_count: 12 },
          },
        });
      }),
    );

    const { passages, tokens } = await retrieveRelevantPassages({
      query: "인터뷰 대상 기준이 뭐였지?",
      chunks: [
        {
          id: "m1:0",
          kind: "meetings",
          title: "미팅 · 1차",
          text: "날씨와 일정 조정에 대해 가볍게 이야기했습니다. " + "가".repeat(60),
        },
        {
          id: "m2:0",
          kind: "meetings",
          title: "미팅 · 2차",
          text: "교수님이 대학원생 12명 표본으로 인터뷰 기준을 좁히라고 하셨습니다.",
        },
      ],
      maxChars: 2000,
      provider: "vertex",
      projectId: "proj-1",
      apiKey: "vertex-key",
      signal: new AbortController().signal,
    });

    expect(urls[0]).toContain(
      "https://aiplatform.googleapis.com/v1/projects/proj-1/locations/global/publishers/google/models/gemini-embedding-2:embedContent",
    );
    expect(tokens).toBe(36);
    expect(passages).toHaveLength(2);
    expect(passages[0].id).toBe("m2:0");
    expect(passages[0].title).toContain("관련 발췌");
  });

  it("falls back to lexical ranking when Vertex embedContent fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("unavailable", { status: 503 })),
    );

    const { passages, tokens } = await retrieveRelevantPassages({
      query: "비교 기준 수정",
      chunks: [
        {
          id: "a:0",
          kind: "meetings",
          title: "미팅 · 예전",
          text: "다른 주제로 한 시간 동안 이야기한 기록입니다. " + "나".repeat(50),
        },
        {
          id: "b:0",
          kind: "feedback",
          title: "피드백 · 비교 기준",
          text: "비교 기준 다섯 개를 세 개로 수정해 주세요. " + "다".repeat(50),
        },
      ],
      maxChars: 2000,
      provider: "vertex",
      projectId: "proj-1",
      apiKey: "vertex-key",
      signal: new AbortController().signal,
    });

    expect(tokens).toBe(0);
    expect(passages[0].id).toBe("b:0");
  });
});
