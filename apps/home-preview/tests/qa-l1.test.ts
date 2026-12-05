import { describe, expect, it } from "vitest";
// @ts-expect-error -- 검사 스크립트는 타입 선언이 없는 .mjs입니다.
import {
  buildBaseline,
  compareBaseline,
  inspectSources,
  nonstandardMediaWidths,
  shrinkBaseline,
  staleBaseline,
} from "../scripts/qa/l1.mjs";
import { readFileSync } from "node:fs";

type Finding = { rule: string; file: string; value: string; verdict?: string };
const css = (source: string) => [{ file: "src/a.css", source }];
const rules = (findings: Finding[]) => findings.map(({ rule }) => rule).sort();

describe("디자인 규칙 L1 검사", () => {
  it("정의되지 않은 변수는 잡고, 정의된 변수와 실행 중에 넣는 변수는 넘긴다", () => {
    const findings: Finding[] = inspectSources(
      css(":root{--spacing-8:8px} .a{gap:var(--spacing-8);padding:var(--space-2);width:var(--dock-height)}"),
      { runtimeVars: { "--dock-height": "Dock 높이" } },
    );
    expect(findings.filter(({ rule }) => rule === "S-VAR-01").map(({ value }) => value)).toEqual(["--space-2"]);
  });

  it("색·그림자·모서리·z·시간 리터럴을 규칙별로 잡는다", () => {
    const findings: Finding[] = inspectSources(
      css(".a{color:#fff;box-shadow:0 1px 2px red;border-radius:6px;z-index:3;transition:opacity 200ms}"),
    );
    expect(rules(findings)).toEqual(
      expect.arrayContaining(["S-COLOR-01", "S-SHADOW-01", "S-RADIUS-01", "S-Z-01", "S-MOTION-01"]),
    );
  });

  it("Montage 원본을 ui/ 밖에서 가져오면 잡고, ui/ 래퍼와 스타일 파일은 넘긴다(S-IMPORT-01)", () => {
    const findings: Finding[] = inspectSources([
      { file: "src/pages/A.tsx", source: 'import { Checkbox, Switch as S } from "@montage-ui/core";\nimport "@montage-ui/core/theme.css";' },
      { file: "src/components/ui/b.tsx", source: 'import { Menu } from "@montage-ui/core";' },
    ]);
    expect(findings.filter(({ rule }) => rule === "S-IMPORT-01").map(({ file, value }) => `${file} ${value}`)).toEqual([
      "src/pages/A.tsx @montage-ui/core › Checkbox",
      "src/pages/A.tsx @montage-ui/core › Switch",
    ]);
  });

  it("기준선에 있는 만큼은 BASELINE, 늘어난 것은 FAIL", () => {
    const before: Finding[] = inspectSources(css(".a{color:#fff}"));
    const after: Finding[] = inspectSources(css(".a{color:#fff} .b{color:#000}"));
    const verdicts = compareBaseline(after, buildBaseline(before)).map(({ verdict }: Finding) => verdict);
    expect(verdicts.sort()).toEqual(["BASELINE", "FAIL"]);
  });

  it("권장 반투명 패턴 rgba(var(), var())는 넘기고, 숫자가 섞인 rgba와 hex는 잡는다", () => {
    const findings: Finding[] = inspectSources(
      css(
        ".a{background:rgba(var(--white-rgb), var(--opacity-22))}" +
          ".b{background:radial-gradient(circle, rgba(var(--white-rgb) / var(--opacity-22)) 1px, transparent 1px)}" +
          ".c{background:rgba(var(--white-rgb), 0.5)} .d{color:rgb(0 0 0)} .e{color:#fff}",
      ),
      { runtimeVars: { "--white-rgb": "", "--opacity-22": "" } },
    );
    expect(findings.filter(({ rule }) => rule === "S-COLOR-01").map(({ value }) => value)).toEqual([
      "background: rgba(var(--white-rgb), 0.5)",
      "color: rgb(0 0 0)",
      "color: #fff",
    ]);
  });

  it("미디어 쿼리는 표준 기준점과 479 예외만 넘긴다", () => {
    expect(nonstandardMediaWidths("(max-width: 767px)")).toEqual([]);
    expect(nonstandardMediaWidths("(min-width: 768px) and (max-width: 1199px)")).toEqual([]);
    expect(nonstandardMediaWidths("(max-width: 479px)")).toEqual([]);
    expect(nonstandardMediaWidths("(width < 768px)")).toEqual([]);
    expect(nonstandardMediaWidths("(width >= 992px)")).toEqual([]);
    expect(nonstandardMediaWidths("(prefers-reduced-motion: reduce)")).toEqual([]);
    expect(nonstandardMediaWidths("(max-width: 639px)")).toEqual(["(max-width: 639px)"]);
    expect(nonstandardMediaWidths("(min-width: 48em)")).toEqual(["(min-width: 48em)"]);
    expect(nonstandardMediaWidths("(width <= 600px)")).toEqual(["(width <= 600px)"]);
    const findings: Finding[] = inspectSources(css("@media (max-width: 600px){.a{gap:0}} @media (max-width: 767px){.b{gap:0}}"));
    expect(findings.filter(({ rule }) => rule === "S-MEDIA-01").map(({ value }) => value)).toEqual([
      "@media (max-width: 600px)",
    ]);
  });

  it("고친 항목이 기준선에 남으면 STALE로 알리고, 기준선 줄이기는 새 위반을 넣지 않는다", () => {
    const baseline = buildBaseline(inspectSources(css(".a{color:#fff} .b{color:#fff} .c{z-index:3}")));
    const now: Finding[] = inspectSources(css(".a{color:#fff} .d{color:#000}"));
    expect(staleBaseline(now, baseline).map(({ value, extra }: Finding & { extra: number }) => [value, extra])).toEqual([
      ["color: #fff", 1],
      ["z-index: 3", 1],
    ]);
    const shrunk = shrinkBaseline(now, baseline);
    expect(shrunk).toEqual([{ rule: "S-COLOR-01", file: "src/a.css", value: "color: #fff", count: 1 }]);
    expect(staleBaseline(now, shrunk)).toEqual([]);
    expect(compareBaseline(now, shrunk).map(({ verdict }: Finding) => verdict).sort()).toEqual(["BASELINE", "FAIL"]);
  });

  it("실행 중에 넣는 변수 목록은 이름과 넣는 곳을 적은 객체다", () => {
    const runtimeVars = JSON.parse(readFileSync("scripts/qa/design-rules/runtime-vars.json", "utf8"));
    expect(runtimeVars["--dock-height"]).toMatch(/BottomDock/);
    for (const [name, where] of Object.entries(runtimeVars)) {
      expect(name).toMatch(/^--[\w-]+$/);
      expect(String(where).length).toBeGreaterThan(0);
    }
  });
});
