export type Publisher = "google";
export interface ModelDefinition {
  id: string;
  label: string;
  provider: Publisher;
  description: string;
  thinking: string[];
  recommended?: boolean;
  inputPrice?: number;
  outputPrice?: number;
  cachedInputPrice?: number;
  disabled?: boolean;
  availability?: string;
}
// Published global standard rates, USD per million tokens; billing credits are excluded.
// https://cloud.google.com/model-garden/pricing?hl=en (checked 2026-11-30)
export function availableModels(
  defaultModel = "gemini-4-neon",
  now = new Date(),
): ModelDefinition[] {
  const preferred = defaultModel || "gemini-4-neon";
  const flashIntro = now < new Date("2027-01-01T00:00:00Z");
  const gemini4Intro = now < new Date("2026-12-01T00:00:00Z");
  const list: ModelDefinition[] = [
    {
      id: "gemini-4-neon",
      label: "Gemini 4 Neon",
      provider: "google",
      description: "빠른 연구 분석과 원고·기록 정리에 추천해요.",
      recommended: true,
      inputPrice: 3,
      outputPrice: 15,
      cachedInputPrice: 0.15,
      thinking: ["low", "medium", "high", "xhigh"],
    },
    {
      id: "gemini-4-hydrogen",
      label: "Gemini 4 Hydrogen",
      provider: "google",
      description: "빠른 문서 이해와 정리에 써 볼 수 있어요.",
      inputPrice: 1.5,
      outputPrice: 7.5,
      cachedInputPrice: 0.075,
      thinking: ["low", "medium", "high", "xhigh"],
    },
    {
      id: "gemini-4-carbon",
      label: "Gemini 4 Carbon",
      provider: "google",
      description: "문서 분석과 원고 검토에 써 볼 수 있어요.",
      inputPrice: gemini4Intro ? 2 : 4,
      outputPrice: gemini4Intro ? 10 : 20,
      cachedInputPrice: gemini4Intro ? 0.1 : 0.2,
      thinking: ["low", "medium", "high"],
    },
    {
      id: "gemini-4-argon",
      label: "Gemini 4 Argon",
      provider: "google",
      description: "복잡한 분석과 긴 검토에 써 볼 수 있어요.",
      inputPrice: gemini4Intro ? 2 : 4,
      outputPrice: gemini4Intro ? 10 : 20,
      cachedInputPrice: gemini4Intro ? 0.1 : 0.2,
      thinking: ["low", "medium", "high"],
    },
    {
      id: "gemini-3.8-flash",
      label: "Gemini 3.8 Flash",
      provider: "google",
      description: "가벼운 질문과 빠른 초안 정리에 써 볼 수 있어요.",
      inputPrice: flashIntro ? 0.75 : 1.5,
      outputPrice: flashIntro ? 3.75 : 7.5,
      cachedInputPrice: flashIntro ? 0.075 : 0.15,
      thinking: ["minimal", "low", "medium", "high"],
    },
  ];
  const index = list.findIndex((model) => model.id === preferred);
  if (index > 0) {
    const [picked] = list.splice(index, 1);
    list.unshift(picked);
  }
  return list;
}
export const modelCatalog = availableModels();
export function generationUrl(provider: string, model: string, projectId = "") {
  const resource = `publishers/google/models/${encodeURIComponent(model)}:generateContent`;
  if (provider !== "vertex")
    return `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const scope = projectId
    ? `projects/${encodeURIComponent(projectId)}/locations/global/`
    : "";
  return `https://aiplatform.googleapis.com/v1/${scope}${resource}`;
}
export function embeddingUrl(provider: string, model: string, projectId = "") {
  const resource = `publishers/google/models/${encodeURIComponent(model)}:embedContent`;
  if (provider !== "vertex")
    return `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:embedContent`;
  const scope = projectId
    ? `projects/${encodeURIComponent(projectId)}/locations/global/`
    : "";
  return `https://aiplatform.googleapis.com/v1/${scope}${resource}`;
}
