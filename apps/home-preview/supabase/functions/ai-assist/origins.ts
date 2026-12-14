// Exact origins only. The former rms-classroom-demo address was retired on 2026-12-12.
export function allowedOrigins(config = "http://localhost:4175,http://127.0.0.1:4175") {
  return [...new Set([
    ...config.split(",").map(value => value.trim()).filter(Boolean),
    "https://margin-research.pages.dev",
  ])];
}
