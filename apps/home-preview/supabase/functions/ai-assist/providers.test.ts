import { expect, it } from "vitest";
import { availableModels } from "./models";
import { usageCredits, reserveCredits } from "./providers";
const flashAfterJan = () =>
  availableModels("", new Date("2026-12-01")).find(
    (m) => m.id === "gemini-4-hydrogen",
  )!;
const neonModel = () =>
  availableModels("", new Date("2026-12-01")).find(
    (m) => m.id === "gemini-4-neon",
  )!;
it("accounts for cache and reasoning exactly once", () => {
  const model = flashAfterJan();
  expect(
    usageCredits(model, {
      input: 1000,
      cached: 500,
      output: 200,
      reasoning: 50,
      cacheWrite: 0,
      known: true,
    }),
  ).toBe(2.288);
  expect(
    usageCredits(neonModel(), {
      input: 1000,
      cached: 500,
      output: 200,
      reasoning: 50,
      cacheWrite: 0,
      known: true,
    }),
  ).toBe(4.575);
  expect(() =>
    usageCredits(model, {
      input: 0,
      output: 0,
      cached: 0,
      reasoning: 0,
      cacheWrite: 0,
      known: false,
    }),
  ).toThrow("USAGE_UNCONFIRMED");
});
it("reserves enough for the full permitted output, UTF8 input, and inline media", () => {
  const model = flashAfterJan();
  const reserve = reserveCredits(model, "한글 지침", "질문", {}, 8192);
  expect(reserve).toBeGreaterThan((8192 * 7.5) / 1000);
  const withMedia = reserveCredits(
    model,
    "한글 지침",
    "질문",
    {},
    8192,
    false,
    4000,
  );
  expect(withMedia).toBeGreaterThan(reserve);
});
const generateWith = async (usageMetadata: Record<string, number>) => {
  const { generate } = await import("./providers");
  const original = globalThis.fetch;
  globalThis.fetch = (async () =>
    Response.json({
      candidates: [{ content: { parts: [{ text: '{"answer":"OK"}' }] } }],
      usageMetadata,
    })) as typeof fetch;
  try {
    return await generate({
      model: availableModels("")[0],
      system: "s",
      prompt: "p",
      schema: {},
      maxOutput: 100,
      signal: new AbortController().signal,
      apiKey: "test-key",
      projectId: "test-project",
      provider: "vertex",
    });
  } finally {
    globalThis.fetch = original;
  }
};
it("counts thinking tokens once for a response where the answer count excludes them", async () => {
  // 실제 Vertex Hydrogen 호출 기록과 같은 모양(입력 107 + 답변 9 + 생각 91 = 총 207)
  const { usage } = await generateWith({
    promptTokenCount: 107,
    candidatesTokenCount: 9,
    thoughtsTokenCount: 91,
    totalTokenCount: 207,
  });
  expect(usage).toMatchObject({ input: 107, output: 100, reasoning: 91 });
});
it("counts thinking tokens once for a response where the answer count already includes them", async () => {
  const { usage } = await generateWith({
    promptTokenCount: 107,
    candidatesTokenCount: 100,
    thoughtsTokenCount: 91,
    totalTokenCount: 207,
  });
  expect(usage.output).toBe(100);
});
it("falls back to adding thinking tokens when the total is missing", async () => {
  const { usage } = await generateWith({
    promptTokenCount: 10,
    candidatesTokenCount: 5,
    thoughtsTokenCount: 20,
  });
  expect(usage.output).toBe(25);
});
it("adds real query fees and reserves search headroom", () => {
  const model = flashAfterJan();
  const usage = {
    input: 1000,
    cached: 0,
    cacheWrite: 0,
    output: 200,
    reasoning: 0,
    known: true,
  };
  expect(
    usageCredits(model, { ...usage, searchQueries: 2 }) -
      usageCredits(model, usage),
  ).toBe(28);
  expect(
    reserveCredits(model, "s", "p", {}, 8192, true) -
      reserveCredits(model, "s", "p", {}, 8192),
  ).toBeCloseTo(224, 6);
});
it("enables actual search without a JSON schema, preserving ordinary JSON mode", async () => {
  const original = globalThis.fetch;
  const bodies: any[] = [];
  globalThis.fetch = (async (_url: any, init: any) => {
    bodies.push(JSON.parse(init.body));
    return Response.json({
      candidates: [
        {
          content: { parts: [{ text: "공식 근거" }] },
          groundingMetadata: {
            webSearchQueries: ["official search"],
            groundingChunks: [
              { web: { uri: "https://example.com", title: "공식" } },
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
  }) as typeof fetch;
  try {
    const { generate } = await import("./providers");
    const opts = {
      model: availableModels("")[0],
      system: "s",
      prompt: "p",
      schema: { type: "OBJECT" },
      maxOutput: 100,
      signal: new AbortController().signal,
      apiKey: "test",
      projectId: "test",
      provider: "vertex",
    };
    const result = await generate({ ...opts, webSearch: true, thinking: "xhigh" });
    await generate({
      ...opts,
      inlineParts: [{ mimeType: "audio/webm", data: "AAAA" }],
    });
    expect(bodies[0].tools).toEqual([{ googleSearch: {} }]);
    expect(bodies[0].generationConfig.thinkingConfig).toEqual({
      thinkingLevel: "XHIGH",
    });
    expect(bodies[0].generationConfig.responseSchema).toBeUndefined();
    expect(result.grounding?.sources).toHaveLength(1);
    expect(result.usage.searchQueries).toBe(1);
    expect(bodies[1].tools).toBeUndefined();
    expect(bodies[1].contents[0].parts[0]).toEqual({
      inlineData: { mimeType: "audio/webm", data: "AAAA" },
    });
    expect(bodies[1].generationConfig.responseMimeType).toBe(
      "application/json",
    );
  } finally {
    globalThis.fetch = original;
  }
});

it("does not bill Google search tool-result input as generated output", async () => {
  const { usage } = await generateWith({
    promptTokenCount: 100,
    candidatesTokenCount: 20,
    thoughtsTokenCount: 30,
    toolUsePromptTokenCount: 500,
    totalTokenCount: 650,
  });
  expect(usage).toMatchObject({ input: 100, output: 50, reasoning: 30 });
});
it("reads why the provider stopped so a cut-off answer is told apart from a format error", async () => {
  const { generate } = await import("./providers");
  const original = globalThis.fetch;
  globalThis.fetch = (async () =>
    Response.json({
      candidates: [
        {
          content: { parts: [{ text: '{"answer":"잘' }] },
          finishReason: "MAX_TOKENS",
        },
      ],
      usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5 },
    })) as typeof fetch;
  try {
    const result = await generate({
      model: availableModels("")[0],
      system: "s",
      prompt: "p",
      schema: {},
      maxOutput: 100,
      signal: new AbortController().signal,
      apiKey: "test-key",
      projectId: "test-project",
      provider: "vertex",
    });
    expect(result.finishReason).toBe("MAX_TOKENS");
  } finally {
    globalThis.fetch = original;
  }
});

it("parses Gemini 3.5 Transcribe audioTranscription parts with speaker diarization and timestamps", async () => {
  const { transcribeAudio } = await import("./providers");
  const { TRANSCRIBE_MODEL } = await import("./models");
  const original = globalThis.fetch;
  const bodies: any[] = [];
  globalThis.fetch = (async (_url: any, init: any) => {
    bodies.push(JSON.parse(init.body));
    return Response.json({
      candidates: [
        {
          content: {
            parts: [
              {
                audioTranscription: {
                  text: "오늘 실험 결과를 먼저 보죠.",
                  speakerLabel: "spk_0",
                  words: [{ word: "오늘", startOffset: "5.4s" }],
                },
              },
              {
                audioTranscription: {
                  text: "네, 19분 녹음 기준입니다.",
                  speakerLabel: "spk_1",
                  words: [{ word: "네,", startOffset: "65.1s" }],
                },
              },
            ],
          },
          finishReason: "STOP",
        },
      ],
      usageMetadata: {
        promptTokenCount: 2000,
        candidatesTokenCount: 300,
        totalTokenCount: 2300,
      },
    });
  }) as typeof fetch;
  try {
    const result = await transcribeAudio({
      model: TRANSCRIBE_MODEL,
      inlineParts: [{ mimeType: "audio/mp4", data: "AAAA" }],
      useConfig: true,
      signal: new AbortController().signal,
      apiKey: "test-key",
      projectId: "test-project",
      provider: "vertex",
    });
    expect(bodies[0].generationConfig.audioTranscriptionConfig).toMatchObject({
      mode: "VERBATIM",
      diarization: true,
      wordTimestamp: true,
    });
    expect(JSON.parse(result.text)).toEqual({
      segments: [
        {
          timestamp: "00:05",
          speaker: "화자 1",
          text: "오늘 실험 결과를 먼저 보죠.",
        },
        {
          timestamp: "01:05",
          speaker: "화자 2",
          text: "네, 19분 녹음 기준입니다.",
        },
      ],
    });
    expect(result.usage).toMatchObject({
      input: 2000,
      output: 300,
      known: true,
    });
  } finally {
    globalThis.fetch = original;
  }
});
