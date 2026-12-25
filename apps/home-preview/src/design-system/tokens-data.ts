import { useEffect, useState } from "react";
import { darkOriginTheme, lightOriginTheme, theme } from "@montage-ui/core";
import appThemeCss from "../design/toss-theme.css?raw";
import appTokensCss from "../design/tokens.css?raw";

export interface SemanticColorToken {
  group: string;
  subgroup: string;
  name: string;
  cssVar: string;
  rgbVar: string;
  light: string;
  dark: string;
}

export interface AtomicColorToken {
  hue: string;
  step: string;
  cssVar: string;
  rgbVar: string;
  light: string;
  dark: string;
}

export interface ScaleToken {
  key: string;
  cssVar: string;
  value: string;
  numeric: number;
}

export interface TypographyStepToken {
  name: string;
  fontSizeVar: string;
  lineHeightVar: string;
  letterSpacingVar: string;
  fontSize: string;
  lineHeight: string;
  letterSpacing: string;
  weights: {
    regular: number;
    medium: number;
    bold: number;
  };
  sample: string;
  usage: string;
}

export interface ElevationToken {
  kind: "normal" | "drop" | "spread";
  step: string;
  cssVar: string;
  light: string;
  dark: string;
  usage: string;
}

function extractCssVarName(varExpr: unknown): string {
  if (typeof varExpr !== "string") return "";
  const match = varExpr.match(/^var\((--[^)]+)\)$/);
  return match ? match[1] : varExpr;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

const SEMANTIC_GROUP_ORDER = [
  "foreground",
  "background",
  "surface",
  "line",
  "static",
  "effect",
] as const;

export const SEMANTIC_GROUP_LABEL: Record<string, { title: string; note: string }> = {
  foreground: {
    title: "전경 · 글자·아이콘 (foreground)",
    note: "본문, 보조 설명, 비활성, 브랜드, 상태 및 강조 글자·아이콘 색이에요.",
  },
  background: {
    title: "배경 (background)",
    note: "화면 전체 바탕(secondary)과 기본 작업 면(primary)이에요.",
  },
  surface: {
    title: "표면 (surface)",
    note: "카드, 떠 있는 층, 브랜드·상태 채움 면에 써요.",
  },
  line: {
    title: "선 · 경계 (line)",
    note: "구역 구분선, 입력칸 테두리, 포커스 링에 써요.",
  },
  static: {
    title: "고정 색 (static)",
    note: "테마와 무관하게 흰색·검정으로 고정되는 색이에요.",
  },
  effect: {
    title: "효과 · 딤 (effect)",
    note: "모달 뒤 어둡힘(dimmer)과 투명 덮개에 써요.",
  },
};

/** 앱이 Montage 값 위에 덮어 쓴 색을 두 CSS 파일에서 읽어, 문서의 색 표가 실제 화면과 같은 값을 보이게 합니다. */
function collectAppColors(): Map<string, { light: string; dark: string }> {
  const light = new Map<string, string>();
  const dark = new Map<string, string>();
  for (const css of [appTokensCss, appThemeCss]) {
    const text = css.replace(/\/\*[\s\S]*?\*\//g, "");
    for (const [, selector, body] of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const target = selector.trim();
      const into = /^(html)?:root$/.test(target) ? light : target.includes('[data-theme="dark"]') ? dark : null;
      if (!into) continue;
      for (const [, name, value] of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) into.set(name, value.trim());
    }
  }
  const resolve = (name: string, isDark: boolean, depth = 0): string => {
    const value = (isDark ? dark.get(name) : undefined) ?? light.get(name) ?? "";
    const reference = value.match(/^var\((--[\w-]+)\)$/);
    return reference && depth < 6 ? resolve(reference[1], isDark, depth + 1) : value;
  };
  const out = new Map<string, { light: string; dark: string }>();
  for (const name of light.keys()) {
    if (!name.startsWith("--semantic-") || name.endsWith("-rgb")) continue;
    const value = { light: resolve(name, false), dark: resolve(name, true) };
    if (/^(#|rgb)/.test(value.light) && /^(#|rgb)/.test(value.dark)) out.set(name, value);
  }
  return out;
}

function collectSemanticColors(): SemanticColorToken[] {
  const app = collectAppColors();
  const out: SemanticColorToken[] = [];
  const varTree = asRecord(theme.light.semantic);
  const lightTree = asRecord(lightOriginTheme.semantic);
  const darkTree = asRecord(darkOriginTheme.semantic);

  const walk = (
    group: string,
    path: string[],
    vNode: unknown,
    lNode: unknown,
    dNode: unknown,
  ) => {
    if (typeof vNode === "string") {
      const cssVar = extractCssVarName(vNode);
      if (!cssVar.startsWith("--semantic-")) return;
      out.push({
        group,
        subgroup: path.slice(0, -1).join(".") || group,
        name: path.join("."),
        cssVar,
        rgbVar: `${cssVar}-rgb`,
        light: app.get(cssVar)?.light ?? (typeof lNode === "string" ? lNode : ""),
        dark: app.get(cssVar)?.dark ?? (typeof dNode === "string" ? dNode : ""),
      });
      return;
    }
    const vObj = asRecord(vNode);
    const lObj = asRecord(lNode);
    const dObj = asRecord(dNode);
    for (const key of Object.keys(vObj)) {
      walk(group, [...path, key], vObj[key], lObj[key], dObj[key]);
    }
  };

  for (const group of SEMANTIC_GROUP_ORDER) {
    walk(group, [], varTree[group], lightTree[group], darkTree[group]);
  }
  return out;
}

export const SEMANTIC_COLORS: SemanticColorToken[] = collectSemanticColors();

const ATOMIC_HUE_ORDER = [
  "coolNeutral",
  "neutral",
  "blue",
  "lightBlue",
  "cyan",
  "green",
  "lime",
  "orange",
  "redOrange",
  "red",
  "pink",
  "purple",
  "violet",
  "common",
] as const;

export const ATOMIC_HUE_LABEL: Record<string, string> = {
  coolNeutral: "Cool Neutral (기본 회색)",
  neutral: "Neutral (순수 회색)",
  blue: "Blue (브랜드)",
  lightBlue: "Light Blue",
  cyan: "Cyan (다시 확인 형광펜)",
  green: "Green (긍정·완료)",
  lime: "Lime (기본 형광펜)",
  orange: "Orange (주의·기한)",
  redOrange: "Red Orange",
  red: "Red (위험·삭제)",
  pink: "Pink",
  purple: "Purple",
  violet: "Violet (인용 형광펜)",
  common: "Common (고정)",
};

function collectAtomicColors(): AtomicColorToken[] {
  const out: AtomicColorToken[] = [];
  const varTree = asRecord(theme.light.atomic);
  const lightTree = asRecord(lightOriginTheme.atomic);
  const darkTree = asRecord(darkOriginTheme.atomic);

  for (const hue of ATOMIC_HUE_ORDER) {
    const vObj = asRecord(varTree[hue]);
    const lObj = asRecord(lightTree[hue]);
    const dObj = asRecord(darkTree[hue]);
    const steps = Object.keys(vObj).sort((a, b) => Number(a) - Number(b));
    for (const step of steps) {
      const cssVar = extractCssVarName(vObj[step]);
      if (!cssVar.startsWith("--atomic-")) continue;
      out.push({
        hue,
        step,
        cssVar,
        rgbVar: `${cssVar}-rgb`,
        light: typeof lObj[step] === "string" ? (lObj[step] as string) : "",
        dark: typeof dObj[step] === "string" ? (dObj[step] as string) : "",
      });
    }
  }
  return out;
}

export const ATOMIC_COLORS: AtomicColorToken[] = collectAtomicColors();

function collectScale(
  varMap: Record<string, string>,
  valMap: Record<string, string | number>,
): ScaleToken[] {
  return Object.keys(varMap)
    .map((key) => {
      const numeric = key === "full" ? 9999 : Number(key);
      return {
        key,
        cssVar: extractCssVarName(varMap[key]),
        value: String(valMap[key] ?? ""),
        numeric: Number.isNaN(numeric) ? 0 : numeric,
      };
    })
    .sort((a, b) => a.numeric - b.numeric);
}

export const SPACING_TOKENS: ScaleToken[] = collectScale(
  theme.light.spacing as unknown as Record<string, string>,
  lightOriginTheme.spacing as unknown as Record<string, string>,
);

export const RADIUS_TOKENS: ScaleToken[] = collectScale(
  theme.light.radius as unknown as Record<string, string>,
  lightOriginTheme.radius as unknown as Record<string, string>,
);

export const DIMENSION_TOKENS: ScaleToken[] = collectScale(
  theme.light.dimension as unknown as Record<string, string>,
  lightOriginTheme.dimension as unknown as Record<string, string>,
);

export const OPACITY_TOKENS: ScaleToken[] = collectScale(
  theme.light.opacity as unknown as Record<string, string>,
  lightOriginTheme.opacity as unknown as Record<string, number>,
);

const TYPOGRAPHY_ORDER = [
  "display1",
  "display2",
  "display3",
  "title1",
  "title2",
  "title3",
  "heading1",
  "heading2",
  "headline1",
  "headline2",
  "body1",
  "body1Reading",
  "body2",
  "body2Reading",
  "label1",
  "label1Reading",
  "label2",
  "caption1",
  "caption2",
] as const;

const TYPOGRAPHY_META: Record<string, { sample: string; usage: string }> = {
  display1: { sample: "흩어진 기록을 모아, 다음 연구가 되도록", usage: "공개 소개 히어로 대형 제목" },
  display2: { sample: "본문은 종이처럼 조용하게", usage: "문서 사이트 대제목, 숫자 지표 강조" },
  display3: { sample: "다음 미팅까지 D-2", usage: "랜딩 핵심 문구, 카운트다운 숫자" },
  title1: { sample: "제7차 논문 지도 미팅", usage: "페이지 최상단 대표 제목" },
  title2: { sample: "2장 선행연구 비교 기준", usage: "원고 장 제목, 온보딩 질문" },
  title3: { sample: "이번 주 남은 할 일 3건", usage: "홈 대시보드 대표 문장" },
  heading1: { sample: "지난번 말씀과 반영 내역", usage: "주요 섹션 제목, 검토 요청 머리" },
  heading2: { sample: "교수님께 보낼 파일 확인", usage: "대화상자·패널 제목" },
  headline1: { sample: "받아쓴 글에서 피드백 뽑기", usage: "카드·블록 대표 제목" },
  headline2: { sample: "가져갈 것과 남은 질문", usage: "서브 섹션 제목, 미팅 안건" },
  body1: { sample: "미팅이 끝나면 받아쓴 글과 메모를 한 번에 정리할 수 있어요.", usage: "강조 본문, 긴 안내 문구" },
  body1Reading: { sample: "서로 다른 연구가 참여자의 경험을 어떻게 기록했는지 비교하기 위해 방법, 참여 맥락, 자료의 세부 수준을 기준으로 삼았다.", usage: "원고 편집기·받아쓴 글 긴 글 읽기" },
  body2: { sample: "2장 선행연구 표에 빠진 출처 두 곳을 확인해 주세요.", usage: "앱 기본 본문, 목록 제목, 버튼" },
  body2Reading: { sample: "지난 미팅에서 교수님이 짚어 주신 비교 기준 세 가지를 본문 2.3절 첫 문단에 먼저 정리해 두었어요.", usage: "피드백 설명·검토 응답 문단" },
  label1: { sample: "교수님께 검토 요청하기", usage: "입력 라벨, 메뉴 항목, 탭, 보조 버튼" },
  label1Reading: { sample: "공유를 중지하면 이전에 보낸 링크로 더 이상 열람할 수 없어요.", usage: "확인 창 설명, 보조 안내 문단" },
  label2: { sample: "카카오톡 피드백 · 제6차 미팅", usage: "메타 줄, 칩, 작은 버튼" },
  caption1: { sample: "11월 28일 (토) 14:00 · 저장됨", usage: "시각, 출처, 배지, 표 머리" },
  caption2: { sample: "AI 받아쓰기 · 3분 24초", usage: "미세 보조 표시, 푸터 주석" },
};

export const TYPOGRAPHY_TOKENS: TypographyStepToken[] = TYPOGRAPHY_ORDER.map((name) => {
  const origin = lightOriginTheme.typography[name];
  const meta = TYPOGRAPHY_META[name];
  return {
    name,
    fontSizeVar: `--typography-${name}-fontSize`,
    lineHeightVar: `--typography-${name}-lineHeight`,
    letterSpacingVar: `--typography-${name}-letterSpacing`,
    fontSize: origin.fontSize,
    lineHeight: origin.lineHeight,
    letterSpacing: origin.letterSpacing,
    weights: {
      regular: origin.weight.regular,
      medium: origin.weight.medium,
      bold: origin.weight.bold,
    },
    sample: meta.sample,
    usage: meta.usage,
  };
});

const ELEVATION_USAGE: Record<string, string> = {
  "normal.xsmall": "화면에 얇게 구분되는 카드(대체로 선 사용 권장)",
  "normal.small": "펼친 아코디언, 호버된 클릭 행",
  "normal.medium": "메뉴, 팝오버, 글 선택 도구 막대",
  "normal.large": "대화상자, 떠 있는 녹음기, 상단 유리 알약",
  "normal.xlarge": "최상위 드로어, 전체 덮개 시트",
  "drop.xsmall": "작은 배지·툴팁 화살표 드롭 그림자",
  "drop.small": "플로팅 버튼, 칩 드롭 그림자",
  "drop.medium": "선택 렌즈, 핸들 드롭 그림자",
  "drop.large": "떠 있는 패널 드롭 그림자",
  "drop.xlarge": "대형 플로팅 시트 드롭 그림자",
  "spread.small": "좁은 영역 주변 은은한 번짐 그림자",
  "spread.medium": "넓은 떠 있는 카드 주변 균일 번짐 그림자",
};

function collectElevation(): ElevationToken[] {
  const out: ElevationToken[] = [];
  const kinds: ("normal" | "drop" | "spread")[] = ["normal", "drop", "spread"];
  for (const kind of kinds) {
    const vGroup = asRecord(theme.light.semantic.elevation.shadow[kind]);
    const lGroup = asRecord(lightOriginTheme.semantic.elevation.shadow[kind]);
    const dGroup = asRecord(darkOriginTheme.semantic.elevation.shadow[kind]);
    for (const step of Object.keys(vGroup)) {
      out.push({
        kind,
        step,
        cssVar: extractCssVarName(vGroup[step]),
        light: String(lGroup[step] ?? ""),
        dark: String(dGroup[step] ?? ""),
        usage: ELEVATION_USAGE[`${kind}.${step}`] ?? "",
      });
    }
  }
  return out;
}

export const ELEVATION_TOKENS: ElevationToken[] = collectElevation();

export const BREAKPOINT_TOKENS = Object.entries(lightOriginTheme.breakpoint)
  .map(([name, value]) => ({ name, value, px: Number.parseInt(value, 10) || 0 }))
  .sort((a, b) => a.px - b.px);

export const MOTION_TOKEN_NAMES = [
  "--motion-duration-micro",
  "--motion-duration-enter",
  "--motion-duration-exit",
  "--motion-duration-page",
  "--motion-duration-slide",
  "--motion-duration-spring",
  "--motion-duration-morph",
  "--motion-ease-standard",
  "--motion-ease-exit",
  "--motion-ease-slide",
  "--motion-ease-spring",
  "--motion-ease-glide",
  "--press-scale",
] as const;

export const GLASS_TOKEN_NAMES = [
  "--glass-fill-thin",
  "--glass-fill",
  "--glass-fill-thick",
  "--glass-blur-thin",
  "--glass-blur",
  "--glass-blur-thick",
  "--glass-saturate",
  "--glass-rim",
  "--glass-sheen",
] as const;

export const Z_INDEX_TOKEN_NAMES = [
  "--z-behind",
  "--z-raised",
  "--z-sticky",
  "--z-topbar",
  "--z-sidebar",
  "--z-sheet",
  "--z-toast",
  "--z-skip",
  "--z-tour",
  "--zIndex-modal",
] as const;

/**
 * 현재 문서 루트(`:root` / `html[data-theme]`)에서 계산된 CSS 변수 값을 실시간으로 읽어요.
 * 테마가 바뀌면 MutationObserver로 다시 읽어 최신 값을 돌려줘요.
 */
export function useComputedTokens(names: readonly string[]): Record<string, string> {
  const key = names.join(",");
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    const read = () => {
      const style = getComputedStyle(document.documentElement);
      const next: Record<string, string> = {};
      for (const name of names) {
        next[name] = style.getPropertyValue(name).trim();
      }
      setValues(next);
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "class", "lang"],
    });
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return values;
}

export const TOKEN_SUMMARY_COUNTS = {
  semanticTotalVars: SEMANTIC_COLORS.length * 2 + ELEVATION_TOKENS.length,
  semanticColorRoles: SEMANTIC_COLORS.length,
  atomicTotalVars: ATOMIC_COLORS.length * 2,
  atomicSteps: ATOMIC_COLORS.length,
  typographySteps: TYPOGRAPHY_TOKENS.length,
  spacingSteps: SPACING_TOKENS.length,
  radiusSteps: RADIUS_TOKENS.length,
  dimensionSteps: DIMENSION_TOKENS.length,
  opacitySteps: OPACITY_TOKENS.length,
  elevationSteps: ELEVATION_TOKENS.length,
} as const;
