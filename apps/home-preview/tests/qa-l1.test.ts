import { describe, expect, it } from "vitest";
// @ts-expect-error -- 검사 스크립트는 타입 선언이 없는 .mjs입니다.
import { buildBaseline, compareBaseline, inspectSources } from "../scripts/qa/l1.mjs";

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
});
