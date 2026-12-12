import { expect, it } from "vitest";
import { allowedOrigins } from "./origins";
it("allows only exact configured and production origins", () => {
  const origins = allowedOrigins(
    "https://other.example, https://other.example",
  );
  expect(origins).toEqual([
    "https://other.example",
    "https://margin-research.pages.dev",
  ]);
  expect(origins.includes("https://evil.margin-research.pages.dev")).toBe(
    false,
  );
  expect(
    origins.includes("https://margin-research.pages.dev.evil.example"),
  ).toBe(false);
});
