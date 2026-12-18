// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PARTS } from "../src/parts/registry";

describe("부분 시안 고르기", () => {
  beforeEach(() => {
    vi.resetModules();
    for (const name of document.documentElement.getAttributeNames()) {
      if (name.startsWith("data-p-") || name === "data-parts-lab") document.documentElement.removeAttribute(name);
    }
  });
  afterEach(() => {
    window.history.replaceState(null, "", "/");
    vi.doUnmock("../src/parts/config");
  });

  it("주소의 parts=만 읽고 잘못된 짝은 버린다", async () => {
    const { parsePartsParam } = await import("../src/parts/store");
    const picks = parsePartsParam("topbar:2,rail:9,Bad:1,nav:0,:3,palette");
    expect([...picks]).toEqual([["topbar", 2], ["nav", 0]]);
    expect(parsePartsParam(null).size).toBe(0);
  });

  it("고른 번호를 html 속성으로 두고, 주소로 연 칸은 그 부분만 바꾼다", async () => {
    vi.doMock("../src/parts/config", () => ({ PART_PICKS: { topbar: 2, rail: 1 } }));
    window.history.replaceState(null, "", "/r?parts=rail:0,nav:3");
    const { installParts, part } = await import("../src/parts/store");
    installParts();
    const root = document.documentElement;
    expect(root.getAttribute("data-p-topbar")).toBe("2");
    expect(root.hasAttribute("data-p-rail")).toBe(false);
    expect(root.getAttribute("data-p-nav")).toBe("3");
    expect(root.hasAttribute("data-parts-lab")).toBe(true);
    expect(part("nav")).toBe(3);
    expect(part("rail")).toBe(0);
    expect(part("없는-부분")).toBe(0);
  });

  it("고른 것이 없으면 지금 모양 그대로다", async () => {
    vi.doMock("../src/parts/config", () => ({ PART_PICKS: {} }));
    const { installParts, part } = await import("../src/parts/store");
    installParts();
    expect(document.documentElement.getAttributeNames().filter((name) => name.startsWith("data-p-"))).toEqual([]);
    expect(document.documentElement.hasAttribute("data-parts-lab")).toBe(false);
    expect(part("topbar")).toBe(0);
  });

  it("set-part가 고치는 블록이 설정 파일에 하나만 있다", () => {
    const source = readFileSync("src/parts/config.ts", "utf8");
    expect(source.match(/^export const PART_PICKS: Record<string, 1 \| 2 \| 3> = \{$/gm)).toHaveLength(1);
  });

  it("비교 목록의 부분 이름은 겹치지 않고 시안은 셋씩이다", () => {
    const ids = PARTS.map((spec) => spec.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const spec of PARTS) {
      expect(spec.id).toMatch(/^[a-z0-9-]+$/);
      expect(spec.options).toHaveLength(3);
    }
  });
});
