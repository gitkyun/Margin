import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, basename, resolve } from "node:path";
import { performance } from "node:perf_hooks";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parse as parseTsx } from "@babel/parser";
import { VISITOR_KEYS } from "@babel/types";
import postcss from "postcss";
import parseValue from "postcss-value-parser";

// 색 리터럴을 쓸 수 있는 색 토큰 파일(S-COLOR-01 예외). toss-theme.css는 토스 테마 값의 단일 출처(D23)입니다.
const colorTokenFiles = new Set(["tokens.css", "toss-theme.css"]);
const darkTheme = /\[\s*data-theme\s*=\s*(?:"dark"|'dark'|dark)\s*\]/g;
const buttonSelector = /(?:^|[\s,>(+~|])button(?![\w-])|\.(?:[\w-]+-)?(?:button|chip)(?![\w-])|\.ds-action(?![\w-])|\[\s*(?:data-slot|role)\s*=\s*(?:"button"|'button'|button)\s*\]/i;
const radiusProperty = /^(?:-webkit-)?border(?:-[a-z]+-[a-z]+)?-radius$/;
const colorFunctions = new Set(["rgb", "rgba", "hsl", "hsla"]);
const hexColor = /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i;
const timeLiteral = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:ms|s)$/i;
const varReference = /\bvar\(\s*(--[\w-]+)(?=\s*[,)]|\s*$)/gi;
// docs/design/patterns.md §너비 기준: Montage 기준점만 쓰고, 예외는 대화상자 버튼 줄의 479 하나.
const mediaWidths = { max: new Set([479, 767, 991, 1199, 1599]), min: new Set([768, 992, 1200, 1600]) };
const mediaFeature = /\(\s*(min|max)-width\s*:\s*([^)]+?)\s*\)/gi;
const mediaRange = /\(\s*width\s*(<=|>=|<|>)\s*([^)]+?)\s*\)/gi;

function variableName(node) {
  return node.type === "function" && node.value.toLowerCase() === "var"
    ? node.nodes.find((part) => part.type === "word")?.value
    : undefined;
}

function isRadiusToken(node) {
  return variableName(node)?.startsWith("--radius-")
    || (node.type === "word" && /^(?:0|50%|full)$/i.test(node.value));
}

function visitValue(value, onNode) {
  parseValue(value).walk((node) => {
    if (node.type === "function" && node.value.toLowerCase() === "url") return false;
    onNode(node);
  });
}

// 권장 반투명 패턴 rgba(var(--…-rgb), var(--opacity-…))처럼 인자가 모두 var()이면 토큰 색으로 봅니다.
function isTokenColor(node) {
  const args = node.nodes.filter(({ type }) => !["space", "div", "comment"].includes(type));
  return args.length > 0 && args.every((part) => variableName(part));
}

function isColorLiteral(node) {
  return (node.type === "word" && hexColor.test(node.value))
    || (node.type === "function" && colorFunctions.has(node.value.toLowerCase()) && !isTokenColor(node));
}

/** 미디어 쿼리의 너비 조건 중 표준 기준점이 아닌 것을 돌려줍니다. */
export function nonstandardMediaWidths(params) {
  const found = [];
  const check = (kind, raw, text) => {
    const px = /^(\d+(?:\.\d+)?)px$/i.exec(raw.trim());
    if (!px || !mediaWidths[kind].has(Number(px[1]))) found.push(text.replace(/\s+/g, " "));
  };
  for (const match of params.matchAll(mediaFeature)) check(match[1].toLowerCase(), match[2], match[0]);
  for (const match of params.matchAll(mediaRange)) {
    const px = /^(\d+(?:\.\d+)?)px$/i.exec(match[2].trim());
    if (!px) {
      found.push(match[0].replace(/\s+/g, " "));
      continue;
    }
    // width < 768 은 max-width 767, width > 767 은 min-width 768과 같습니다.
    const value = Number(px[1]);
    const [kind, width] = { "<=": ["max", value], "<": ["max", value - 1], ">=": ["min", value], ">": ["min", value + 1] }[match[1]];
    check(kind, `${width}px`, match[0]);
  }
  return found;
}

function inspectCss(root, report, defined) {
  root.walkAtRules("media", (rule) => {
    for (const value of nonstandardMediaWidths(rule.params)) {
      report("S-MEDIA-01", rule.source.start.line, `@media ${value}`);
    }
  });
  // 색 토큰 파일은 다크 값을 정의하는 곳이라 다크 분기를 세지 않습니다(S-THEME-01 예외).
  const tokenFile = colorTokenFiles.has(basename(root.source.input.file ?? ""));
  root.walkRules((rule) => {
    if (tokenFile) return;
    for (const match of rule.selector.matchAll(darkTheme)) {
      const line = rule.source.start.line + rule.selector.slice(0, match.index).split("\n").length - 1;
      report("S-THEME-01", line, '[data-theme="dark"]');
    }
  });
  root.walkDecls((decl) => {
    const property = decl.prop.toLowerCase();
    const value = decl.value.trim();
    const line = decl.source.start.line;
    const declaration = `${decl.prop}: ${value}`;
    let hasColor = false;
    let hasTime = false;
    visitValue(value, (node) => {
      const name = variableName(node);
      if (name?.startsWith("--") && !defined.has(name)) {
        const valuePrefix = decl.prop + decl.raws.between + value.slice(0, node.sourceIndex);
        report("S-VAR-01", line + valuePrefix.split("\n").length - 1, name);
      }
      hasColor ||= isColorLiteral(node);
      hasTime ||= node.type === "word" && timeLiteral.test(node.value);
    });
    if (hasColor && !colorTokenFiles.has(basename(root.source.input.file ?? ""))) {
      report("S-COLOR-01", line, declaration);
    }

    if (property === "box-shadow" || radiusProperty.test(property) || property === "z-index") {
      const parts = parseValue(value).nodes.filter(({ type }) => type !== "space" && type !== "comment");
      if (property === "box-shadow" && !parts.every((part) =>
        variableName(part) || (part.type === "word" && part.value.toLowerCase() === "none")
        || (part.type === "div" && part.value === ",")
      )) report("S-SHADOW-01", line, declaration);
      if (radiusProperty.test(property) && !parts.every((part) =>
        isRadiusToken(part) || (part.type === "div" && part.value === "/")
      )) report("S-RADIUS-01", line, declaration);
      if (property === "z-index" && !(parts.length === 1 && variableName(parts[0])?.startsWith("--z-"))) {
        report("S-Z-01", line, declaration);
      }
    }

    if (/^(?:-webkit-)?backdrop-filter$/.test(property) && value.toLowerCase() !== "none") {
      for (let parent = decl.parent; parent; parent = parent.parent) {
        if (parent.type === "rule" && buttonSelector.test(parent.selector)) {
          report("S-GLASS-01", line, declaration);
          break;
        }
      }
    }
    if (hasTime && /^(?:-webkit-)?(?:transition|animation)(?:$|-(?:duration|delay)$)/.test(property)) {
      report("S-MOTION-01", line, declaration);
    }
    if (decl.important) report("S-IMP-01", line, "!important");
  });
}

function unwrapExpression(node) {
  while (["TSAsExpression", "TSSatisfiesExpression", "TSNonNullExpression", "TSTypeAssertion"]
    .includes(node?.type)) node = node.expression;
  return node;
}

function* literalValues(node) {
  node = unwrapExpression(node);
  if (!node) return;
  if (["StringLiteral", "NumericLiteral"].includes(node.type)) yield node.value;
  if (node.type === "UnaryExpression" && node.argument.type === "NumericLiteral"
      && ["+", "-"].includes(node.operator)) {
    yield Number(node.operator + node.argument.value);
  }
  if (node.type === "TemplateLiteral" && !node.expressions.length) yield node.quasis[0].value.cooked;
  if (node.type === "ConditionalExpression") {
    yield* literalValues(node.consequent);
    yield* literalValues(node.alternate);
  }
  if (node.type === "LogicalExpression") {
    if (node.operator !== "&&") yield* literalValues(node.left);
    yield* literalValues(node.right);
  }
}

function inspectInlineStyle(expression, report) {
  const style = unwrapExpression(expression);
  if (!style || style.type !== "ObjectExpression") return;
  for (const property of style.properties) {
    if (property.type !== "ObjectProperty" || (property.computed && property.key.type !== "StringLiteral")) continue;
    const key = property.key.name ?? property.key.value;
    if (typeof key !== "string" || key.startsWith("--")) continue;
    for (const literal of literalValues(property.value)) {
      if (literal == null) continue;
      const value = String(literal);
      let hasColor = false;
      visitValue(value, (node) => { hasColor ||= isColorLiteral(node); });
      const shadow = /^(?:box|text)-?shadow$/i.test(key) && !/\bvar\(/i.test(value) && value !== "none";
      const radius = /radius$/i.test(key) && /[+-]?(?:\d*\.)?\d+(?:[a-z%]+)?/i
        .test(value.replace(/var\(\s*--[\w-]+\s*/gi, "var("));
      if (hasColor || shadow || radius) {
        report("S-INLINE-01", property.loc.start.line, `${key}: ${value}`);
      }
    }
  }
}

function inspectTsx(file, source, report, defined) {
  const ast = parseTsx(source, { sourceFilename: file, sourceType: "module", plugins: ["typescript", "jsx"] });

  // Montage 원본은 영어 접근성 이름·역할을 안고 있어 공용 부품(ui/) 래퍼를 거쳐 씁니다(QA-46).
  const montageOutsideUi = !file.startsWith("src/components/ui/");

  function visit(node) {
    if (montageOutsideUi && node.type === "ImportDeclaration" && node.source.value === "@montage-ui/core") {
      for (const specifier of node.specifiers) {
        const name = specifier.imported?.name ?? specifier.imported?.value ?? specifier.local.name;
        report("S-IMPORT-01", specifier.loc.start.line, `@montage-ui/core › ${name}`);
      }
    }
    if (node.type === "JSXOpeningElement") {
      const tag = node.name.name;
      if (tag === "button" || tag === "input") report("S-COMP-01", node.loc.start.line, `<${tag}>`);
    }
    if (node.type === "JSXAttribute") {
      if (node.name.name === "style") inspectInlineStyle(node.value?.expression, report);
      if (node.name.name === "data-theme") {
        for (const value of literalValues(node.value?.expression ?? node.value)) {
          if (value === "dark") report("S-THEME-01", node.loc.start.line, '[data-theme="dark"]');
        }
      }
    }

    const raw = node.type === "StringLiteral" ? node.extra?.raw?.slice(1, -1) ?? node.value
      : node.type === "TemplateElement" ? node.value.raw : undefined;
    if (raw !== undefined) {
      for (const match of raw.matchAll(varReference)) {
        if (!defined.has(match[1])) {
          report("S-VAR-01", node.loc.start.line + raw.slice(0, match.index).split("\n").length - 1, match[1]);
        }
      }
      for (const match of raw.matchAll(darkTheme)) {
        report("S-THEME-01", node.loc.start.line + raw.slice(0, match.index).split("\n").length - 1, '[data-theme="dark"]');
      }
    }

    for (const key of VISITOR_KEYS[node.type] ?? []) {
      const child = node[key];
      if (Array.isArray(child)) child.forEach((item) => { if (item) visit(item); });
      else if (child) visit(child);
    }
  }
  visit(ast);
}

export function inspectSources(sources, { montageCss = [], runtimeVars = {} } = {}) {
  const roots = sources.filter(({ file }) => file.endsWith(".css"))
    .map(({ file, source }) => [file, postcss.parse(source, { from: file })]);
  const defined = new Set(Object.keys(runtimeVars));
  for (const root of [...roots.map(([, root]) => root), ...montageCss.map(({ file, source }) =>
    postcss.parse(source, { from: file }))]) {
    root.walkDecls(/^--/, (decl) => { defined.add(decl.prop); });
    root.walkAtRules("property", (rule) => {
      if (rule.nodes?.some((node) => node.type === "decl" && node.prop === "initial-value")) {
        defined.add(rule.params.trim());
      }
    });
  }

  const findings = [];
  const reporter = (file) => (rule, line, value) => findings.push({ rule, file, line, value });
  for (const [file, root] of roots) inspectCss(root, reporter(file), defined);
  for (const { file, source } of sources) {
    if (file.endsWith(".tsx")) inspectTsx(file, source, reporter(file), defined);
  }
  return findings;
}

function baselineKey({ rule, file, value }) {
  return JSON.stringify([rule, file, value]);
}

export function buildBaseline(findings) {
  const entries = new Map();
  for (const finding of findings) {
    const key = baselineKey(finding);
    if (!entries.has(key)) {
      const { rule, file, value } = finding;
      entries.set(key, { rule, file, value, count: 0 });
    }
    entries.get(key).count += 1;
  }
  return [...entries.keys()].sort().map((key) => entries.get(key));
}

export function compareBaseline(findings, baseline) {
  const remaining = new Map(baseline.map((entry) => [baselineKey(entry), entry.count]));
  return findings.map((finding) => {
    const key = baselineKey(finding);
    const count = remaining.get(key) ?? 0;
    if (count > 0) remaining.set(key, count - 1);
    return { ...finding, verdict: count > 0 ? "BASELINE" : "FAIL" };
  });
}

/** 기준선에 있지만 지금은 없는(이미 고친) 항목. 기준선은 줄기만 해야 합니다. */
export function staleBaseline(findings, baseline) {
  const current = new Map();
  for (const finding of findings) {
    const key = baselineKey(finding);
    current.set(key, (current.get(key) ?? 0) + 1);
  }
  return baseline.flatMap((entry) => {
    const extra = entry.count - (current.get(baselineKey(entry)) ?? 0);
    return extra > 0 ? [{ ...entry, extra }] : [];
  });
}

/** 기준선 줄이기: 고친 만큼만 빼고, 새로 생긴 위반은 넣지 않습니다. */
export function shrinkBaseline(findings, baseline) {
  const current = new Map(buildBaseline(findings).map((entry) => [baselineKey(entry), entry.count]));
  return baseline.flatMap((entry) => {
    const count = Math.min(entry.count, current.get(baselineKey(entry)) ?? 0);
    return count > 0 ? [{ ...entry, count }] : [];
  });
}

export function reviewKokonut(manifest, sources) {
  return manifest.components.flatMap(({ localSource, sourceSha256 }) => {
    const source = sources.get(localSource);
    const hash = source === undefined ? undefined : createHash("sha256").update(source).digest("hex");
    // The manifest records whole-source hashes without geometry values.
    if (hash === sourceSha256 && hash) return [];
    return [{
      rule: "S-KOKO-01",
      file: localSource,
      line: 1,
      value: hash ? "원본과 해시가 달라 크기·간격을 확인해야 합니다." : "기록된 경로에서 파일을 찾지 못했습니다.",
      verdict: "REVIEW",
    }];
  });
}

function run() {
  const start = performance.now();
  const args = process.argv.slice(2);
  // --update-baseline: 고친 항목만 기준선에서 뺍니다(늘리지 않음).
  // --rebuild-baseline: 새 규칙을 넣을 때처럼 기준선을 현재 상태로 다시 만듭니다. PR에서 기준선 diff를 검토받습니다.
  const mode = args.length === 1 && ["--update-baseline", "--rebuild-baseline"].includes(args[0]) ? args[0] : undefined;
  if (args.length && !mode) {
    throw new Error("사용법: node scripts/qa/l1.mjs [--update-baseline | --rebuild-baseline]");
  }
  const app = fileURLToPath(new URL("../../", import.meta.url));
  const read = (file) => ({ file, source: readFileSync(join(app, file), "utf8") });
  const readJson = (file) => JSON.parse(read(file).source);
  const rulesPath = "scripts/qa/design-rules";
  const rules = readJson(`${rulesPath}/rules.json`).filter(({ layer }) => layer === "L1");
  const runtimeVars = readJson(`${rulesPath}/runtime-vars.json`);
  const packages = "node_modules/@montage-ui";
  const montageFiles = readdirSync(join(app, packages), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() || entry.isSymbolicLink()).flatMap(({ name }) => {
    const dist = `${packages}/${name}/dist`;
    try {
      return readdirSync(join(app, dist)).filter((file) => file.endsWith(".css")).map((file) => `${dist}/${file}`);
    } catch (error) {
      if (error.code === "ENOENT") return [];
      throw error;
    }
  }).sort();
  const sources = readdirSync(join(app, "src"), { recursive: true })
    .filter((file) => /\.(?:css|tsx)$/.test(file)).sort().map((file) => read(`src/${file}`));
  if (!montageFiles.length || !sources.some(({ file }) => file.endsWith(".css"))
      || !sources.some(({ file }) => file.endsWith(".tsx"))) {
    throw new Error("앱 CSS·TSX와 설치된 Montage 스타일을 확인하세요.");
  }

  const findings = inspectSources(sources, { montageCss: montageFiles.map(read), runtimeVars });
  const baselineFile = `${rulesPath}/baseline.json`;
  const saved = readJson(baselineFile);
  const baseline = mode === "--rebuild-baseline" ? buildBaseline(findings)
    : mode === "--update-baseline" ? shrinkBaseline(findings, saved) : saved;
  const results = compareBaseline(findings, baseline);
  const stale = staleBaseline(findings, baseline);
  const manifest = readJson("../../docs/design/kokonut-source-manifest-20261116.json");
  const kokonutSources = new Map(sources.map(({ file, source }) => [`apps/home-preview/${file}`, source]));
  results.push(...reviewKokonut(manifest, kokonutSources));
  if (mode) {
    writeFileSync(join(app, baselineFile), `[${baseline.length ? "\n" : ""}${baseline
      .map((entry) => `  ${JSON.stringify(entry)}`).join(",\n")}${baseline.length ? "\n" : ""}]\n`);
    const total = (entries) => entries.reduce((sum, { count }) => sum + count, 0);
    console.log(`기준선 ${mode === "--rebuild-baseline" ? "다시 만듦" : "줄임"}: ${total(saved)}건 → ${total(baseline)}건`);
  }

  console.log(`소스 ${sources.length}개 · Montage CSS ${montageFiles.length}개`);
  for (const { id, title } of rules) {
    const entries = results.filter(({ rule }) => rule === id);
    const counts = ["BASELINE", "FAIL", "REVIEW"].map((verdict) =>
      `${verdict} ${entries.filter((entry) => entry.verdict === verdict).length}`);
    console.log(`\n${id} ${title} — ${counts.join(" · ")}`);
    for (const { verdict, file, line, value } of entries) {
      console.log(`  ${verdict} ${file}:${line} ${JSON.stringify(value)}`);
    }
  }
  if (stale.length) {
    console.log(`\nSTALE 기준선에 남은 고친 항목 — ${stale.reduce((sum, { extra }) => sum + extra, 0)}건`);
    for (const { rule, file, value, extra } of stale) console.log(`  STALE ${rule} ${file} ×${extra} ${JSON.stringify(value)}`);
    console.log("  → npm run qa:l1 -- --update-baseline 으로 기준선을 줄이고 함께 커밋하세요.");
  }
  const failures = results.filter(({ verdict }) => verdict === "FAIL").length;
  const reviews = results.filter(({ verdict }) => verdict === "REVIEW").length;
  console.log(`\n기준선 대비 FAIL ${failures} · STALE ${stale.length} · REVIEW ${reviews} · ${(performance.now() - start).toFixed(0)} ms`);
  process.exitCode = failures || stale.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    run();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
