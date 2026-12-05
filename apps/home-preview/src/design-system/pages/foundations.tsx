import { useMemo, useState, type CSSProperties } from "react";
import { GlassSurface } from "@/components/ui/glass";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/segmented";
import {
  BackdropArt,
  CopyToken,
  DocPage,
  DocSection,
  DoDont,
  Preview,
  RelatedDocs,
  SpecTable,
} from "../doc";
import {
  ATOMIC_COLORS,
  ATOMIC_HUE_LABEL,
  BREAKPOINT_TOKENS,
  DIMENSION_TOKENS,
  ELEVATION_TOKENS,
  GLASS_TOKEN_NAMES,
  RADIUS_TOKENS,
  SEMANTIC_COLORS,
  SEMANTIC_GROUP_LABEL,
  SPACING_TOKENS,
  TOKEN_SUMMARY_COUNTS,
  TYPOGRAPHY_TOKENS,
  useComputedTokens,
  Z_INDEX_TOKEN_NAMES,
} from "../tokens-data";

export { IconographyPage } from "./iconography";
export { MotionPage, StatePage } from "./foundations-guide";
export {
  FeedbackFoundationPage,
  GradientPage,
  I18nPage,
  InclusiveDesignPage,
  VoiceTonePage,
  WritingPage,
} from "./foundations-rules";

export function FoundationsOverviewPage({ go }: { go?: (route: string) => void }) {
  const foundations: { route: string; title: string; description: string }[] = [
    {
      route: "foundations/tokens",
      title: "디자인 토큰",
      description: `원자 ${TOKEN_SUMMARY_COUNTS.atomicTotalVars} · 시맨틱 ${TOKEN_SUMMARY_COUNTS.semanticTotalVars} · 패딩 추가 3묶음과 글자 단계 기준`,
    },
    {
      route: "foundations/color",
      title: "색",
      description: "역할(시맨틱 162)과 팔레트(원자 332) 탭 · 라이트·다크 나란히 비교",
    },
    {
      route: "foundations/typography",
      title: "타이포그래피",
      description: "Pretendard 19단계 크기·줄간격·굵기 변형과 마진 문장 예시",
    },
    {
      route: "foundations/iconography",
      title: "아이콘",
      description: "@montage-ui/icon 361종 라이브러리와 line·fill·thick·color 사용 규칙",
    },
    {
      route: "foundations/elevation",
      title: "그림자·층위",
      description: "Elevation 12단계(normal·drop·spread), Z-Index, 떠 있는 유리 층",
    },
    {
      route: "foundations/material",
      title: "유리 재질",
      description: "얇음·보통·두꺼움 3단계 유리 토큰과 절제 규칙",
    },
    {
      route: "foundations/gradient",
      title: "그라디언트",
      description: "연구 도우미(AI) 반짝임과 16-32px 끝 흐림 마스크 제한 기준",
    },
    {
      route: "foundations/layout",
      title: "레이아웃·그리드",
      description: "대시보드형·콘텐츠형, 375·768·1200·1440 기준점, 하단 버튼 줄, Dimension 13단계",
    },
    {
      route: "foundations/spacing",
      title: "간격",
      description: "0-80px 19단계 간격 눈금과 여백 리듬 기준",
    },
    {
      route: "foundations/radius",
      title: "모서리",
      description: "0-full 12단계 모서리 곡률과 중첩 모서리 공식",
    },
    {
      route: "foundations/motion",
      title: "움직임",
      description: "실시간 --motion-* 토큰, 스프링 곡선, 동작 줄이기 대응",
    },
    {
      route: "foundations/state",
      title: "상태",
      description: "상호작용·옵션 8개 상태 비교 표와 불투명도 15단계",
    },
    {
      route: "foundations/feedback",
      title: "피드백",
      description: "겹침 층 세 강도, 2px 축소 공식 계산기, 피드백 부품 고르기",
    },
    {
      route: "foundations/voice-tone",
      title: "보이스와 톤",
      description: "차분한 조교 보이스와 상황별 톤 7가지 기준",
    },
    {
      route: "foundations/writing",
      title: "글쓰기",
      description: "단어·문장·말투·상태 구분·문장부호·요소별 작성 규칙과 부품 미리보기",
    },
    {
      route: "foundations/inclusive-design",
      title: "포용적 디자인",
      description: "4.5:1 대비, 32·40px 누름 영역, 키보드·스크린리더·동작 줄이기 11가지 기준",
    },
    {
      route: "foundations/i18n",
      title: "국제화",
      description: "한국어·일본어 대응, 날짜·상대 시각, 1.5-2.5배 글자 늘어남 기준",
    },
  ];

  return (
    <DocPage
      eyebrow="파운데이션 · 개요"
      title="조용한 본문, 떠 있는 유리"
      description="패딩은 대학원생 연구 작업 도구 마진의 디자인 시스템이에요. Wanted Montage 4.2.0 원본 토큰 위에 마진의 유리 층, 아이콘, 상태·피드백, 글쓰기 규칙을 한곳에 모았어요."
      hero={
        <>
          <BackdropArt />
          <div className="dsx-hero-overlay">
            <GlassSurface material="regular" radius={20} className="dsx-hero-pill">
              <Badge tone="active" live>
                녹음 중 12:04
              </Badge>
              <strong className="dsx-hero-pill-title">제7차 논문 지도</strong>
              <Button variant="glass-primary" size="sm">
                정리하기
              </Button>
            </GlassSurface>
          </div>
        </>
      }
    >
      <DocSection
        id="sec-principles"
        title="다섯 가지 원칙"
        description="모든 화면 결정은 아래 기준에서 시작해요. 기준이 부딪히면 위 항목이 먼저예요."
      >
        <ol className="dsx-principles">
          <li>
            <div>
              <strong>원문이 주인공</strong>
              <span>원고·받아쓴 글·PDF 위에는 장식을 두지 않아요. 본문은 면과 글자 위계, 1px 선만으로 나눠요.</span>
            </div>
          </li>
          <li>
            <div>
              <strong>유리는 떠 있는 층에만</strong>
              <span>상단 알약·메뉴·팝오버·대화상자·글 선택 막대처럼 본문 위에 떠서 돕는 층만 유리로 만들어요.</span>
            </div>
          </li>
          <li>
            <div>
              <strong>색은 뜻이 있을 때만</strong>
              <span>파랑은 주 행동과 선택, 초록은 완료, 주황은 기한, 빨강은 지남·삭제에만 써요.</span>
            </div>
          </li>
          <li>
            <div>
              <strong>숫자는 크게, 설명은 짧게</strong>
              <span>D-2, 남은 개수, 녹음 시각처럼 판단에 쓰는 숫자는 크게 두고 설명은 한 줄로 끝내요.</span>
            </div>
          </li>
          <li>
            <div>
              <strong>움직임은 결과를 알릴 때</strong>
              <span>눌렀다·옮겨 갔다·끝났다를 알리는 전환만 쓰고, 동작 줄이기를 켜면 즉시 끝내요.</span>
            </div>
          </li>
        </ol>
      </DocSection>

      <DocSection id="sec-map" title="파운데이션 구성">
        <RelatedDocs go={go} items={foundations} />
      </DocSection>

      <DocSection id="sec-sources" title="출처와 기준">
        <SpecTable
          head={["축", "원본 출처", "패딩 적용 방식"]}
          rows={[
            ["토큰(색·글자·간격·모서리·크기·그림자)", "Wanted Montage 4.2.0 (@montage-ui/core)", "theme.css 원본 변수를 그대로 읽고 다크 모드도 원본 값을 써요"],
            ["아이콘", "@montage-ui/icon 4.2.0 (361종)", "line·fill·thick·color 변형을 SEED 상태 규칙에 맞춰 적용해요"],
            ["유리 재질·스프링", "Liquid Glass UI (CSS 구현)", "WebGL 없이 CSS blur·채도·안쪽 빛으로 떠 있는 층에만 제한해요"],
            ["문서 구조·시스템 규칙", "SEED Design · 토스 TDS", "3열 문서 셸, 파운데이션 규칙, 미리보기·코드 탭, 토큰 클릭 복사"],
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

export const OverviewPage = FoundationsOverviewPage;

export function DesignTokensPage({ go }: { go?: (route: string) => void }) {
  const sampleVars = [
    "--semantic-background-neutral-primary",
    "--semantic-foreground-neutral-primary",
    "--semantic-foreground-brand-primary",
    "--typography-body2-fontSize",
    "--spacing-16",
    "--radius-12",
    "--dimension-40",
    "--opacity-74",
  ] as const;
  const computed = useComputedTokens(sampleVars);

  return (
    <DocPage
      eyebrow="파운데이션 · 디자인 토큰"
      title="디자인 토큰"
      description="토큰은 원자 토큰(--atomic-*)과 시맨틱 토큰(--semantic-*) 두 겹이에요. 원본은 Montage @montage-ui/core/theme.css이고, 패딩은 값을 덮어쓰지 않아요."
    >
      <DocSection
        id="sec-layers"
        title="두 겹 구조와 원본 출처 (8절)"
        description="화면에서는 시맨틱 토큰만 써요. 다크 모드도 Montage 원본 값을 그대로 따르고, 패딩이 더한 토큰은 세 묶음뿐이에요."
      >
        <ol className="dsx-rule-list">
          <li>
            두 겹이에요. <strong>원자 토큰</strong>(<code>--atomic-*</code>, 값 하나에 이름)과{" "}
            <strong>시맨틱 토큰</strong>(<code>--semantic-*</code>, 쓰임을 뜻함). 화면은 시맨틱 토큰만 써요.
          </li>
          <li>
            원본은 Montage <code>@montage-ui/core/theme.css</code>예요. 패딩은 값을 덮어쓰지 않아요.
            다크 모드도 원본 값이에요.
          </li>
          <li>
            패딩이 더한 토큰은 세 묶음뿐이에요: 유리(<code>--glass-*</code>), 움직임(
            <code>--motion-*</code>), 쌓임 순서(<code>--z-*</code>). 위치는{" "}
            <code>src/design/glass.css</code>, <code>src/design/tokens.css</code>예요.
          </li>
          <li>
            숫자로 직접 적지 않아요. 색·글자 크기·간격·모서리·그림자는 토큰으로 써요. 예외는
            그림·로고 기하처럼 토큰 단계가 뜻이 없는 값뿐이고, 옆에 이유를 주석으로 달아요.
          </li>
        </ol>

        <SpecTable
          head={["패딩 추가 묶음", "접두사", "파일 위치", "쓰는 곳"]}
          rows={[
            ["유리", <code>--glass-*</code>, <code>src/design/glass.css</code>, "얇음·보통·두꺼움 유리 바탕, 흐림, 반사광"],
            ["움직임", <code>--motion-*</code>, <code>src/design/tokens.css · glass.css</code>, "micro·enter·exit·page 시간과 스프링 곡선"],
            ["쌓임 순서", <code>--z-*</code>, <code>src/design/tokens.css</code>, "상단 막대, 사이드 창, 시트, 토스트 층위"],
          ]}
        />

        <div className="dsx-token-stat-grid">
          <div className="dsx-token-stat">
            <strong>{TOKEN_SUMMARY_COUNTS.semanticTotalVars}</strong>
            <span>시맨틱 변수 (색 75×2 + 그림자 12)</span>
          </div>
          <div className="dsx-token-stat">
            <strong>{TOKEN_SUMMARY_COUNTS.atomicTotalVars}</strong>
            <span>팔레트 변수 (14색 166×2)</span>
          </div>
          <div className="dsx-token-stat">
            <strong>{TOKEN_SUMMARY_COUNTS.typographySteps}</strong>
            <span>타이포그래피 단계</span>
          </div>
          <div className="dsx-token-stat">
            <strong>{TOKEN_SUMMARY_COUNTS.spacingSteps}</strong>
            <span>간격 눈금 (0-80px)</span>
          </div>
          <div className="dsx-token-stat">
            <strong>{TOKEN_SUMMARY_COUNTS.radiusSteps}</strong>
            <span>모서리 단계 (0-full)</span>
          </div>
          <div className="dsx-token-stat">
            <strong>{TOKEN_SUMMARY_COUNTS.dimensionSteps}</strong>
            <span>크기 치수 (12-64px)</span>
          </div>
          <div className="dsx-token-stat">
            <strong>{TOKEN_SUMMARY_COUNTS.opacitySteps}</strong>
            <span>불투명도 단계 (0-1)</span>
          </div>
          <div className="dsx-token-stat">
            <strong>{TOKEN_SUMMARY_COUNTS.elevationSteps}</strong>
            <span>그림자 단계</span>
          </div>
        </div>
      </DocSection>

      <DocSection
        id="sec-type-steps"
        title="글자 단계 기준"
        description="display1-3, title1-3, heading1-2, headline1-2, body1·body2(읽기용 Reading 포함), label1·label2(Reading 포함), caption1·caption2 단계를 용도에 맞춰 써요."
      >
        <SpecTable
          head={["쓰임", "단계", "크기"]}
          rows={[
            ["본문 · 입력", <code>body2</code>, "15px"],
            ["목록 행 · 버튼", <code>label1</code>, "14px"],
            ["보조 설명", <code>label2</code>, "13px"],
            ["메타 정보만", <code>caption1</code>, "12px"],
          ]}
        />
      </DocSection>

      <DocSection
        id="sec-live"
        title="실시간 계산 토큰 확인"
        description="현재 테마(라이트·다크)에서 브라우저가 실제로 계산한 값이에요. 오른쪽 위 테마 버튼으로 바꾸면 바로 갱신돼요."
      >
        <SpecTable
          head={["CSS 변수 (클릭 복사)", "실시간 계산 값", "분류"]}
          rows={sampleVars.map((name) => [
            <CopyToken key={name} token={name} />,
            <code key={`${name}-v`}>{computed[name] || "—"}</code>,
            name.split("-")[2] ?? "token",
          ])}
        />
      </DocSection>

      <DocSection id="sec-rules" title="사용 규칙">
        <DoDont
          doContent={
            <div className="dsx-token-code-sample">
              <code>color: var(--semantic-foreground-neutral-primary);</code>
              <code>padding: var(--spacing-12) var(--spacing-16);</code>
              <code>border-radius: var(--radius-12);</code>
            </div>
          }
          doText="시맨틱 토큰과 눈금 변수를 써서 라이트·다크 전환과 밀도 정렬이 자동으로 따라오게 해요."
          dontContent={
            <div className="dsx-token-code-sample">
              <code>color: #171719;</code>
              <code>padding: 13px 17px;</code>
              <code>border-radius: 9px;</code>
            </div>
          }
          dontText="hex 색이나 눈금 밖 숫자(9px, 13px, 17px)를 화면 CSS에 직접 적지 않아요."
        />
      </DocSection>

      <DocSection id="sec-related" title="관련 문서">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/color", title: "색", description: "시맨틱 162 변수 · 팔레트 332 변수 전체 목록" },
            { route: "foundations/typography", title: "타이포그래피", description: "19단계 글꼴 크기·줄간격·자간 토큰" },
            { route: "foundations/spacing", title: "간격", description: "19단계 간격 토큰" },
            { route: "foundations/radius", title: "모서리", description: "12단계 모서리 토큰" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

export function ColorPage({ go }: { go?: (route: string) => void }) {
  const [tab, setTab] = useState<"roles" | "palette">("roles");
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLowerCase();

  const semanticByGroup = useMemo(() => {
    const map = new Map<string, typeof SEMANTIC_COLORS>();
    for (const item of SEMANTIC_COLORS) {
      if (
        normalized &&
        !item.cssVar.toLowerCase().includes(normalized) &&
        !item.name.toLowerCase().includes(normalized) &&
        !item.light.toLowerCase().includes(normalized) &&
        !item.dark.toLowerCase().includes(normalized)
      ) {
        continue;
      }
      const list = map.get(item.group) ?? [];
      list.push(item);
      map.set(item.group, list);
    }
    return map;
  }, [normalized]);

  const atomicByHue = useMemo(() => {
    const map = new Map<string, typeof ATOMIC_COLORS>();
    for (const item of ATOMIC_COLORS) {
      if (
        normalized &&
        !item.cssVar.toLowerCase().includes(normalized) &&
        !item.hue.toLowerCase().includes(normalized) &&
        !item.light.toLowerCase().includes(normalized) &&
        !item.dark.toLowerCase().includes(normalized)
      ) {
        continue;
      }
      const list = map.get(item.hue) ?? [];
      list.push(item);
      map.set(item.hue, list);
    }
    return map;
  }, [normalized]);

  const semanticCount = Array.from(semanticByGroup.values()).reduce((sum, l) => sum + l.length, 0);
  const atomicCount = Array.from(atomicByHue.values()).reduce((sum, l) => sum + l.length, 0);

  return (
    <DocPage
      eyebrow="파운데이션 · 색"
      title="색"
      description={`역할(시맨틱 ${TOKEN_SUMMARY_COUNTS.semanticTotalVars}변수: 색 역할 ${TOKEN_SUMMARY_COUNTS.semanticColorRoles} + -rgb ${TOKEN_SUMMARY_COUNTS.semanticColorRoles} + 그림자 ${TOKEN_SUMMARY_COUNTS.elevationSteps})과 팔레트(원자 ${TOKEN_SUMMARY_COUNTS.atomicTotalVars}변수: ${TOKEN_SUMMARY_COUNTS.atomicSteps}단계 + -rgb)를 탭으로 나눠 라이트·다크 원본 값을 나란히 보여 줘요.`}
    >
      <DocSection
        id="sec-browser"
        title="색 토큰 브라우저"
        description="화면에서는 항상 역할(시맨틱) 토큰을 먼저 써요. 토큰 이름을 누르면 CSS 변수가 복사돼요."
      >
        <div className="dsx-filter-bar">
          <SegmentedControl
            size="small"
            label="색 분류 탭"
            value={tab}
            onValueChange={(v) => setTab(v as "roles" | "palette")}
            options={[
              { value: "roles", label: `역할 · 시맨틱 (${TOKEN_SUMMARY_COUNTS.semanticTotalVars})` },
              { value: "palette", label: `팔레트 · 원자 (${TOKEN_SUMMARY_COUNTS.atomicTotalVars})` },
            ]}
          />
          <div className="dsx-filter-search">
            <Input
              fieldSize="medium"
              type="search"
              aria-label="색 토큰 검색"
              placeholder="토큰 이름 또는 값 검색 (예: brand, neutral, blue-50)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>

        {tab === "roles" ? (
          <>
            <p className="dsx-icon-count" role="status">
              색 역할 <strong>{semanticCount}개</strong> (+ 동일 이름 <code>-rgb</code> 변수 {semanticCount}개) · 라이트 / 다크 원본 값 나란히 표시
            </p>
            {Array.from(semanticByGroup.entries()).map(([groupKey, items]) => {
              const info = SEMANTIC_GROUP_LABEL[groupKey];
              return (
                <div key={groupKey} className="dsx-color-group">
                  <div className="dsx-color-group-head">
                    <h3>{info?.title ?? groupKey}</h3>
                    {info?.note ? <p>{info.note}</p> : null}
                  </div>
                  <div className="dsx-color-table-wrap">
                    <table className="dsx-table dsx-color-table">
                      <thead>
                        <tr>
                          <th scope="col">토큰 (클릭 복사)</th>
                          <th scope="col">라이트</th>
                          <th scope="col">다크</th>
                          <th scope="col">RGB 변수</th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((item) => (
                          <tr key={item.cssVar}>
                            <td>
                              <CopyToken token={item.cssVar} />
                            </td>
                            <td>
                              <span className="dsx-color-cell">
                                <span
                                  className="dsx-color-dot"
                                  style={{ "--dsx-dot": item.light } as CSSProperties}
                                />
                                <code>{item.light}</code>
                              </span>
                            </td>
                            <td>
                              <span className="dsx-color-cell is-dark-bg">
                                <span
                                  className="dsx-color-dot"
                                  style={{ "--dsx-dot": item.dark } as CSSProperties}
                                />
                                <code>{item.dark}</code>
                              </span>
                            </td>
                            <td>
                              <CopyToken token={item.rgbVar} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
            {semanticCount === 0 ? (
              <p className="dsx-empty-note" role="status">
                일치하는 시맨틱 색 토큰이 없어요.
              </p>
            ) : null}
          </>
        ) : (
          <>
            <p className="dsx-icon-count" role="status">
              원자 팔레트 <strong>{atomicCount}단계</strong> (+ <code>-rgb</code> {atomicCount}개 = {atomicCount * 2}변수) · 각 단계의 라이트/다크 원본 값
            </p>
            {Array.from(atomicByHue.entries()).map(([hue, items]) => (
              <div key={hue} className="dsx-color-group">
                <div className="dsx-color-group-head">
                  <h3>{ATOMIC_HUE_LABEL[hue] ?? hue}</h3>
                  <p>{items.length}단계</p>
                </div>
                <div className="dsx-palette-grid">
                  {items.map((item) => (
                    <div key={item.cssVar} className="dsx-palette-card">
                      <div className="dsx-palette-dual">
                        <span
                          className="dsx-palette-half"
                          title={`라이트: ${item.light}`}
                          style={{ "--dsx-dot": item.light } as CSSProperties}
                        >
                          <small>L</small>
                        </span>
                        <span
                          className="dsx-palette-half"
                          title={`다크: ${item.dark}`}
                          style={{ "--dsx-dot": item.dark } as CSSProperties}
                        >
                          <small>D</small>
                        </span>
                      </div>
                      <CopyToken token={item.cssVar} />
                      <span className="dsx-palette-values">
                        <span>{item.light}</span>
                        <span>{item.dark}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {atomicCount === 0 ? (
              <p className="dsx-empty-note" role="status">
                일치하는 팔레트 색이 없어요.
              </p>
            ) : null}
          </>
        )}
      </DocSection>

      <DocSection
        id="sec-highlight"
        title="마진 형광펜 3종"
        description="원고와 받아쓴 글에서 문장을 표시할 때 쓰는 패딩 고유 의미 토큰이에요. 투명도(--opacity-35)를 써서 라이트·다크에서 모두 읽혀요."
      >
        <Preview
          backdrop="plain"
          code={`background: var(--mark-fill);       /* 중요 (연두) */
background: var(--mark-fill-check); /* 다시 확인 (하늘) */
background: var(--mark-fill-cite);  /* 인용할 곳 (보라) */`}
        >
          <div className="dsx-highlight-samples">
            <span className="dsx-mark-demo is-main">중요 · --mark-fill</span>
            <span className="dsx-mark-demo is-check">다시 확인 · --mark-fill-check</span>
            <span className="dsx-mark-demo is-cite">인용할 곳 · --mark-fill-cite</span>
          </div>
        </Preview>
      </DocSection>

      <DocSection id="sec-rules" title="사용 규칙">
        <DoDont
          doContent={
            <div className="dsx-inline-row">
              <Badge tone="cautionary">오늘</Badge>
              <Badge tone="negative">2일 지남</Badge>
              <Badge tone="positive">반영 완료</Badge>
            </div>
          }
          doText="색은 상태의 뜻에만 써요. 같은 색이 화면마다 같은 뜻을 가져요."
          dontContent={
            <div className="dsx-inline-row">
              <Badge tone="negative">카톡</Badge>
              <Badge tone="active">한글 파일</Badge>
              <Badge tone="positive">미팅</Badge>
            </div>
          }
          dontText="출처·분류처럼 뜻 없는 구분에 색을 나눠 주지 않아요. 중립 배지 하나로 충분해요."
        />
      </DocSection>

      <DocSection id="sec-related" title="관련 문서">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/tokens", title: "디자인 토큰", description: "원자 → 시맨틱 두 겹 구조" },
            { route: "foundations/gradient", title: "그라디언트", description: "연구 도우미(AI)와 끝 흐림 마스크 규칙" },
            { route: "foundations/state", title: "상태", description: "8개 상태 표현과 불투명도 15단계" },
            { route: "foundations/inclusive-design", title: "포용적 디자인", description: "WCAG 2.2 AA 대비와 색 외 보조 신호 규칙" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

export function TypographyPage({ go }: { go?: (route: string) => void }) {
  const [weightMode, setWeightMode] = useState<"regular" | "medium" | "bold">("bold");

  return (
    <DocPage
      eyebrow="파운데이션 · 타이포그래피"
      title="타이포그래피"
      description={`글꼴은 Pretendard Variable 하나, 크기 눈금은 Montage 원본 ${TYPOGRAPHY_TOKENS.length}단계(Reading 변형 포함) 전부예요. 굵기를 전환하며 각 단계의 마진 실제 문장을 확인하고 토큰을 복사하세요.`}
    >
      <DocSection
        id="sec-scale"
        title={`크기 눈금 (${TYPOGRAPHY_TOKENS.length}단계 전체)`}
        description="화면에서 가장 중요한 한 줄만 크게 두고, 본문·입력은 body2(15px), 목록 행·버튼은 label1(14px), 보조 설명은 label2(13px), 메타 정보만 caption1(12px)을 써요."
      >
        <div className="dsx-filter-bar">
          <SegmentedControl
            size="small"
            label="미리보기 글꼴 굵기"
            value={weightMode}
            onValueChange={(v) => setWeightMode(v as "regular" | "medium" | "bold")}
            options={[
              { value: "regular", label: "보통 (400)" },
              { value: "medium", label: "중간 (500)" },
              { value: "bold", label: "굵게 (600 / 700)" },
            ]}
          />
        </div>

        <div className="dsx-type-list">
          {TYPOGRAPHY_TOKENS.map((step) => {
            const activeWeight = step.weights[weightMode];
            const weightVar = `--typography-${step.name}-weight-${weightMode}`;
            return (
              <div key={step.name} className="dsx-type-card">
                <div className="dsx-type-card-head">
                  <div className="dsx-type-card-name">
                    <strong>{step.name}</strong>
                    <span className="dsx-type-usage">{step.usage}</span>
                  </div>
                  <div className="dsx-type-card-tokens">
                    <CopyToken token={step.fontSizeVar} />
                    <CopyToken token={weightVar} />
                  </div>
                </div>
                <p
                  className="dsx-type-sample"
                  style={
                    {
                      "--dsx-t-size": `var(${step.fontSizeVar})`,
                      "--dsx-t-lh": `var(${step.lineHeightVar})`,
                      "--dsx-t-ls": `var(${step.letterSpacingVar})`,
                      "--dsx-t-w": `var(${weightVar})`,
                    } as CSSProperties
                  }
                >
                  {step.sample}
                </p>
                <div className="dsx-type-meta">
                  <span>크기 {step.fontSize}</span>
                  <span>줄간격 {step.lineHeight}</span>
                  <span>자간 {step.letterSpacing}</span>
                  <span>
                    굵기 R {step.weights.regular} · M {step.weights.medium} · B {step.weights.bold} (현재 {activeWeight})
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </DocSection>

      <DocSection
        id="sec-tabular"
        title="숫자와 한글 줄바꿈"
        description="자릿수가 흔들리면 안 되는 곳(D-Day, 녹음 타이머, 완료 비율, 표 숫자)에는 tabular-nums를 쓰고, 한국어 본문은 어절 단위 줄바꿈(keep-all)을 유지해요."
      >
        <Preview
          backdrop="canvas"
          code={`font-size: var(--typography-display2-fontSize);
font-weight: var(--typography-display2-weight-bold);
font-variant-numeric: tabular-nums;
word-break: var(--text-word-break, keep-all);`}
        >
          <div className="dsx-num-strip">
            <span className="dsx-num-specimen">D-2</span>
            <span className="dsx-num-specimen">12:04</span>
            <span className="dsx-num-specimen is-muted">2/3</span>
          </div>
        </Preview>
      </DocSection>

      <DocSection id="sec-rules" title="사용 규칙">
        <DoDont
          doContent={
            <div className="dsx-writing-card">
              <strong className="dsx-do-title">다음 미팅까지 2일</strong>
              <span className="dsx-do-body">2장 선행연구 표에 빠진 출처 두 곳을 먼저 확인해요.</span>
              <span className="dsx-do-caption">11월 28일 (토) 14:00 · 제7차 논문 지도</span>
            </div>
          }
          doText="제목(heading2) · 본문(body2) · 보조(caption1) 3단계로 시선을 분명히 나눠요."
          dontContent={
            <div className="dsx-writing-card">
              <span className="dsx-do-caption">다음 미팅까지 2일</span>
              <span className="dsx-do-caption">2장 선행연구 표에 빠진 출처 두 곳을 먼저 확인해요.</span>
              <span className="dsx-do-caption">11월 28일 (토) 14:00 · 제7차 논문 지도</span>
            </div>
          }
          dontText="본문까지 12px(caption1)로 작게 몰아 위계를 지우거나, 눈금 밖 px을 임의로 섞지 않아요."
        />
      </DocSection>

      <DocSection id="sec-related" title="관련 문서">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/writing", title: "글쓰기", description: "제목·설명·버튼의 한국어 작성 규칙" },
            { route: "foundations/i18n", title: "국제화", description: "일본어 글꼴 순서(Pretendard JP → Hiragino Sans → Noto Sans JP)" },
            { route: "foundations/tokens", title: "디자인 토큰", description: "글자 단계 요약과 CSS 변수 참조" },
            { route: "foundations/inclusive-design", title: "포용적 디자인", description: "글자 확대(rem)와 대비 기준" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

export function ElevationPage({ go }: { go?: (route: string) => void }) {
  const zValues = useComputedTokens(Z_INDEX_TOKEN_NAMES);
  const glassValues = useComputedTokens(GLASS_TOKEN_NAMES);
  const groups: { kind: "normal" | "drop" | "spread"; title: string; desc: string }[] = [
    { kind: "normal", title: "Normal 그림자 (5단계)", desc: "카드·메뉴·팝오버·대화상자처럼 사각형 층위에 써요." },
    { kind: "drop", title: "Drop 그림자 (5단계)", desc: "비정형 모양이나 툴팁 화살표·플로팅 핸들의 filter: drop-shadow에 써요." },
    { kind: "spread", title: "Spread 그림자 (2단계)", desc: "사방으로 고르게 퍼지는 떠 있는 시트·카드에 써요." },
  ];

  return (
    <DocPage
      eyebrow="파운데이션 · 그림자·층위"
      title="그림자·층위"
      description={`그림자는 ‘떠 있다’는 뜻이에요. Montage 원본 그림자 ${ELEVATION_TOKENS.length}단계와 Z-Index 층위, 그리고 떠 있는 층에만 제한하는 유리 재질을 함께 정의해요.`}
    >
      <DocSection
        id="sec-shadows"
        title={`그림자 토큰 (${ELEVATION_TOKENS.length}단계 전부)`}
        description="화면에 붙은 본문 카드에는 그림자 대신 1px 선(--semantic-line-neutral-secondary)이나 바탕 차이를 써요."
      >
        {groups.map((g) => {
          const items = ELEVATION_TOKENS.filter((e) => e.kind === g.kind);
          return (
            <div key={g.kind} className="dsx-elev-group">
              <h3>{g.title}</h3>
              <p className="dsx-section-desc">{g.desc}</p>
              <div className="dsx-elev-grid">
                {items.map((item) => (
                  <div key={item.cssVar} className="dsx-elev-card-wrap">
                    <div
                      className="dsx-elev-sample"
                      data-kind={item.kind}
                      style={{ "--dsx-elev-shadow": `var(${item.cssVar})` } as CSSProperties}
                    >
                      <strong>{item.step}</strong>
                    </div>
                    <CopyToken token={item.cssVar} />
                    <span className="dsx-elev-usage">{item.usage}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </DocSection>

      <DocSection
        id="sec-glass"
        title="떠 있는 층의 유리 재질"
        description="유리는 본문 위에 떠서 작업을 돕는 층(상단 유리 알약·메뉴·선택 막대·대화상자)에만 써요. 한 화면에 유리 면은 많아야 두 개로 절제해요."
      >
        <Preview backdrop="art" switchable minHeight={200}>
          <div className="dsx-glass-trio">
            {(["thin", "regular", "thick"] as const).map((m) => (
              <GlassSurface key={m} material={m} radius={20} className="dsx-glass-card">
                <strong>{m === "thin" ? "얇음 thin" : m === "regular" ? "보통 regular" : "두꺼움 thick"}</strong>
                <span>
                  흐림 {glassValues[m === "thin" ? "--glass-blur-thin" : m === "regular" ? "--glass-blur" : "--glass-blur-thick"] || "—"}
                </span>
              </GlassSurface>
            ))}
          </div>
        </Preview>
      </DocSection>

      <DocSection
        id="sec-zindex"
        title="Z-Index 층위 순서"
        description="앱 내부 층위(--z-*)는 모두 Montage 모달(--zIndex-modal) 아래에 순서대로 놓여요."
      >
        <SpecTable
          head={["토큰 (클릭 복사)", "계산된 값", "역할"]}
          rows={Z_INDEX_TOKEN_NAMES.map((name) => [
            <CopyToken key={name} token={name} />,
            <code key={`${name}-v`}>{zValues[name] || "—"}</code>,
            name === "--zIndex-modal"
              ? "Montage 모달·알림 최상위 층"
              : name === "--z-topbar"
                ? "고정 상단 막대·유리 알약"
                : name === "--z-toast"
                  ? "토스트 알림"
                  : name === "--z-sheet"
                    ? "겹쳐 뜨는 시트·서랍"
                    : "앱 레이아웃 층위",
          ])}
        />
      </DocSection>

      <DocSection id="sec-rules" title="사용 규칙">
        <DoDont
          doContent={
            <div className="dsx-elev-dodont">
              <BackdropArt />
              <GlassSurface material="regular" radius={12} className="dsx-elev-float-bar">
                형광펜 · 고칠 것 · AI
              </GlassSurface>
            </div>
          }
          doText="그림자와 유리는 본문 위에 잠시 떠서 돕는 메뉴·도구 막대·대화상자에만 써요."
          dontContent={
            <div className="dsx-stack-sm">
              {[1, 2, 3].map((i) => (
                <GlassSurface key={i} material="thin" radius={12} className="dsx-elev-dont-row">
                  할 일 {i}
                </GlassSurface>
              ))}
            </div>
          }
          dontText="목록 행이나 본문 카드에 유리나 큰 그림자를 깔지 않아요."
        />
      </DocSection>

      <DocSection id="sec-related" title="관련 문서">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/material", title: "유리 재질", description: "유리 3단계 토큰과 투명도 줄이기 대응" },
            { route: "foundations/radius", title: "모서리", description: "떠 있는 층과 카드의 모서리 눈금" },
            { route: "components/surface", title: "Glass Surface", description: "GlassSurface 컴포넌트 사용법" },
            { route: "components/dialog", title: "Dialog", description: "두꺼운 유리 대화상자" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

export function MaterialPage({ go }: { go?: (route: string) => void }) {
  const glassValues = useComputedTokens(GLASS_TOKEN_NAMES);
  return (
    <DocPage
      eyebrow="파운데이션 · 유리 재질"
      title="유리 재질"
      description="유리 재질은 흐림·채도·안쪽 빛 두 줄·반사광을 CSS 변수(design/glass.css)로 조합해 만들어요. 상단 알약·메뉴·선택 막대·대화상자처럼 떠 있는 층에만 써요."
      hero={
        <>
          <BackdropArt />
          <div className="dsx-glass-trio dsx-hero-overlay">
            {(["thin", "regular", "thick"] as const).map((m) => (
              <GlassSurface key={m} material={m} radius={20} className="dsx-glass-card">
                <strong>{m === "thin" ? "얇음" : m === "regular" ? "보통" : "두꺼움"}</strong>
                <span>{m}</span>
              </GlassSurface>
            ))}
          </div>
        </>
      }
    >
      <DocSection id="sec-tiers" title="세 단계와 토큰">
        <SpecTable
          head={["토큰 (클릭 복사)", "실시간 계산 값", "쓰는 곳"]}
          rows={GLASS_TOKEN_NAMES.map((token) => [
            <CopyToken key={token} token={token} />,
            <code key={`${token}-v`} className="dsx-code-ellipsis">
              {glassValues[token] || "—"}
            </code>,
            token.includes("thin")
              ? "보기 전환 렌즈, 작은 칩"
              : token.includes("thick")
                ? "대화상자, 검색 모달"
                : "메뉴·선택 막대·상단 유리 알약",
          ])}
        />
      </DocSection>
      <DocSection id="sec-rules" title="절제 규칙">
        <DoDont
          doContent={
            <div className="dsx-elev-dodont">
              <BackdropArt />
              <GlassSurface material="regular" radius={12} className="dsx-elev-float-bar">
                + 피드백 · + 할 일 · 형광펜
              </GlassSurface>
            </div>
          }
          doText="글 위에 잠깐 떠서 일을 돕는 층에만 써요."
          dontContent={
            <div className="dsx-stack-sm">
              {[1, 2, 3].map((i) => (
                <GlassSurface key={i} material="thin" radius={12} className="dsx-elev-dont-row">
                  할 일 {i}
                </GlassSurface>
              ))}
            </div>
          }
          dontText="목록 행·본문 카드처럼 화면에 붙은 면을 유리로 만들지 않아요."
        />
      </DocSection>
      <DocSection id="sec-related" title="관련 문서">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/elevation", title: "그림자·층위", description: "Elevation 12단계와 Z-Index" },
            { route: "foundations/feedback", title: "피드백", description: "조작 부품의 유리 부풂(1.2배 이하) 규칙" },
            { route: "foundations/inclusive-design", title: "포용적 디자인", description: "prefers-reduced-transparency 대응" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

export function LayoutPage({ go }: { go?: (route: string) => void }) {
  return (
    <DocPage
      eyebrow="파운데이션 · 레이아웃·그리드"
      title="레이아웃·그리드"
      description={`대시보드형 작업 화면과 콘텐츠형 문서 화면의 배치 규칙, 너비 기준점(375·768·1200·1440), 대화상자 버튼 줄과 Montage 크기(dimension) ${DIMENSION_TOKENS.length}단계를 정의해요.`}
    >
      <DocSection
        id="sec-types"
        title="화면 유형과 영역 (7절)"
        description="화면 목적에 따라 대시보드형과 콘텐츠형 두 가지 골격을 나눠 써요."
      >
        <ol className="dsx-rule-list">
          <li>
            <strong>대시보드형 (마진 작업 화면)</strong>: 본문은 최대 폭을 두고 남는 공간에서 가운데
            정렬해요. 사이드 창을 열고 닫아도 같은 규칙으로 다시 배치돼요.
          </li>
          <li>
            <strong>콘텐츠형 (소개 화면 · 패딩 문서)</strong>: 12열, 최대 폭 1040px 기본, 넓은 탐색
            화면만 1280px예요.
          </li>
          <li>
            <strong>줄 안 배치</strong>: 오토레이아웃처럼 정해요. 왼쪽 묶음 / 오른쪽 묶음(
            <code>space-between</code>), 세로 가운데, 간격은 <code>--spacing-*</code> 토큰을 써요.
          </li>
          <li>
            <strong>대화상자·폼 하단 버튼 줄</strong>: 오른쪽 끝 정렬, 주 행동이 맨 오른쪽, 간격
            8px이에요. 설명이 있으면 설명은 왼쪽에 둬요. 600px 이하에서는 버튼이 같은 폭으로 가로를
            채워요.
          </li>
          <li>
            <strong>중첩 모서리</strong>: 안쪽 요소의 모서리 = 바깥 모서리 − 안쪽 여백이에요. 안쪽
            여백은 상하좌우 같게 맞춰요.
          </li>
          <li>
            <strong>화면 영역</strong>: 상단 막대 · 본문 · 사이드 창(도우미·할 일·결정·자료) · 아이콘
            레일로 구성해요.
          </li>
        </ol>

        <Preview
          backdrop="canvas"
          caption="대화상자·폼 하단 버튼 줄 규칙: 설명은 왼쪽, 버튼은 오른쪽 끝 정렬(간격 8px, 주 행동 맨 오른쪽). 600px 이하에서는 버튼이 같은 폭으로 채워져요."
        >
          <div className="dsx-dialog-foot-demo">
            <span className="dsx-dialog-foot-note">저장하면 교수님 검토 화면에 반영돼요.</span>
            <div className="dsx-dialog-foot-btns">
              <Button size="sm" variant="outline">
                취소
              </Button>
              <Button size="sm">저장</Button>
            </div>
          </div>
        </Preview>
      </DocSection>

      <DocSection
        id="sec-breakpoints"
        title="너비 기준점과 12열 그리드"
        description="마진 화면은 375 · 768 · 1200 · 1440 네 기준점으로 배치를 바꿔요. 768 아래에서는 왼쪽 메뉴를 상단·하단 내비게이션으로 합쳐요."
      >
        <SpecTable
          head={["너비 기준점", "역할", "화면 배치 변화"]}
          rows={[
            ["375px", "모바일", "한 열 흐름, 왼쪽 메뉴를 상단·하단 내비게이션으로 합침"],
            ["768px", "태블릿", "768px 이상부터 사이드 탐색 표시, 좁은 사이드 창은 겹침 서랍"],
            ["1200px", "사이드 창 고정", "본문 옆에 사이드 창(도우미·할 일·결정·자료)과 아이콘 레일 고정"],
            ["1440px", "넓은 데스크톱", "최대 폭을 유지하며 남는 공간에서 가운데 정렬"],
          ]}
        />

        <Preview backdrop="canvas" caption="콘텐츠형 12열 그리드(기본 최대 폭 1040px, 넓은 탐색 화면 1280px). 좁은 화면에서는 4열로 접혀요.">
          <div className="dsx-grid-demo" aria-hidden="true">
            {Array.from({ length: 12 }, (_, i) => (
              <span key={i}>{i + 1}</span>
            ))}
          </div>
        </Preview>

        <SpecTable
          head={["Montage 중단점", "값", "참고"]}
          rows={BREAKPOINT_TOKENS.map((bp) => [
            <strong key={bp.name}>{bp.name}</strong>,
            <code key={`${bp.name}-v`}>{bp.value}</code>,
            "Montage @montage-ui/core 원본 중단점 토큰",
          ])}
        />
      </DocSection>

      <DocSection
        id="sec-dimension"
        title={`크기 토큰 · Dimension (${DIMENSION_TOKENS.length}단계)`}
        description="아이콘, 버튼 높이, 입력칸 높이, 아바타 크기를 --dimension-* 눈금으로 맞춰요. 누르면 변수가 복사돼요."
      >
        <SpecTable
          head={["토큰 (클릭 복사)", "값", "미리보기", "주 사용처"]}
          rows={DIMENSION_TOKENS.map((item) => [
            <CopyToken key={item.cssVar} token={item.cssVar} />,
            <code key={`${item.cssVar}-v`}>{item.value}</code>,
            <span
              key={`${item.cssVar}-p`}
              className="dsx-dim-box"
              style={{ "--dsx-dim": `var(${item.cssVar})` } as CSSProperties}
            />,
            item.numeric <= 16
              ? "작은 배지·보조 아이콘"
              : item.numeric <= 24
                ? "기본·탐색 아이콘"
                : item.numeric <= 36
                  ? "작은 버튼·칩·데스크톱 아이콘 버튼"
                  : item.numeric <= 48
                    ? "기본 입력칸(40)·대형 버튼·터치 영역(40-48)"
                    : "아바타·에셋 카드(56-64)",
          ])}
        />
      </DocSection>

      <DocSection id="sec-rules" title="사용 규칙">
        <DoDont
          doContent={
            <div className="dsx-layout-demo">
              <span>본문 (최대 폭 · 가운데 정렬)</span>
              <span>사이드 창 (고정 폭)</span>
            </div>
          }
          doText="최대 폭과 오토레이아웃 규칙을 지키고, 사이드 창을 여닫아도 본문이 같은 규칙으로 배치되게 해요."
          dontContent={
            <div className="dsx-layout-demo is-cramped">
              <span>폭 고정 620px</span>
              <span>가로 넘침 유발</span>
            </div>
          }
          dontText="고정 px 폭을 겹쳐 375px 모바일에서 가로 스크롤이 생기게 두지 않아요."
        />
      </DocSection>

      <DocSection id="sec-related" title="관련 문서">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/spacing", title: "간격", description: "거터·안쪽 여백 19단계" },
            { route: "foundations/radius", title: "모서리", description: "바깥 모서리 − 안쪽 여백 중첩 공식" },
            { route: "foundations/inclusive-design", title: "포용적 디자인", description: "40px 터치 영역과 글자 확대 대응" },
            { route: "screens/home", title: "홈 화면 시안", description: "실제 셸과 그리드 적용 예시" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

export function SpacingPage({ go }: { go?: (route: string) => void }) {
  return (
    <DocPage
      eyebrow="파운데이션 · 간격"
      title="간격"
      description={`Montage 간격 눈금 ${SPACING_TOKENS.length}단계(0-80px, 4배수 기본 + 0.5/2px 미세 조정)예요. 같은 무리 안은 좁게, 다른 구역 사이는 넓게 벌려 시선 흐름을 만들어요.`}
    >
      <DocSection
        id="sec-concept"
        title="여백 리듬 기준"
        description="홀수나 눈금 밖 숫자(5px, 11px, 18px 등)를 쓰지 않고 아래 네 구간으로 맞춰요."
      >
        <SpecTable
          head={["구간", "권장 토큰", "쓰는 곳"]}
          rows={[
            ["요소 안 미세 간격", "--spacing-2 · --spacing-4 · --spacing-6", "아이콘과 글자 사이, 배지 안쪽 여백"],
            ["같은 무리 안", "--spacing-8 · --spacing-12 · --spacing-16", "버튼 묶음, 입력칸과 라벨, 목록 줄 간격"],
            ["구역 사이", "--spacing-24 · --spacing-32", "카드 안쪽 여백, 페이지 섹션 구분"],
            ["화면 바깥·대형 구분", "--spacing-40 · --spacing-48 · --spacing-64 · --spacing-80", "페이지 상하 패딩, 랜딩 섹션 간격"],
          ]}
        />
      </DocSection>

      <DocSection
        id="sec-tokens"
        title={`간격 토큰 (${SPACING_TOKENS.length}단계 전체)`}
        description="토큰을 누르면 var(--spacing-*)가 복사돼요."
      >
        <SpecTable
          head={["토큰 (클릭 복사)", "값", "미리보기"]}
          rows={SPACING_TOKENS.map((item) => [
            <CopyToken key={item.cssVar} token={item.cssVar} />,
            <code key={`${item.cssVar}-v`}>{item.value}</code>,
            <span key={`${item.cssVar}-bar`} className="dsx-spacing-bar-wrap">
              <span
                className="dsx-spacing-bar"
                style={{ "--dsx-bar-w": `var(${item.cssVar})` } as CSSProperties}
              />
            </span>,
          ])}
        />
      </DocSection>

      <DocSection id="sec-rules" title="사용 규칙">
        <DoDont
          doContent={
            <div className="dsx-spacing-dodont is-good">
              <strong>미팅 제목</strong>
              <span>11월 28일 (토) 14:00</span>
              <p>선행연구 비교 기준 3가지를 확정해요.</p>
            </div>
          }
          doText="제목과 날짜는 --spacing-4로 묶고, 본문과는 --spacing-16으로 떼어 무리를 드러내요."
          dontContent={
            <div className="dsx-spacing-dodont is-flat">
              <strong>미팅 제목</strong>
              <span>11월 28일 (토) 14:00</span>
              <p>선행연구 비교 기준 3가지를 확정해요.</p>
            </div>
          }
          dontText="모든 줄 사이를 똑같은 간격으로 두면 제목과 설명의 관계가 흐려져요."
        />
      </DocSection>

      <DocSection id="sec-related" title="관련 문서">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/layout", title: "레이아웃·그리드", description: "기준점과 Dimension 13단계" },
            { route: "foundations/radius", title: "모서리", description: "안쪽 여백과 맞물리는 모서리 계산" },
            { route: "foundations/tokens", title: "디자인 토큰", description: "전체 토큰 수량과 참조 기준" },
            { route: "patterns/list", title: "Section & List row", description: "목록 줄 높이와 패딩 적용 예" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

export function RadiusPage({ go }: { go?: (route: string) => void }) {
  return (
    <DocPage
      eyebrow="파운데이션 · 모서리"
      title="모서리"
      description={`Montage 모서리 ${RADIUS_TOKENS.length}단계(--radius-0부터 --radius-full)예요. 요소의 크기와 중첩 깊이에 따라 곡률을 맞춰요.`}
    >
      <DocSection
        id="sec-tokens"
        title={`모서리 토큰 (${RADIUS_TOKENS.length}단계 전체)`}
        description="토큰을 누르면 var(--radius-*)가 복사돼요."
      >
        <div className="dsx-radius-grid">
          {RADIUS_TOKENS.map((item) => (
            <div key={item.cssVar} className="dsx-radius-card">
              <span
                className="dsx-radius-preview"
                style={{ "--dsx-rad": `var(${item.cssVar})` } as CSSProperties}
              />
              <CopyToken token={item.cssVar} />
              <span className="dsx-token-val">{item.value}</span>
            </div>
          ))}
        </div>
      </DocSection>

      <DocSection
        id="sec-nesting"
        title="중첩 모서리 규칙"
        description="바깥 카드 안에 작은 카드나 버튼을 넣을 때는 ‘안쪽 모서리 = 바깥 모서리 − 안쪽 여백’에 맞추고, 안쪽 여백은 상하좌우 같게 둬요."
      >
        <Preview
          backdrop="canvas"
          code={`.outer-card {
  padding: var(--spacing-8);
  border-radius: var(--radius-20);
}
.inner-item {
  border-radius: var(--radius-12); /* 20 - 8 = 12 */
}`}
        >
          <div className="dsx-radius-nest-outer">
            <div className="dsx-radius-nest-inner">
              바깥 radius-20 · 패딩 8px → 안쪽 radius-12
            </div>
          </div>
        </Preview>

        <SpecTable
          head={["요소", "권장 토큰", "예"]}
          rows={[
            ["인라인 코드·작은 태그", "--radius-4 · --radius-8", "키보드 배지(Kbd), 작은 칩"],
            ["버튼·입력칸·메뉴 항목", "--radius-10 · --radius-12", "Button, TextField, Select, ListRow"],
            ["카드·도구 막대·대화상자", "--radius-16 · --radius-20", "미리보기 틀, 유리 메뉴, 모달"],
            ["대형 시트·벤토 타일", "--radius-24 · --radius-32", "첫 화면 벤토, 바텀 시트 상단"],
            ["알약·원형 버튼", "--radius-full", "상단 유리 알약, 상태 배지, 아이콘 버튼"],
          ]}
        />
      </DocSection>

      <DocSection id="sec-rules" title="사용 규칙">
        <DoDont
          doContent={
            <div className="dsx-radius-nest-outer">
              <div className="dsx-radius-nest-inner">안쪽 radius-12</div>
            </div>
          }
          doText="바깥(20)과 안쪽(12) 모서리가 패딩(8)만큼 동심원으로 맞물리게 해요."
          dontContent={
            <div className="dsx-radius-nest-outer">
              <div className="dsx-radius-nest-inner is-wrong">안쪽도 radius-20</div>
            </div>
          }
          dontText="안쪽과 바깥에 똑같은 큰 반지름을 주면 모서리 틈이 두꺼워져 어색해져요."
        />
      </DocSection>

      <DocSection id="sec-related" title="관련 문서">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/spacing", title: "간격", description: "중첩 패딩 눈금" },
            { route: "foundations/layout", title: "레이아웃·그리드", description: "안쪽 여백과 중첩 모서리 규칙" },
            { route: "components/surface", title: "Glass Surface", description: "radius 옵션" },
            { route: "components/button", title: "Button", description: "버튼 크기별 모서리" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}
