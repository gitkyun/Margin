import { expect, it } from "vitest";
import { availableModels, embeddingUrl, generationUrl } from "./models";

it("offers five Google models, defaults to Gemini 4 Neon, and maps per-model thinking efforts", () => {
  const models = availableModels();
  expect(models).toHaveLength(5);
  expect(models.every((m) => m.provider === "google")).toBe(true);
  expect(models[0].id).toBe("gemini-4-neon");
  expect(models.filter((m) => m.recommended).map((m) => m.id)).toEqual([
    "gemini-4-neon",
  ]);
  const byId = Object.fromEntries(models.map((m) => [m.id, m]));
  expect(byId["gemini-4-neon"].thinking).toEqual([
    "low",
    "medium",
    "high",
    "xhigh",
  ]);
  expect(byId["gemini-4-hydrogen"].thinking).toEqual([
    "low",
    "medium",
    "high",
    "xhigh",
  ]);
  expect(byId["gemini-4-carbon"].thinking).toEqual(["low", "medium", "high"]);
  expect(byId["gemini-4-argon"].thinking).toEqual(["low", "medium", "high"]);
  expect(byId["gemini-3.8-flash"].thinking).toEqual([
    "minimal",
    "low",
    "medium",
    "high",
  ]);
});

it("moves GEMINI_MODEL override to index 0 when configured", () => {
  const models = availableModels("gemini-4-hydrogen");
  expect(models[0].id).toBe("gemini-4-hydrogen");
});

it("switches published introductory prices on their expiry dates", () => {
  const beforeDec = Object.fromEntries(
    availableModels("", new Date("2026-11-30T23:59:59Z")).map((m) => [
      m.id,
      m,
    ]),
  );
  const afterDec = Object.fromEntries(
    availableModels("", new Date("2026-12-01T00:00:00Z")).map((m) => [m.id, m]),
  );
  const beforeJan = Object.fromEntries(
    availableModels("", new Date("2026-12-31T23:59:59Z")).map((m) => [
      m.id,
      m,
    ]),
  );
  const afterJan = Object.fromEntries(
    availableModels("", new Date("2027-01-01T00:00:00Z")).map((m) => [m.id, m]),
  );
  expect(beforeDec["gemini-4-carbon"].inputPrice).toBe(2);
  expect(afterDec["gemini-4-carbon"].inputPrice).toBe(4);
  expect(beforeJan["gemini-3.8-flash"].inputPrice).toBe(0.75);
  expect(afterJan["gemini-3.8-flash"].inputPrice).toBe(1.5);
  expect(afterDec["gemini-4-neon"].inputPrice).toBe(3);
  expect(afterDec["gemini-4-neon"].outputPrice).toBe(15);
});

it("preserves Gemini generation and embedding endpoints without putting credentials in URLs", () => {
  expect(generationUrl("vertex", "gemini-4-neon", "test-project")).toBe(
    "https://aiplatform.googleapis.com/v1/projects/test-project/locations/global/publishers/google/models/gemini-4-neon:generateContent",
  );
  expect(generationUrl("vertex", "gemini-4-neon")).not.toContain("/projects/");
  expect(generationUrl("studio", "gemini-4-neon")).toContain(
    "generativelanguage.googleapis.com",
  );
  expect(embeddingUrl("vertex", "gemini-embedding-2", "test-project")).toBe(
    "https://aiplatform.googleapis.com/v1/projects/test-project/locations/global/publishers/google/models/gemini-embedding-2:embedContent",
  );
});
