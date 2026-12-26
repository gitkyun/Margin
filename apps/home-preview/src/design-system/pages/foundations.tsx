import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import {
  IconDocumentText,
  IconDocumentTextFill,
  IconMicrophone,
  IconMicrophoneFill,
  IconSend,
  IconSendFill,
  IconSparkleFill,
} from "@montage-ui/icon";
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
import "./dsf-a.css";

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

const SEED_SHADOW_TOKEN_NAMES = [
  "--shadow-s1",
  "--shadow-s2",
  "--shadow-s3",
] as const;

const MATERIAL_CONTROL_TOKEN_NAMES = [
  "--glass-lens-blur",
  "--glass-lens-magnify",
  "--glass-switch-stretch",
  "--glass-switch-swell-y",
  "--glass-cap-scale",
  "--glass-hover-scale",
  "--glass-press-scale",
] as const;

const Z_INDEX_ROLE: Record<string, string> = {
  "--z-behind": "배경 장식 · 뒤쪽 층",
  "--z-raised": "카드 내부 강조 · 국소 겹침",
  "--z-sticky": "표 머리 · 구간 고정 줄",
  "--z-topbar": "고정 상단 막대 · 유리 알약",
  "--z-sidebar": "왼쪽 탐색 · 사이드 창",
  "--z-sheet": "겹쳐 뜨는 시트 · 서랍",
  "--z-toast": "토스트 알림",
  "--z-skip": "본문 바로가기 링크",
  "--z-tour": "온보딩 안내 말풍선",
  "--zIndex-modal": "Montage 모달 · 알림 최상위 층",
};

interface OverviewCardItem {
  route: string;
  title: string;
  description: string;
  preview: ReactNode;
}

/* ───────────────────────── 1. 파운데이션 개요 ───────────────────────── */
export function FoundationsOverviewPage({ go }: { go?: (route: string) => void }) {
  const foundations: OverviewCardItem[] = [
    {
      route: "foundations/tokens",
      title: "디자인 토큰",
      description: `원자 ${TOKEN_SUMMARY_COUNTS.atomicTotalVars} · 시맨틱 ${TOKEN_SUMMARY_COUNTS.semanticTotalVars} · 패딩 추가 3묶음과 글자 단계 기준`,
      preview: (
        <div className="dsf-a-mini-tokens" aria-hidden="true">
          <span className="dsf-a-mini-pill">
            <span className="dsf-a-mini-dot" />
            atomic
          </span>
          <span className="dsf-a-muted">→</span>
          <span className="dsf-a-mini-pill is-brand">semantic</span>
        </div>
      ),
    },
    {
      route: "foundations/color",
      title: "색",
      description: `역할(시맨틱 ${TOKEN_SUMMARY_COUNTS.semanticTotalVars})과 팔레트(원자 ${TOKEN_SUMMARY_COUNTS.atomicTotalVars}) 탭 · 라이트·다크 비교`,
      preview: (
        <div className="dsf-a-mini-colors" aria-hidden="true">
          <span className="dsf-a-mini-swatch is-ink" />
          <span className="dsf-a-mini-swatch is-brand" />
          <span className="dsf-a-mini-swatch is-pos" />
          <span className="dsf-a-mini-swatch is-caut" />
          <span className="dsf-a-mini-swatch is-neg" />
        </div>
      ),
    },
    {
      route: "foundations/typography",
      title: "타이포그래피",
      description: `Pretendard ${TYPOGRAPHY_TOKENS.length}단계 크기·줄간격·굵기 변형과 마진 문장 예시`,
      preview: (
        <div className="dsf-a-mini-typo" aria-hidden="true">
          <span className="dsf-a-mini-typo-lg">가나다 D-2</span>
          <span className="dsf-a-mini-typo-md">본문 body2 · 15px</span>
          <span className="dsf-a-mini-typo-sm">메타 caption1 · 12px</span>
        </div>
      ),
    },
    {
      route: "foundations/iconography",
      title: "아이콘",
      description: "@montage-ui/icon 361종 라이브러리와 line·fill·thick·color 사용 규칙",
      preview: (
        <div className="dsf-a-mini-icons" aria-hidden="true">
          <IconMicrophone width={18} height={18} />
          <IconDocumentText width={18} height={18} />
          <IconSend width={18} height={18} />
          <IconMicrophoneFill width={18} height={18} className="is-fill" />
          <IconDocumentTextFill width={18} height={18} className="is-fill" />
          <IconSendFill width={18} height={18} className="is-fill" />
        </div>
      ),
    },
    {
      route: "foundations/elevation",
      title: "그림자·층위",
      description: `Elevation ${ELEVATION_TOKENS.length}단계(normal·drop·spread), SEED s1-s3, Z-Index`,
      preview: (
        <div className="dsf-a-mini-elev" aria-hidden="true">
          <span className="dsf-a-mini-elev-box">평면</span>
          <span className="dsf-a-mini-elev-box is-s1">s1</span>
          <span className="dsf-a-mini-elev-box is-s3">s3</span>
        </div>
      ),
    },
    {
      route: "foundations/material",
      title: "유리 재질",
      description: "얇음·보통·두꺼움 3단계 유리 토큰과 절제 규칙",
      preview: (
        <>
          <div className="dsf-a-mini-glass-bg" aria-hidden="true">
            <span className="dsf-a-mini-orb" />
            <span className="dsf-a-mini-orb is-violet" />
          </div>
          <GlassSurface material="regular" radius={12} className="dsf-a-mini-glass-card">
            blur 14px
          </GlassSurface>
        </>
      ),
    },
    {
      route: "foundations/gradient",
      title: "그라디언트",
      description: "연구 도우미(AI) 반짝임과 16-32px 끝 흐림 마스크 제한 기준",
      preview: (
        <div className="dsf-a-mini-grad" aria-hidden="true">
          <span className="dsx-grad-ai-badge">
            <IconSparkleFill width={16} height={16} />
          </span>
          <div className="dsf-a-mini-grad-lines">
            <span className="dsx-grad-ai-bar" />
            <span className="dsx-grad-ai-bar is-short" />
          </div>
        </div>
      ),
    },
    {
      route: "foundations/layout",
      title: "레이아웃·그리드",
      description: `대시보드형·콘텐츠형, 768·992·1200·1600 기준점, Dimension ${DIMENSION_TOKENS.length}단계`,
      preview: (
        <div className="dsf-a-mini-layout" aria-hidden="true">
          <span />
          <span className="is-main" />
          <span />
        </div>
      ),
    },
    {
      route: "foundations/spacing",
      title: "간격",
      description: `0-80px ${SPACING_TOKENS.length}단계 간격 눈금과 여백 리듬 기준`,
      preview: (
        <div className="dsf-a-mini-spacing" aria-hidden="true">
          <span className="dsf-a-mini-sp-row">
            <span className="dsf-a-mini-sp-bar is-4" /> 4
          </span>
          <span className="dsf-a-mini-sp-row">
            <span className="dsf-a-mini-sp-bar is-8" /> 8
          </span>
          <span className="dsf-a-mini-sp-row">
            <span className="dsf-a-mini-sp-bar is-16" /> 16
          </span>
          <span className="dsf-a-mini-sp-row">
            <span className="dsf-a-mini-sp-bar is-32" /> 32
          </span>
        </div>
      ),
    },
    {
      route: "foundations/radius",
      title: "모서리",
      description: `0-full ${RADIUS_TOKENS.length}단계 모서리 곡률과 중첩 모서리 공식`,
      preview: (
        <div className="dsf-a-mini-radii" aria-hidden="true">
          <span className="dsf-a-mini-rad dsf-a-r-4" />
          <span className="dsf-a-mini-rad dsf-a-r-12" />
          <span className="dsf-a-mini-rad dsf-a-r-16" />
          <span className="dsf-a-mini-rad dsf-a-r-full" />
        </div>
      ),
    },
    {
      route: "foundations/motion",
      title: "움직임",
      description: "실시간 --motion-* 토큰, 스프링 곡선, 동작 줄이기 대응",
      preview: (
        <div className="dsf-a-mini-motion" aria-hidden="true">
          <span className="dsf-a-mini-motion-ghost" />
          <span className="dsf-a-muted">→</span>
          <span className="dsf-a-mini-motion-dot" />
        </div>
      ),
    },
    {
      route: "foundations/state",
      title: "상태",
      description: "상호작용·옵션 8개 상태 비교 표와 불투명도 15단계",
      preview: (
        <div className="dsf-a-mini-states" aria-hidden="true">
          <span className="dsf-a-mini-state-chip">기본</span>
          <span className="dsf-a-mini-state-chip is-selected">선택</span>
          <span className="dsf-a-mini-state-chip is-disabled">비활성</span>
        </div>
      ),
    },
    {
      route: "foundations/feedback",
      title: "피드백",
      description: "겹침 층 세 강도, 2px 축소 공식 계산기, 피드백 부품 고르기",
      preview: (
        <div className="dsf-a-mini-fb" aria-hidden="true">
          <span className="dsf-a-mini-fb-tile">5%</span>
          <span className="dsf-a-mini-fb-tile is-pressed">12% · -2px</span>
        </div>
      ),
    },
    {
      route: "foundations/voice-tone",
      title: "보이스와 톤",
      description: "차분한 조교 보이스와 상황별 톤 7가지 기준",
      preview: (
        <div className="dsf-a-mini-quote" aria-hidden="true">
          수정 결과를 저장했어요.
        </div>
      ),
    },
    {
      route: "foundations/writing",
      title: "글쓰기",
      description: "단어·문장·말투·상태 구분·문장부호·요소별 작성 규칙과 부품 미리보기",
      preview: (
        <div className="dsf-a-mini-writing" aria-hidden="true">
          <del>전사</del>
          <span className="dsf-a-muted">→</span>
          <strong>받아쓰기</strong>
        </div>
      ),
    },
    {
      route: "foundations/inclusive-design",
      title: "포용적 디자인",
      description: "4.5:1 대비, 32·40px 누름 영역, 키보드·스크린리더·동작 줄이기 11가지 기준",
      preview: (
        <div className="dsf-a-mini-a11y" aria-hidden="true">
          <span className="dsf-a-mini-contrast">4.5:1 AA</span>
          <span className="dsf-a-mini-hit">40px</span>
        </div>
      ),
    },
    {
      route: "foundations/i18n",
      title: "국제화",
      description: "한국어·일본어 대응, 날짜·상대 시각, 1.5-2.5배 글자 늘어남 기준",
      preview: (
        <div className="dsf-a-mini-i18n" aria-hidden="true">
          <span>KO 저장됨</span>
          <span>JA 保存済み</span>
        </div>
      ),
    },
  ];

  return (
    <DocPage
      eyebrow="파운데이션 · 개요"
      title="조용한 본문, 떠 있는 유리"
      description="패딩은 대학원생 연구 작업 도구 마진의 디자인 시스템이에요. Wanted Montage 4.2.0 원본 토큰 위에 마진의 유리 층, 아이콘, 상태·피드백, 글쓰기 규칙을 한곳에 모았어요."
    >
      <Preview
        backdrop="canvas"
        minHeight={280}
        caption="원고와 받아쓴 글은 불투명한 종이 면에 1px 선과 글자 위계만으로 정리하고, 녹음기·도구 막대처럼 돕는 층만 유리로 띄워요."
      >
        <div className="dsf-a-ov-hero">
          <div className="dsf-a-ov-paper">
            <div className="dsf-a-ov-paper-head">
              <div>
                <p className="dsf-a-ov-paper-title">2장 선행연구 비교 기준</p>
                <span className="dsf-a-ov-paper-meta">11월 28일 (토) 14:00 · 제7차 논문 지도 · 저장됨</span>
              </div>
              <div className="dsx-inline-row is-tight">
                <Badge tone="active">오늘</Badge>
                <Badge>수정 내용 확인</Badge>
              </div>
            </div>
            <p className="dsf-a-ov-paper-body">
              지난 미팅 받아쓴 글에서 교수님이 짚어 주신{" "}
              <span className="dsf-a-ov-mark">비교 기준 세 가지</span>를 먼저 정리했어요.{" "}
              <span className="dsf-a-ov-mark is-check">표 2.1 출처</span>를 다시 확인한 뒤 교수님께 보내기 준비를 마쳐요.
            </p>
          </div>
          <div className="dsf-a-ov-float-wrap">
            <BackdropArt />
            <GlassSurface material="regular" radius={20} className="dsf-a-ov-float-pill">
              <Badge tone="active" live>
                녹음 중 12:04
              </Badge>
              <strong className="dsx-hero-pill-title">제7차 논문 지도</strong>
              <Button variant="glass-primary" size="sm">
                정리하기
              </Button>
            </GlassSurface>
          </div>
        </div>
      </Preview>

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
              <span>주 행동과 오늘, 추가 수정 필요는 파랑으로 보여요. 주황은 주의가 필요할 때, 빨강은 기한 지남·녹음·삭제·오류에 써요.</span>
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

      <DocSection
        id="sec-map"
        title="파운데이션 둘러보기"
        description={`토큰·시각 요소·상호작용·문구까지 ${foundations.length}개 주제를 실제 토큰 견본과 함께 정리했어요. 카드를 누르면 해당 문서로 이동해요.`}
      >
        <div className="dsf-a-ov-grid">
          {foundations.map((item) => (
            <a
              key={item.route}
              className="dsf-a-ov-card"
              href={`#/${item.route}`}
              onClick={(e) => {
                if (!go) return;
                e.preventDefault();
                go(item.route);
              }}
            >
              <div className="dsf-a-ov-thumb">{item.preview}</div>
              <div className="dsf-a-ov-card-body">
                <strong>{item.title}</strong>
                <span>{item.description}</span>
              </div>
            </a>
          ))}
        </div>
      </DocSection>

      <DocSection id="sec-sources" title="출처와 기준">
        <SpecTable reflow
          head={["축", "원본 출처", "패딩 적용 방식"]}
          rows={[
            ["토큰(색·글자·간격·모서리·크기·그림자)", "Wanted Montage 4.2.0 (@montage-ui/core)", "이름과 눈금은 theme.css를 그대로 쓰고, 색과 모서리 값은 앱 테마에서 토스증권 값으로 바꿔요"],
            ["아이콘", "@montage-ui/icon 4.2.0 (361종)", "line·fill·thick·color 변형을 SEED 상태 규칙에 맞춰 적용해요"],
            ["유리 재질·스프링", "Liquid Glass UI (CSS 구현)", "WebGL 없이 CSS blur·채도·안쪽 빛으로 떠 있는 층에만 제한해요"],
            ["문서 구조·시스템 규칙", "SEED Design · 토스 TDS", "3열 문서 셸, 파운데이션 규칙, 미리보기·코드 탭, 토큰 클릭 복사"],
          ]}
        />
      </DocSection>

      <DocSection
        id="sec-rules"
        title="사용 가이드"
        description="마진의 미팅 기록·원고·교수님께 보내기 화면에서 패딩 원칙을 지키는 기준이에요."
      >
        <DoDont
          doContent={
            <div className="dsf-a-flat-card">
              <div className="dsf-a-flat-row">2장 선행연구 표 출처 확인</div>
              <div className="dsf-a-flat-row">참여자 모집 문구 초안 쓰기</div>
            </div>
          }
          doText="미팅 기록과 할 일 목록은 불투명한 흰 면과 1px 구분선만으로 조용하게 나눠요."
          dontContent={
            <div className="dsx-stack-sm">
              {[1, 2].map((i) => (
                <GlassSurface key={i} material="thin" radius={12} className="dsx-elev-dont-row">
                  할 일 {i} · 유리 목록 행
                </GlassSurface>
              ))}
            </div>
          }
          dontText="본문 목록이나 카드마다 유리 재질과 바깥 그림자를 반복해 원고 읽기를 방해하지 않아요."
        />
        <DoDont
          doContent={
            <div className="dsx-inline-row">
              <Badge tone="active">오늘 1건</Badge>
              <Badge>수정 결과 저장됨</Badge>
              <Badge>제7차 미팅</Badge>
            </div>
          }
          doText="기한과 상태에만 색을 쓰고, 미팅 차수 같은 출처 라벨은 중립 배지로 낮춰요."
          dontContent={
            <div className="dsx-inline-row">
              <Badge tone="active">카톡</Badge>
              <Badge tone="positive">미팅</Badge>
              <Badge tone="cautionary">PDF</Badge>
            </div>
          }
          dontText="파일 형식이나 출처마다 서로 다른 색을 칠해 정작 중요한 기한이 묻히게 두지 않아요."
        />
      </DocSection>

      <DocSection id="sec-a11y" title="접근성 요점">
        <SpecTable reflow
          head={["항목", "기준"]}
          rows={[
            ["글자 대비", "본문·제목은 4.5:1 이상(기본 본문 라이트 11.79:1 · 다크 13.50:1), 큰 글자·테두리는 3:1 이상을 지켜요."],
            ["누름 영역", "데스크톱 아이콘 버튼 32×32px, 터치 영역 40×40px 이상을 유지하고 24px 아래로 두지 않아요."],
            ["동작·투명도 줄이기", "prefers-reduced-motion에서는 확대·스프링을 끄고, prefers-reduced-transparency에서는 유리를 불투명 면으로 바꿔요."],
            ["키보드·낭독", "모든 조작 요소에 2px 초점 링(--focus-ring)을 두고 장식 견본은 aria-hidden으로 숨겨요."],
          ]}
        />
      </DocSection>

      <DocSection id="sec-related" title="관련 문서">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/tokens", title: "디자인 토큰", description: "원자·시맨틱 두 겹 구조와 실시간 계산 값" },
            { route: "foundations/color", title: "색", description: "시맨틱 162 변수와 팔레트 332 변수 브라우저" },
            { route: "components/button", title: "Button", description: "주 행동·보조·유리 버튼 변형과 위계 규칙" },
            { route: "patterns/meeting-record", title: "미팅 기록", description: "녹음·받아쓰기·정리 흐름 실제 화면 예시" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

export const OverviewPage = FoundationsOverviewPage;

/* ───────────────────────── 2. 디자인 토큰 ───────────────────────── */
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
      description="토큰은 원자 토큰(--atomic-*)과 시맨틱 토큰(--semantic-*) 두 겹이에요. 이름은 Montage 그대로 쓰고, 색 값은 앱 테마 한 곳에서 정해요."
    >
      <Preview
        backdrop="canvas"
        minHeight={280}
        caption="원자 값이 시맨틱 역할 이름으로 한 번 감싸져 화면 부품에 닿아요. 오른쪽 위 테마를 바꾸면 시맨틱 단계가 라이트·다크 값을 자동으로 전환해요."
      >
        <div className="dsf-a-tok-flow">
          <div className="dsf-a-tok-col">
            <span className="dsf-a-tok-col-label">1 · 원자 토큰 (--atomic-*)</span>
            <div className="dsf-a-tok-row">
              <span className="dsf-a-tok-chip is-at-blue" />
              <span>--atomic-blue-50</span>
            </div>
            <div className="dsf-a-tok-row">
              <span className="dsf-a-tok-chip is-at-ink" />
              <span>--atomic-coolNeutral-10</span>
            </div>
            <div className="dsf-a-tok-row">
              <span className="dsf-a-tok-chip is-at-paper" />
              <span>--atomic-coolNeutral-99</span>
            </div>
          </div>

          <span className="dsf-a-tok-arrow" aria-hidden="true">→</span>

          <div className="dsf-a-tok-col">
            <span className="dsf-a-tok-col-label">2 · 시맨틱 토큰 (--semantic-*)</span>
            <div className="dsf-a-tok-row">
              <span className="dsf-a-tok-chip is-sem-brand" />
              <span>--semantic-surface-brand-primary</span>
            </div>
            <div className="dsf-a-tok-row">
              <span className="dsf-a-tok-chip is-sem-ink" />
              <span>--semantic-foreground-neutral-primary</span>
            </div>
            <div className="dsf-a-tok-row">
              <span className="dsf-a-tok-chip is-sem-bg" />
              <span>--semantic-background-neutral-primary</span>
            </div>
          </div>

          <span className="dsf-a-tok-arrow" aria-hidden="true">→</span>

          <div className="dsf-a-tok-col">
            <span className="dsf-a-tok-col-label">3 · 마진 화면 부품</span>
            <div className="dsf-a-tok-applied">
              <strong>검토 요청 준비</strong>
              <p>body2(15px) · spacing-16 · radius-12</p>
              <div className="dsx-inline-row">
                <Button size="sm">교수님께 보내기</Button>
              </div>
            </div>
          </div>
        </div>
      </Preview>

      <DocSection
        id="sec-principles"
        title="원칙"
        description="토큰을 일관되게 유지해야 새 화면을 만들어도 라이트·다크와 여백 밀도가 어긋나지 않아요."
      >
        <ol className="dsx-principles">
          <li>
            <div>
              <strong>화면은 시맨틱 토큰만 써요</strong>
              <span>원자 색이나 hex를 직접 쓰지 않고 역할 이름(--semantic-*)을 써서 다크 모드 전환이 자동으로 따라오게 해요.</span>
            </div>
          </li>
          <li>
            <div>
              <strong>앱 색은 한 곳에서만 바꿔요</strong>
              <span>이름은 @montage-ui/core/theme.css를 따르고, 바뀐 값은 design/toss-theme.css에만 적어요. 패딩이 더한 토큰은 유리·움직임·쌓임 순서 세 묶음이에요.</span>
            </div>
          </li>
          <li>
            <div>
              <strong>눈금 밖 숫자를 직접 적지 않아요</strong>
              <span>색·글자 크기·간격·모서리·그림자는 모두 토큰으로 적어요. 로고 기하처럼 눈금이 뜻이 없는 예외만 옆에 이유를 주석으로 남겨요.</span>
            </div>
          </li>
        </ol>
      </DocSection>

      <DocSection
        id="sec-layers"
        title="두 겹 구조와 원본 출처 (8절)"
        description="화면에서는 시맨틱 토큰만 써요. 밝은 값과 어두운 값은 이름 하나에 함께 들어 있고, 패딩이 더한 토큰은 세 묶음뿐이에요."
      >
        <ol className="dsx-rule-list">
          <li>
            두 겹이에요. <strong>원자 토큰</strong>(<code>--atomic-*</code>, 값 하나에 이름)과{" "}
            <strong>시맨틱 토큰</strong>(<code>--semantic-*</code>, 쓰임을 뜻함). 화면은 시맨틱 토큰만 써요.
          </li>
          <li>
            이름은 Montage <code>@montage-ui/core/theme.css</code>를 따라요. 색과 모서리 값은{" "}
            <code>design/toss-theme.css</code>에서 토스증권 값으로 바꾸고, 이 문서도 그 값을 보여 줘요.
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

        <div className="dsf-a-table-wrap">
          <SpecTable reflow
            head={["패딩 추가 묶음", "접두사", "파일 위치", "쓰는 곳"]}
            rows={[
              ["유리", <code>--glass-*</code>, <code>src/design/glass.css</code>, "얇음·보통·두꺼움 유리 바탕, 흐림, 반사광"],
              ["움직임", <code>--motion-*</code>, <code>src/design/tokens.css · glass.css</code>, "micro·enter·exit·page 시간과 스프링 곡선"],
              ["쌓임 순서", <code>--z-*</code>, <code>src/design/tokens.css</code>, "상단 막대, 사이드 창, 시트, 토스트 층위"],
            ]}
          />
        </div>

        <div className="dsx-token-stat-grid">
          <div className="dsx-token-stat">
            <strong>{TOKEN_SUMMARY_COUNTS.semanticTotalVars}</strong>
            <span>시맨틱 변수 (색 {TOKEN_SUMMARY_COUNTS.semanticColorRoles}×2 + 그림자 {TOKEN_SUMMARY_COUNTS.elevationSteps})</span>
          </div>
          <div className="dsx-token-stat">
            <strong>{TOKEN_SUMMARY_COUNTS.atomicTotalVars}</strong>
            <span>팔레트 변수 (14색 {TOKEN_SUMMARY_COUNTS.atomicSteps}×2)</span>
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
        <SpecTable reflow
          head={["쓰임", "단계", "크기"]}
          rows={[
            ["본문 · 입력", <code>body2</code>, "15px (0.9375rem)"],
            ["목록 행 · 버튼", <code>label1</code>, "14px (0.875rem)"],
            ["보조 설명", <code>label2</code>, "13px (0.8125rem)"],
            ["메타 정보만", <code>caption1</code>, "12px (0.75rem)"],
          ]}
        />
      </DocSection>

      <DocSection
        id="sec-live"
        title="실시간 계산 토큰 확인"
        description="현재 테마(라이트·다크)에서 브라우저가 실제로 계산한 값이에요. 오른쪽 위 테마 버튼으로 바꾸면 바로 갱신돼요."
      >
        <div className="dsf-a-table-wrap">
          <SpecTable reflow
            head={["CSS 변수 (클릭 복사)", "실시간 계산 값", "분류"]}
            rows={sampleVars.map((name) => [
              <CopyToken key={name} token={name} />,
              <code key={`${name}-v`}>{computed[name] || "—"}</code>,
              name.split("-")[2] ?? "token",
            ])}
          />
        </div>
      </DocSection>

      <DocSection id="sec-rules" title="사용 가이드">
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
        <DoDont
          doContent={
            <div className="dsx-writing-card">
              <strong>교수님께 보내기 카드</strong>
              <span>--semantic-background-neutral-primary · 테마 자동 전환</span>
            </div>
          }
          doText="원고·검토 요청 카드 바탕은 시맨틱 배경 토큰을 써서 다크 모드에서도 눈부심 없이 전환해요."
          dontContent={
            <div className="dsf-a-tok-bad-card">
              <strong>교수님께 보내기 카드</strong>
              <span>--atomic-coolNeutral-99 직접 지정 · 다크에서 흰 박스 고정</span>
            </div>
          }
          dontText="화면 카드에 원자 밝은 회색(--atomic-coolNeutral-99)을 직접 적어 다크 모드 대비를 깨지 않아요."
        />
      </DocSection>

      <DocSection id="sec-a11y" title="접근성 요점">
        <SpecTable reflow
          head={["항목", "기준"]}
          rows={[
            ["테마 대비 자동 보장", "시맨틱 전경·배경 쌍을 쓰면 라이트(11.79:1)·다크(13.50:1) 대비가 별도 분기 없이 유지돼요."],
            ["rem 글자 확대", "모든 타이포 토큰은 rem 단위라 브라우저 글자 크기를 키워도 화면 비율이 함께 늘어나요."],
            ["환경 설정 연동", "--glass-*와 --motion-* 토큰은 투명도 줄이기·동작 줄이기 미디어 쿼리에서 한 번에 안전한 값으로 바뀌어요."],
          ]}
        />
      </DocSection>

      <DocSection id="sec-related" title="관련 문서">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/color", title: "색", description: `시맨틱 ${TOKEN_SUMMARY_COUNTS.semanticTotalVars} 변수 · 팔레트 ${TOKEN_SUMMARY_COUNTS.atomicTotalVars} 변수 전체 목록` },
            { route: "foundations/typography", title: "타이포그래피", description: `${TYPOGRAPHY_TOKENS.length}단계 글꼴 크기·줄간격·자간 토큰` },
            { route: "foundations/spacing", title: "간격", description: `${SPACING_TOKENS.length}단계 간격 토큰` },
            { route: "foundations/radius", title: "모서리", description: `${RADIUS_TOKENS.length}단계 모서리 토큰` },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── 3. 색 ───────────────────────── */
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
      <Preview
        backdrop="canvas"
        minHeight={280}
        caption="실제 시맨틱 CSS 변수로 그린 주요 면·글자·상태 색과 마진 형광펜 3종이에요. 테마를 전환하면 모든 면이 실시간으로 바뀌어요."
      >
        <div className="dsf-a-col-board">
          <div className="dsf-a-col-strip">
            <div className="dsf-a-col-tile">
              <span className="dsf-a-col-block is-bg-primary" />
              <strong>기본 바탕</strong>
              <span>원고 · 카드 본문 면</span>
            </div>
            <div className="dsf-a-col-tile">
              <span className="dsf-a-col-block is-bg-secondary" />
              <strong>캔버스 바탕</strong>
              <span>화면 배경 · 보조 무대</span>
            </div>
            <div className="dsf-a-col-tile">
              <span className="dsf-a-col-block is-fg-primary" />
              <strong>기본 글자</strong>
              <span>제목 · 본문 (11.79:1)</span>
            </div>
            <div className="dsf-a-col-tile">
              <span className="dsf-a-col-block is-fg-secondary" />
              <strong>보조 글자</strong>
              <span>설명 · 본문 보조 (7.76:1)</span>
            </div>
          </div>

          <div className="dsf-a-col-strip">
            <div className="dsf-a-col-tile">
              <span className="dsf-a-col-block is-brand" />
              <strong>브랜드 파랑</strong>
              <span>주 행동 · 오늘 · 추가 수정 필요</span>
            </div>
            <div className="dsf-a-col-tile">
              <span className="dsf-a-col-block is-positive" />
              <strong>긍정 초록</strong>
              <span>잘 된 결과를 한 번 알릴 때</span>
            </div>
            <div className="dsf-a-col-tile">
              <span className="dsf-a-col-block is-cautionary" />
              <strong>주의 주황</strong>
              <span>파일 문제 · 미확정 전사</span>
            </div>
            <div className="dsf-a-col-tile">
              <span className="dsf-a-col-block is-negative" />
              <strong>위험 빨강</strong>
              <span>지남 · 삭제 · 오류</span>
            </div>
          </div>

          <div className="dsf-a-col-marks-bar">
            <span className="dsf-a-tok-col-label">마진 원고 형광펜 3종 (--opacity-35)</span>
            <p>
              <span className="dsf-a-ov-mark">중요 문장 (--mark-fill)</span>과{" "}
              <span className="dsf-a-ov-mark is-check">다시 확인할 곳 (--mark-fill-check)</span>,{" "}
              <span className="dsf-a-ov-mark is-cite">인용할 곳 (--mark-fill-cite)</span>을 투명도 35%로 표시해요.
            </p>
          </div>
        </div>
      </Preview>

      <DocSection
        id="sec-principles"
        title="원칙"
        description="색을 장식으로 쓰지 않아야 기한·오류·주 행동이 한눈에 읽혀요."
      >
        <ol className="dsx-principles">
          <li>
            <div>
              <strong>색은 뜻이 있을 때만 써요</strong>
              <span>주 행동과 오늘, 추가 수정 필요는 파랑으로 보여요. 주황은 주의가 필요할 때, 빨강은 기한 지남·녹음·삭제·오류에 써요.</span>
            </div>
          </li>
          <li>
            <div>
              <strong>현재 위치와 고른 값을 색으로 나눠요</strong>
              <span>사이드바·탭의 현재 위치는 중립 채움(--navigation-selected-fill)과 기본 글자, 필터·도구에서 고른 값은 브랜드 옅은 채움(--selected-fill)을 써요.</span>
            </div>
          </li>
          <li>
            <div>
              <strong>라이트·다크는 시맨틱 토큰으로 함께 바뀌어요</strong>
              <span>화면 CSS에 다크 분기를 따로 적지 않고 Montage 시맨틱 토큰의 라이트·다크 쌍을 그대로 써요.</span>
            </div>
          </li>
        </ol>
      </DocSection>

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
              색 역할 <strong>{semanticCount}개</strong> (+ 동일 이름 <code>-rgb</code> 변수 {semanticCount}개) · 밝은 화면 / 어두운 화면 값 나란히 표시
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
                    <table className="dsx-table dsx-color-table dsf-a-color-table">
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
          minHeight={160}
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

        <div className="dsf-a-table-wrap">
          <SpecTable reflow
            head={["토큰 (클릭 복사)", "정의", "쓰임"]}
            rows={[
              [<CopyToken key="m1" token="--mark-fill" />, <code>rgba(--atomic-lime-80-rgb, --opacity-35)</code>, "원고·받아쓴 글 핵심 문장 표시"],
              [<CopyToken key="m2" token="--mark-fill-check" />, <code>rgba(--atomic-cyan-80-rgb, --opacity-35)</code>, "다시 확인이 필요한 문장 표시"],
              [<CopyToken key="m3" token="--mark-fill-cite" />, <code>rgba(--atomic-violet-80-rgb, --opacity-35)</code>, "인용·참고문헌 연결 위치 표시"],
            ]}
          />
        </div>
      </DocSection>

      <DocSection id="sec-rules" title="사용 가이드">
        <DoDont
          doContent={
            <div className="dsx-inline-row">
              <Badge tone="active">오늘</Badge>
              <Badge tone="negative">2일 지남</Badge>
              <Badge>수정 내용 확인</Badge>
            </div>
          }
          doText="색은 상태의 뜻에만 써요. 같은 색이 화면마다 같은 뜻을 가져요."
          dontContent={
            <div className="dsx-inline-row">
              <Badge>카톡</Badge>
              <Badge tone="active">한글 파일</Badge>
              <Badge tone="positive">미팅</Badge>
            </div>
          }
          dontText="출처·분류처럼 뜻 없는 구분에 색을 나눠 주지 않아요. 중립 배지 하나로 충분해요."
        />
        <DoDont
          doContent={
            <div className="dsf-a-nav-choice-demo">
              <div className="dsf-a-nav-row-good">
                <span>2장 선행연구 (현재 문서)</span>
                <span className="dsf-a-muted">중립 채움</span>
              </div>
              <div className="dsx-inline-row">
                <span className="dsf-a-choice-pill-good">고른 필터: 제7차 미팅</span>
                <Button size="sm">교수님께 보내기</Button>
              </div>
            </div>
          }
          doText="현재 위치는 중립 채움(--navigation-selected-fill), 고른 값은 브랜드 옅은 채움(--selected-fill)으로 나눠 주 행동 버튼이 돋보이게 해요."
          dontContent={
            <div className="dsf-a-nav-choice-demo">
              <div className="dsf-a-nav-row-bad">
                <span>2장 선행연구 (현재 문서)</span>
                <span>진한 파랑</span>
              </div>
              <div className="dsx-inline-row">
                <Button size="sm">교수님께 보내기</Button>
              </div>
            </div>
          }
          dontText="현재 열린 메뉴나 탭에 진한 브랜드 채움을 쓰면 주 행동 버튼과 시선이 충돌해요."
        />
      </DocSection>

      <DocSection id="sec-a11y" title="접근성 요점">
        <SpecTable reflow
          head={["쌍 (전경 / 배경)", "실측 대비비 (라이트 · 다크)", "기준과 적용"]}
          rows={[
            [
              <code>neutral-primary / background-primary</code>,
              "11.79:1 · 13.50:1",
              "WCAG 2.2 AA(4.5:1) · AAA(7:1) 통과. 제목·본문·입력 글자 기본 쌍이에요.",
            ],
            [
              <code>neutral-secondary / background-primary</code>,
              "7.76:1 · 8.81:1",
              "AA · AAA 통과. 보조 설명과 비선택 탭 글자에 써요.",
            ],
            [
              <code>brand-primary / background-primary</code>,
              "4.49:1 · 5.73:1",
              "본문 기준 4.5:1에 조금 모자란 값이에요. 토스와 같은 파랑을 쓰기로 정해, 링크와 고른 글자에만 써요. 주 버튼(파란 면 위 흰 글자)도 3.71:1이라 굵은 글자와 단추 모양을 함께 둬요.",
            ],
            [
              <code>neutral-tertiary · 라이트 상태 전경</code>,
              "tertiary 4.99:1 · 5.31:1",
              "AA 통과. tertiary는 메타·시각 표시로만 써요. 라이트 상태 전경(positive 3.44:1 · cautionary 5.07:1 · negative 5.26:1)은 배지 안에서 기본 글자색과 섞거나 아이콘·글자 라벨을 함께 둬요.",
            ],
            [
              <code>success-text / surface</code>,
              "5.31:1 · 6.48:1",
              "AA 통과. 초록 글자·아이콘(완료·반영)은 --success 대신 --success-text를 써요. 라이트는 한 단계 진한 초록(atomic green 30), 다크는 원본 positive 초록이에요. 면·선·토스트 아이콘은 원본 --success 그대로예요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection id="sec-related" title="관련 문서">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/tokens", title: "디자인 토큰", description: "원자 → 시맨틱 두 겹 구조" },
            { route: "foundations/state", title: "상태", description: "8개 상태 표현과 불투명도 15단계" },
            { route: "foundations/inclusive-design", title: "포용적 디자인", description: "WCAG 2.2 AA 대비와 색 외 보조 신호 규칙" },
            { route: "components/badge", title: "Badge", description: "기한·완료·상태를 알리는 의미 배지" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── 4. 타이포그래피 ───────────────────────── */
export function TypographyPage({ go }: { go?: (route: string) => void }) {
  const [weightMode, setWeightMode] = useState<"regular" | "medium" | "bold">("bold");

  return (
    <DocPage
      eyebrow="파운데이션 · 타이포그래피"
      title="타이포그래피"
      description={`글꼴은 Pretendard Variable 하나, 크기 눈금은 Montage 원본 ${TYPOGRAPHY_TOKENS.length}단계(Reading 변형 포함) 전부예요. 굵기를 전환하며 각 단계의 마진 실제 문장을 확인하고 토큰을 복사하세요.`}
    >
      <Preview
        backdrop="canvas"
        minHeight={280}
        caption="실제 --typography-* CSS 변수로 그린 마진 핵심 6단계 위계예요. 모든 크기는 rem 단위로 브라우저 글자 확대에 비례해요."
      >
        <div className="dsf-a-typo-stage">
          <div className="dsf-a-typo-row">
            <div className="dsf-a-typo-tag">
              <strong>display3</strong>
              <span>2.25rem / 3rem</span>
            </div>
            <span className="dsf-a-typo-display3">다음 미팅까지 D-2</span>
          </div>
          <div className="dsf-a-typo-row">
            <div className="dsf-a-typo-tag">
              <strong>title2</strong>
              <span>1.75rem / 2.375rem</span>
            </div>
            <span className="dsf-a-typo-title2">2장 선행연구 비교 기준</span>
          </div>
          <div className="dsf-a-typo-row">
            <div className="dsf-a-typo-tag">
              <strong>heading2</strong>
              <span>1.25rem / 1.75rem</span>
            </div>
            <span className="dsf-a-typo-heading2">지난번 말씀과 반영 내역</span>
          </div>
          <div className="dsf-a-typo-row">
            <div className="dsf-a-typo-tag">
              <strong>body2Reading</strong>
              <span>0.9375rem / 1.5rem</span>
            </div>
            <span className="dsf-a-typo-body2r">
              서로 다른 연구가 참여자의 경험을 어떻게 기록했는지 비교하기 위해 세 가지 기준을 먼저 정리했어요.
            </span>
          </div>
          <div className="dsf-a-typo-row">
            <div className="dsf-a-typo-tag">
              <strong>label1</strong>
              <span>0.875rem / 1.25rem</span>
            </div>
            <span className="dsf-a-typo-label1">교수님께 보내기 · 파일 올리기</span>
          </div>
          <div className="dsf-a-typo-row">
            <div className="dsf-a-typo-tag">
              <strong>caption1</strong>
              <span>0.75rem / 1rem</span>
            </div>
            <span className="dsf-a-typo-caption1">11월 28일 (토) 14:00 · 제7차 논문 지도 · 저장됨</span>
          </div>
        </div>
      </Preview>

      <DocSection
        id="sec-principles"
        title="원칙"
        description="원고와 받아쓴 글을 오래 읽는 연구 작업에 맞춰 글자 크기와 줄간격을 정해요."
      >
        <ol className="dsx-principles">
          <li>
            <div>
              <strong>가장 중요한 한 줄만 크게 둬요</strong>
              <span>화면마다 핵심 제목이나 숫자(D-2, 미팅 차수) 하나만 크게 두고, 나머지는 heading2 · body2 · caption1로 차분히 내려요.</span>
            </div>
          </li>
          <li>
            <div>
              <strong>긴 글에는 Reading 단계를 써요</strong>
              <span>원고 편집기와 받아쓴 글처럼 여러 줄을 읽는 자리에는 줄간격이 넓은 body1Reading(1.625rem)과 body2Reading(1.5rem)을 써요.</span>
            </div>
          </li>
          <li>
            <div>
              <strong>숫자는 고정폭, 한글은 어절 줄바꿈을 지켜요</strong>
              <span>D-2, 녹음 타이머(12:04), 완료 비율(2/3)에는 tabular-nums를 쓰고, 한국어 본문은 어절 단위 줄바꿈(keep-all)을 유지해요.</span>
            </div>
          </li>
        </ol>
      </DocSection>

      <DocSection
        id="sec-role-table"
        title="주요 단계 쓰임 요약"
        description="화면에서 자주 쓰는 핵심 단계의 크기·줄간격·자간 기준이에요."
      >
        <div className="dsf-a-table-wrap">
          <SpecTable reflow
            head={["단계", "크기 · 줄간격", "자간", "쓰는 곳"]}
            rows={[
              [<code>body1Reading</code>, "1rem (16px) · 1.625rem (26px)", "0.0057em", "원고 편집기 · 받아쓴 글 긴 글 읽기"],
              [<code>body2</code>, "0.9375rem (15px) · 1.375rem (22px)", "0.0096em", "앱 기본 본문 · 입력칸 · 목록 제목"],
              [<code>body2Reading</code>, "0.9375rem (15px) · 1.5rem (24px)", "0.0096em", "피드백 설명 · 검토 응답 문단"],
              [<code>label1</code>, "0.875rem (14px) · 1.25rem (20px)", "0.0145em", "목록 행 · 버튼 · 탭 · 메뉴 항목"],
              [<code>label2</code>, "0.8125rem (13px) · 1.125rem (18px)", "0.0194em", "보조 설명 · 칩 · 작은 버튼"],
              [<code>caption1</code>, "0.75rem (12px) · 1rem (16px)", "0.0252em", "시각 · 출처 · 배지 · 표 머리 메타 정보만"],
            ]}
          />
        </div>
      </DocSection>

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
          minHeight={180}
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

      <DocSection id="sec-rules" title="사용 가이드">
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
        <DoDont
          doContent={
            <div className="dsx-writing-card">
              <span className="dsf-a-typo-body2r">
                미팅 받아쓴 글에서 교수님이 짚어 주신 비교 기준 세 가지를 2.3절 첫 문단에 정리했어요.
              </span>
            </div>
          }
          doText="받아쓴 글과 원고 문단은 body2Reading(줄간격 1.5rem)과 어절 줄바꿈(keep-all)으로 읽기 호흡을 지켜요."
          dontContent={
            <div className="dsx-writing-card">
              <span className="dsf-a-typo-bad-wrap">
                미팅 받아쓴 글에서 교수님이 짚어 주신 비교 기준 세 가지를 2.3절 첫 문단에 정리했어요.
              </span>
            </div>
          }
          dontText="긴 한국어 문단에 좁은 줄간격과 글자 단위 끊기(break-all)를 쓰면 낱말이 중간에 잘려 읽기 어려워요."
        />
      </DocSection>

      <DocSection id="sec-a11y" title="접근성 요점">
        <SpecTable reflow
          head={["항목", "기준"]}
          rows={[
            ["글자 확대 (rem)", "19단계 모두 rem 단위(0.6875-3.5rem)를 써서 브라우저 글자 크기를 200%까지 키워도 잘리지 않아요."],
            ["최소 크기", "본문·입력은 15px(body2), 메타 정보도 가급적 12px(caption1) 이상을 유지해 9-11px 극소 글자를 피해요."],
            ["다국어 줄바꿈", "한국어는 keep-all + overflow-wrap: break-word를 쓰고, 일본어(lang=ja)는 --text-word-break: normal과 Pretendard JP로 자동 전환해요."],
            ["제목 태그 순서", "시각 크기와 별개로 스크린리더 탐색을 위해 h1 → h2 → h3 계층을 건너뛰지 않아요."],
          ]}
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

/* ───────────────────────── 5. 그림자·층위 ───────────────────────── */
export function ElevationPage({ go }: { go?: (route: string) => void }) {
  const zValues = useComputedTokens(Z_INDEX_TOKEN_NAMES);
  const glassValues = useComputedTokens(GLASS_TOKEN_NAMES);
  const shadowValues = useComputedTokens(SEED_SHADOW_TOKEN_NAMES);
  const groups: { kind: "normal" | "drop" | "spread"; title: string; desc: string }[] = [
    { kind: "normal", title: "Normal 그림자 (5단계 → SEED s1-s3)", desc: "카드·메뉴·팝오버·대화상자처럼 사각형 층위에 써요. tokens.css에서 s1·s2·s3 세 단계로 묶어 일관되게 적용해요." },
    { kind: "drop", title: "Drop 그림자 (5단계)", desc: "비정형 모양이나 툴팁 화살표·플로팅 핸들의 filter: drop-shadow에 써요." },
    { kind: "spread", title: "Spread 그림자 (2단계)", desc: "사방으로 고르게 퍼지는 떠 있는 시트·카드에 써요." },
  ];

  return (
    <DocPage
      eyebrow="파운데이션 · 그림자·층위"
      title="그림자·층위"
      description={`그림자는 ‘떠 있다’는 뜻이에요. Montage 원본 그림자 ${ELEVATION_TOKENS.length}단계와 SEED 3단계 매핑(s1-s3), Z-Index 층위, 그리고 떠 있는 층에만 제한하는 유리 재질을 함께 정의해요.`}
    >
      <Preview
        backdrop="canvas"
        minHeight={280}
        caption="실제 --shadow-s1 · --shadow-s2 · --shadow-s3 토큰으로 그린 4단계 높이 비교예요. 본문 평면에는 그림자를 깔지 않아요."
      >
        <div className="dsf-a-elev-stage">
          <div className="dsf-a-elev-tier">
            <strong>평면 (0)</strong>
            <span>1px 선 구분 · 원고 카드, 목록 행, 고정 사이드 창</span>
          </div>
          <div className="dsf-a-elev-tier is-s1">
            <strong>s1 (낮음)</strong>
            <span>xsmall · small · 호버된 행, 펼친 아코디언</span>
          </div>
          <div className="dsf-a-elev-tier is-s2">
            <strong>s2 (보통)</strong>
            <span>medium · 드롭다운 메뉴, 팝오버, 글 선택 막대</span>
          </div>
          <div className="dsf-a-elev-tier is-s3">
            <strong>s3 (높음)</strong>
            <span>large · xlarge · 대화상자, 떠 있는 녹음기, 시트</span>
          </div>
        </div>
      </Preview>

      <DocSection
        id="sec-principles"
        title="원칙"
        description="화면에 붙은 면과 잠시 떠 있는 층을 그림자 유무로 분명히 구분해요."
      >
        <ol className="dsx-principles">
          <li>
            <div>
              <strong>본문 면에는 바깥 그림자를 깔지 않아요</strong>
              <span>원고 카드, 목록 행, 탭, 고정 사이드 창은 그림자 대신 면 색 차이와 1px 선(--line)으로 나눠요.</span>
            </div>
          </li>
          <li>
            <div>
              <strong>그림자는 세 단계(s1 · s2 · s3)로 절제해요</strong>
              <span>Montage normal 5단계를 s1(xsmall·small), s2(medium), s3(large·xlarge)로 묶어 층 높이가 어지럽게 늘어나지 않게 해요.</span>
            </div>
          </li>
          <li>
            <div>
              <strong>다크 모드에서는 면 밝기와 선으로 높이를 보완해요</strong>
              <span>어두운 바탕에서는 그림자가 묻히므로 불투명도를 높이는 동시에 1px 테두리와 밝은 표면 토큰을 함께 써요.</span>
            </div>
          </li>
        </ol>
      </DocSection>

      <DocSection
        id="sec-seed-tiers"
        title="SEED 3단계 그림자 매핑 (tokens.css)"
        description="현재 테마에서 계산된 --shadow-s1 · --shadow-s2 · --shadow-s3 값과 연결된 Montage normal 토큰이에요."
      >
        <div className="dsf-a-table-wrap">
          <SpecTable reflow
            head={["패딩 단계 (클릭 복사)", "연결된 Montage 토큰", "실시간 계산 값", "쓰임"]}
            rows={[
              [
                <CopyToken key="s1" token="--shadow-s1" />,
                <code>normal-xsmall · normal-small</code>,
                <code key="s1-v">{shadowValues["--shadow-s1"] || "—"}</code>,
                "호버 행, 펼친 아코디언, 유리 렌즈",
              ],
              [
                <CopyToken key="s2" token="--shadow-s2" />,
                <code>normal-medium</code>,
                <code key="s2-v">{shadowValues["--shadow-s2"] || "—"}</code>,
                "메뉴, 팝오버, 글 선택 막대, 겹치는 옆 창(--shadow-pop)",
              ],
              [
                <CopyToken key="s3" token="--shadow-s3" />,
                <code>normal-large · normal-xlarge</code>,
                <code key="s3-v">{shadowValues["--shadow-s3"] || "—"}</code>,
                "대화상자, 떠 있는 녹음기, 상단 유리 알약, 시트",
              ],
            ]}
          />
        </div>
      </DocSection>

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
                      className={
                        item.kind === "drop"
                          ? "dsx-elev-sample dsf-a-elev-drop"
                          : "dsx-elev-sample"
                      }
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
        <Preview backdrop="art" switchable minHeight={220}>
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
        <div className="dsf-a-table-wrap">
          <SpecTable reflow
            head={["토큰 (클릭 복사)", "계산된 값", "역할"]}
            rows={Z_INDEX_TOKEN_NAMES.map((name) => [
              <CopyToken key={name} token={name} />,
              <code key={`${name}-v`}>{zValues[name] || "—"}</code>,
              Z_INDEX_ROLE[name] ?? "앱 레이아웃 층위",
            ])}
          />
        </div>
      </DocSection>

      <DocSection id="sec-rules" title="사용 가이드">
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
        <DoDont
          doContent={
            <div className="dsf-a-flat-card">
              <div className="dsf-a-flat-row">지난번 말씀 · 비교 기준 세 가지</div>
              <div className="dsf-a-flat-row">수정 결과 · 2.3절 첫 문단 반영</div>
            </div>
          }
          doText="미팅 요약과 수정 결과처럼 같은 본문 층 안에서는 흰 면 하나를 1px 선으로 나눠요."
          dontContent={
            <div className="dsf-a-nested-shadow-bad">
              <div>지난번 말씀 (카드 안 카드 + 그림자)</div>
              <div>수정 결과 (중복 그림자)</div>
            </div>
          }
          dontText="그림자가 있는 카드 안에 그림자 카드를 또 겹쳐 층위 구분이 무너지게 두지 않아요."
        />
      </DocSection>

      <DocSection id="sec-a11y" title="접근성 요점">
        <SpecTable reflow
          head={["항목", "기준"]}
          rows={[
            ["테두리 병행", "그림자만으로 층을 나누면 고대비·저시력 환경에서 경계가 흐려져요. 떠 있는 층에는 1px 선(--line 또는 --glass-rim)을 함께 둬요."],
            ["다크 모드 구분", "다크 모드에서는 그림자만 진하게 키우지 않고 한 단계 밝은 표면(--semantic-surface-elevated-primary)으로 높이를 드러내요."],
            ["고정 층 초점 가림 방지", "--z-topbar와 --z-sticky 아래로 키보드 초점이 숨지 않도록 섹션에 scroll-margin-top을 확보해요."],
          ]}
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

/* ───────────────────────── 6. 유리 재질 ───────────────────────── */
export function MaterialPage({ go }: { go?: (route: string) => void }) {
  const glassValues = useComputedTokens(GLASS_TOKEN_NAMES);
  const controlValues = useComputedTokens(MATERIAL_CONTROL_TOKEN_NAMES);
  const [lensDemo, setLensDemo] = useState("원고");

  return (
    <DocPage
      eyebrow="파운데이션 · 유리 재질"
      title="유리 재질"
      description="유리 재질은 흐림·채도·2겹 굴절 테두리·반사광을 CSS 변수(src/design/glass.css)로 조합해 만들어요. WebGL 없이 떠 있는 층과 조작 부품의 움직이는 부분에만 절제해 써요."
    >
      <Preview
        backdrop="art"
        switchable
        minHeight={280}
        caption="배경을 그림 · 바탕 · 흰 면으로 바꿔 보며 얇음(74% / 8px) · 보통(88% / 14px) · 두꺼움(97% / 20px) 세 단계와 세그먼트 유리 렌즈 이동을 확인해 보세요."
      >
        <div className="dsf-a-mat-stage">
          <div className="dsx-glass-trio">
            {(["thin", "regular", "thick"] as const).map((m) => (
              <GlassSurface key={m} material={m} radius={20} className="dsx-glass-card">
                <strong>{m === "thin" ? "얇음 thin" : m === "regular" ? "보통 regular" : "두꺼움 thick"}</strong>
                <span>
                  {m === "thin" ? "불투명도 74%" : m === "regular" ? "불투명도 88%" : "불투명도 97%"} ·{" "}
                  {glassValues[m === "thin" ? "--glass-blur-thin" : m === "regular" ? "--glass-blur" : "--glass-blur-thick"] || "—"}
                </span>
              </GlassSurface>
            ))}
          </div>

          <div className="dsx-opaque-surface-chip">
            <SegmentedControl
              size="small"
              label="유리 렌즈 이동 미리보기"
              value={lensDemo}
              onValueChange={setLensDemo}
              options={[
                { value: "원고", label: "원고" },
                { value: "받아쓴 글", label: "받아쓴 글" },
                { value: "검토 요청", label: "검토 요청" },
              ]}
            />
          </div>
        </div>
      </Preview>

      <DocSection
        id="sec-principles"
        title="원칙"
        description="유리를 아껴 써야 본문이 조용하게 유지되고 떠 있는 도구가 자연스럽게 돋보여요."
      >
        <ol className="dsx-principles">
          <li>
            <div>
              <strong>본문은 종이처럼 불투명하게 둬요</strong>
              <span>원고, 받아쓴 글, PDF, 목록 행, 입력칸, 큰 카드에는 유리를 쓰지 않아요.</span>
            </div>
          </li>
          <li>
            <div>
              <strong>큰 유리 면은 화면당 최대 두 개로 제한해요</strong>
              <span>대화상자(두꺼움), 메뉴·팝오버·글 선택 막대(보통), 상단 유리 알약처럼 본문 위에 잠시 떠서 돕는 층에만 써요.</span>
            </div>
          </li>
          <li>
            <div>
              <strong>조작 부품은 움직이는 부분에만 유리를 얹어요</strong>
              <span>세그먼트·칩형 탭의 이동 렌즈, 스위치 손잡이, 체크박스 누름 덮개에만 유리를 써요. 기본 버튼·액션 버튼·칩은 불투명 솔리드예요.</span>
            </div>
          </li>
        </ol>
      </DocSection>

      <DocSection
        id="sec-tiers"
        title="면 유리 3단계와 실시간 토큰"
        description="글자가 얹히는 유리 바탕은 최소 불투명도 74%(--opacity-74) 이상을 유지해요. 토큰을 누르면 CSS 변수가 복사돼요."
      >
        <div className="dsf-a-table-wrap">
          <SpecTable reflow
            head={["단계", "채움 불투명도", "배경 흐림 · 채도", "쓰는 곳"]}
            rows={[
              ["얇음 (thin)", "74% (--opacity-74)", "8px · 채도 160%", "보기 전환 렌즈, 떠 있는 보조 도구, 작은 유리 배지"],
              ["보통 (regular)", "88% (--opacity-88)", "14px · 채도 160%", "드롭다운 메뉴, 선택 목록, 글 선택 막대, 상단 유리 알약"],
              ["두꺼움 (thick)", "97% (--opacity-97)", "20px · 채도 160%", "대화상자, 확인창, 검색 모달처럼 긴 글을 읽는 층"],
            ]}
          />
        </div>

        <div className="dsf-a-table-wrap">
          <SpecTable reflow
            head={["토큰 (클릭 복사)", "실시간 계산 값", "쓰는 곳"]}
            rows={GLASS_TOKEN_NAMES.map((token) => [
              <CopyToken key={token} token={token} />,
              <code key={`${token}-v`} className="dsx-code-ellipsis">
                {glassValues[token] || "—"}
              </code>,
              token.includes("thin")
                ? "보기 전환 렌즈, 얇은 떠 있는 면"
                : token.includes("thick")
                  ? "대화상자, 확인창, 검색 모달"
                  : token === "--glass-saturate"
                    ? "유리 뒤 배경 색 채도 보정"
                    : token === "--glass-rim"
                      ? "2겹 안쪽 굴절 테두리"
                      : token === "--glass-sheen"
                        ? "대각선 표면 광택"
                        : "메뉴·선택 막대·상단 유리 알약",
            ])}
          />
        </div>
      </DocSection>

      <DocSection
        id="sec-controls"
        title="조작 부품 유리 절제 한계치"
        description="움직이는 부품의 유리 렌즈와 부풂은 과장되지 않도록 상한을 토큰(src/design/glass.css)으로 고정해요."
      >
        <div className="dsf-a-table-wrap">
          <SpecTable reflow
            head={["토큰 (클릭 복사)", "현재 값", "적용 부품과 절제 기준"]}
            rows={[
              [<CopyToken key="lb" token="--glass-lens-blur" />, <code>{controlValues["--glass-lens-blur"] || "8px"}</code>, "세그먼트·칩형 탭·스위치·슬라이더 이동 렌즈 흐림"],
              [<CopyToken key="lm" token="--glass-lens-magnify" />, <code>{controlValues["--glass-lens-magnify"] || "1.03"}</code>, "렌즈 아래 글자 확대(1.04 이하 유지)"],
              [<CopyToken key="ss" token="--glass-switch-stretch" />, <code>{controlValues["--glass-switch-stretch"] || "1.18"}</code>, "스위치 손잡이 누름 가로 늘어남(1.2 이하)"],
              [<CopyToken key="sy" token="--glass-switch-swell-y" />, <code>{controlValues["--glass-switch-swell-y"] || "1.1"}</code>, "스위치 손잡이 누름 세로 부풂(1.2 이하)"],
              [<CopyToken key="cs" token="--glass-cap-scale" />, <code>{controlValues["--glass-cap-scale"] || "1.07"}</code>, "체크박스 누름 덮개 유리(평소 원본, 1.08 이하)"],
              [<CopyToken key="hs" token="--glass-hover-scale" />, <code>{controlValues["--glass-hover-scale"] || "1.015"}</code>, "유리 버튼 호버 부풂(1.02 이하)"],
              [<CopyToken key="ps" token="--glass-press-scale" />, <code>{controlValues["--glass-press-scale"] || "0.97"}</code>, "누름 시 축소 비율"],
            ]}
          />
        </div>
      </DocSection>

      <DocSection id="sec-rules" title="사용 가이드">
        <DoDont
          doContent={
            <div className="dsx-elev-dodont">
              <BackdropArt />
              <GlassSurface material="regular" radius={12} className="dsx-elev-float-bar">
                + 피드백 · + 할 일 · 형광펜
              </GlassSurface>
            </div>
          }
          doText="원고 위에 잠깐 떠서 일을 돕는 글 선택 막대에만 보통 유리를 써요."
          dontContent={
            <div className="dsx-stack-sm">
              {[1, 2, 3].map((i) => (
                <GlassSurface key={i} material="thin" radius={12} className="dsx-elev-dont-row">
                  할 일 {i}
                </GlassSurface>
              ))}
            </div>
          }
          dontText="목록 행·본문 카드·입력칸처럼 화면에 붙은 면을 유리로 만들지 않아요."
        />
        <DoDont
          doContent={
            <div className="dsx-surface-dodont-box">
              <BackdropArt />
              <GlassSurface material="thick" radius={16} className="dsf-a-mat-dialog-demo">
                <strong>교수님께 검토 요청을 보낼까요?</strong>
                <span>두꺼운 유리(97%) 위 불투명 주 버튼</span>
                <div className="dsx-inline-row">
                  <Button size="sm" variant="outline">취소</Button>
                  <Button size="sm">교수님께 보내기</Button>
                </div>
              </GlassSurface>
            </div>
          }
          doText="글이 많은 대화상자는 두꺼운 유리(97%)로 가독성을 지키고, 안쪽 버튼은 불투명 기본 변형을 써요."
          dontContent={
            <div className="dsx-surface-dodont-box">
              <BackdropArt />
              <GlassSurface material="thin" radius={16} className="dsf-a-mat-dialog-demo">
                <strong>교수님께 검토 요청을 보낼까요?</strong>
                <span>얇은 유리 위에 유리 버튼 중복</span>
                <div className="dsx-inline-row">
                  <Button size="sm" variant="glass">취소</Button>
                  <Button size="sm" variant="glass">보내기</Button>
                </div>
              </GlassSurface>
            </div>
          }
          dontText="얇은 유리 위에 유리 버튼을 겹쳐 두면 배경 글자가 비쳐 대비와 경계가 흐려져요."
        />
      </DocSection>

      <DocSection id="sec-a11y" title="접근성 요점">
        <SpecTable reflow
          head={["항목", "기준"]}
          rows={[
            ["투명도 줄이기", "prefers-reduced-transparency: reduce 설정에서는 모든 유리 채움과 렌즈를 불투명 --surface-raised로 바꾸고 blur 0px · saturate 100% · 반사광을 꺼요."],
            ["동작 줄이기", "prefers-reduced-motion: reduce 설정에서는 스위치 손잡이 늘어남, 체크박스 덮개, 렌즈 이동 스프링을 모두 0초 · 변형 없음으로 바꿔요."],
            ["유리 위 대비", "글자가 얹히는 유리 채움은 최소 74% 이상으로 유지하고, 주 버튼 흰 글자는 라이트·다크 모두 3.71:1이라 굵은 글자로 써요."],
            ["브라우저 호환", "크로뮴 SVG 굴절 필터(#ds-glass-refract)는 점진적 향상으로만 쓰고, Safari·Firefox는 CSS blur·rim·specular로 동일하게 동작해요."],
          ]}
        />
      </DocSection>

      <DocSection id="sec-related" title="관련 문서">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/elevation", title: "그림자·층위", description: "Elevation 12단계와 Z-Index" },
            { route: "foundations/feedback", title: "피드백", description: "조작 부품의 유리 부풂(1.2배 이하) 규칙" },
            { route: "foundations/inclusive-design", title: "포용적 디자인", description: "prefers-reduced-transparency 대응" },
            { route: "components/surface", title: "Glass Surface", description: "thin·regular·thick 유리 틀 사용법" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── 7. 레이아웃·그리드 ───────────────────────── */
export function LayoutPage({ go }: { go?: (route: string) => void }) {
  const [layoutKind, setLayoutKind] = useState<"dashboard" | "content">("dashboard");

  return (
    <DocPage
      eyebrow="파운데이션 · 레이아웃·그리드"
      title="레이아웃·그리드"
      description={`대시보드형 작업 화면과 콘텐츠형 문서 화면의 배치 규칙, 너비 기준점(Montage 768·992·1200·1600), 대화상자 버튼 줄과 Montage 크기(dimension) ${DIMENSION_TOKENS.length}단계를 정의해요.`}
    >
      <Preview
        backdrop="canvas"
        minHeight={280}
        caption={
          layoutKind === "dashboard"
            ? "대시보드형(마진 작업 화면): 본문은 최대 폭을 지키며 남는 공간에서 가운데 정렬하고, 1200px 이상에서 사이드 창과 아이콘 레일을 고정해요."
            : "콘텐츠형(소개 화면 · 패딩 문서): 12열 그리드, 기본 최대 폭 1060px(넓게 1400px). 좁은 화면에서는 4열로 접혀요."
        }
      >
        <div className="dsf-a-stage-col">
          <div className="dsf-a-stage-head">
            <SegmentedControl
              size="small"
              label="화면 골격 유형"
              value={layoutKind}
              onValueChange={(v) => setLayoutKind(v as "dashboard" | "content")}
              options={[
                { value: "dashboard", label: "대시보드형 (작업 화면)" },
                { value: "content", label: "콘텐츠형 (12열 문서)" },
              ]}
            />
            <span className="dsf-a-muted">
              {layoutKind === "dashboard" ? "768 · 992 · 1200 · 1600 기준" : "기본 최대 폭 1060px · 넓게 1400px"}
            </span>
          </div>

          {layoutKind === "dashboard" ? (
            <div className="dsf-a-lay-dash">
              <div className="dsf-a-lay-topbar">
                <span>상단 막대 · 연구 전환 · 검색</span>
                <span className="dsf-a-muted">교수님께 보내기</span>
              </div>
              <div className="dsf-a-lay-body">
                <div className="dsf-a-lay-zone">
                  <strong>왼쪽 탐색</strong>
                  <span>238px · 768px 미만 접힘</span>
                </div>
                <div className="dsf-a-lay-zone is-main">
                  <strong>본문 (최대 폭 · 가운데 정렬)</strong>
                  <span>미팅 기록 · 원고 편집기 · 검토 요청. 사이드 창을 여닫아도 같은 규칙으로 재배치돼요.</span>
                </div>
                <div className="dsf-a-lay-zone">
                  <strong>사이드 창</strong>
                  <span>연구 도우미 · 할 일 · 자료 · 1200px 이상 고정</span>
                </div>
                <div className="dsf-a-lay-zone is-rail">
                  <strong>레일</strong>
                  <span>60px</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="dsf-a-lay-dash">
              <div className="dsf-a-lay-topbar">
                <span>콘텐츠형 12열 그리드</span>
                <span className="dsf-a-muted">max-width 1060px / 1400px</span>
              </div>
              <div className="dsx-grid-demo" aria-hidden="true">
                {Array.from({ length: 12 }, (_, i) => (
                  <span key={i}>{i + 1}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      </Preview>

      <DocSection
        id="sec-principles"
        title="원칙"
        description="화면 너비와 사이드 창 상태가 바뀌어도 읽기 폭과 버튼 위치가 흔들리지 않게 정해요."
      >
        <ol className="dsx-principles">
          <li>
            <div>
              <strong>작업 화면은 대시보드형, 문서는 콘텐츠형을 써요</strong>
              <span>마진 작업 화면은 본문 최대 폭을 두고 남는 공간에서 가운데 정렬해요. 소개 화면과 패딩 문서는 12열 그리드(최대 1060px/1400px)를 써요.</span>
            </div>
          </li>
          <li>
            <div>
              <strong>줄 안 배치는 오토레이아웃처럼 단순하게 맞춰요</strong>
              <span>왼쪽 묶음과 오른쪽 묶음(space-between), 세로 가운데 정렬을 기본으로 하고 모든 간격은 --spacing-* 눈금을 써요.</span>
            </div>
          </li>
          <li>
            <div>
              <strong>대화상자 하단 버튼은 주 행동이 맨 오른쪽이에요</strong>
              <span>설명이 있으면 왼쪽에 두고, 버튼은 8px 간격으로 오른쪽 끝에 맞춰요. 600px 이하에서는 버튼이 같은 폭으로 가로를 채워요.</span>
            </div>
          </li>
        </ol>
      </DocSection>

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
            <strong>콘텐츠형 (소개 화면 · 패딩 문서)</strong>: 12열, 최대 폭 1060px 기본, 넓은 화면은
            1400px예요(Montage containerStyle, CONTAINER_MAX_WIDTH).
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
            <strong>화면 영역</strong>: 상단 막대 · 본문 · 사이드 창(연구 도우미·할 일·결정·자료) · 아이콘
            레일로 구성해요.
          </li>
        </ol>

        <Preview
          backdrop="canvas"
          minHeight={160}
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
        description="마진 화면은 Montage 기준점 768 · 992 · 1200 · 1600(src/design/responsive.ts)으로 배치를 바꿔요. 1440은 Figma 프레임 폭이지 기준점이 아니에요."
      >
        <SpecTable reflow
          head={["너비 기준점", "역할", "화면 배치 변화"]}
          rows={[
            ["768px 미만 (xs)", "휴대폰", "한 열 흐름. 아래 탭 없이 홈에서 들어가고 위 막대 '홈으로'로 돌아와요. 사이드 창은 위 막대 [연구 도우미]로 여닫는 층(WorkspaceShell PHONE_QUERY, D21 M1)"],
            ["768px (sm)", "태블릿", "왼쪽 메뉴 표시, 사이드 창은 본문 위에 겹쳐 떠요"],
            ["992px (md)", "좁은 데스크톱", "992px 미만에서는 왼쪽 메뉴 폭·본문 여백을 줄여요"],
            ["1200px (lg)", "사이드 창 고정", "1200px 이상에서 사이드 창이 본문을 밀어 나란히 놓여요(OVERLAY_PANEL_QUERY)"],
            ["1600px (xl)", "넓은 데스크톱", "홈 열 배치를 넓혀요. 창이 1536×864보다 크면 글자·간격·옆 창(440)이 같은 배율로 커져요(lib/ui-scale.ts, D11). 본문은 최대 폭을 지켜 가운데 정렬"],
          ]}
        />

        <Preview backdrop="canvas" minHeight={140} caption="콘텐츠형 12열 그리드(기본 최대 폭 1060px, 넓게 1400px). 좁은 화면에서는 4열로 접혀요.">
          <div className="dsx-grid-demo" aria-hidden="true">
            {Array.from({ length: 12 }, (_, i) => (
              <span key={i}>{i + 1}</span>
            ))}
          </div>
        </Preview>

        <div className="dsf-a-table-wrap">
          <SpecTable reflow
            head={["Montage 중단점", "값", "참고"]}
            rows={BREAKPOINT_TOKENS.map((bp) => [
              <strong key={bp.name}>{bp.name}</strong>,
              <code key={`${bp.name}-v`}>{bp.value}</code>,
              "Montage @montage-ui/core 원본 중단점 토큰",
            ])}
          />
        </div>
      </DocSection>

      <DocSection
        id="sec-dimension"
        title={`크기 토큰 · Dimension (${DIMENSION_TOKENS.length}단계)`}
        description="아이콘, 버튼 높이, 입력칸 높이, 아바타 크기를 --dimension-* 눈금으로 맞춰요. 누르면 변수가 복사돼요."
      >
        <div className="dsf-a-table-wrap">
          <SpecTable reflow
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
        </div>
      </DocSection>

      <DocSection id="sec-rules" title="사용 가이드">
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
        <DoDont
          doContent={
            <div className="dsx-dialog-foot-demo">
              <span className="dsx-dialog-foot-note">파일 올리기 완료</span>
              <div className="dsx-dialog-foot-btns">
                <Button size="sm" variant="outline">취소</Button>
                <Button size="sm">교수님께 보내기</Button>
              </div>
            </div>
          }
          doText="하단 버튼 줄은 취소 왼쪽 · 주 행동 맨 오른쪽, 버튼 간격 8px로 고정해요."
          dontContent={
            <div className="dsf-a-foot-bad">
              <Button size="sm">교수님께 보내기</Button>
              <Button size="sm" variant="outline">취소</Button>
            </div>
          }
          dontText="주 행동을 왼쪽에 두거나 취소 버튼과 끝과 끝으로 멀리 떨어뜨리지 않아요."
        />
      </DocSection>

      <DocSection id="sec-a11y" title="접근성 요점">
        <SpecTable reflow
          head={["항목", "기준"]}
          rows={[
            ["가로 넘침 방지 (Reflow)", "375px 모바일 폭과 200% 확대에서 가로 스크롤 없이 한 열로 재배치되게 min-width: 0과 유동 그리드를 써요."],
            ["누름 영역 (--dimension-*)", "데스크톱 아이콘 버튼 32px(--dimension-32), 터치 화면 40px(--dimension-40) 이상을 확보해요."],
            ["랜드마크와 초점 순서", "상단 막대(header) · 탐색(nav) · 본문(main) · 사이드 창(aside)의 시각 순서와 키보드 Tab 순서를 일치시켜요."],
          ]}
        />
      </DocSection>

      <DocSection id="sec-related" title="관련 문서">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/spacing", title: "간격", description: `거터·안쪽 여백 ${SPACING_TOKENS.length}단계` },
            { route: "foundations/radius", title: "모서리", description: "바깥 모서리 − 안쪽 여백 중첩 공식" },
            { route: "components/dialog-footer", title: "Dialog Footer", description: "대화상자 하단 버튼 줄 규칙과 모바일 대응" },
            { route: "screens/home", title: "홈 화면 시안", description: "실제 셸과 그리드 적용 예시" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── 8. 간격 ───────────────────────── */
export function SpacingPage({ go }: { go?: (route: string) => void }) {
  const heroSpacingSteps = SPACING_TOKENS.filter((item) =>
    ["4", "8", "12", "16", "24", "32", "48"].includes(item.key),
  );

  return (
    <DocPage
      eyebrow="파운데이션 · 간격"
      title="간격"
      description={`Montage 간격 눈금 ${SPACING_TOKENS.length}단계(0-80px, 4배수 기본 + 0.5/2px 미세 조정)예요. 같은 무리 안은 좁게, 다른 구역 사이는 넓게 벌려 시선 흐름을 만들어요.`}
    >
      <Preview
        backdrop="canvas"
        minHeight={280}
        caption="실제 --spacing-4 · --spacing-8 · --spacing-16 · --spacing-24 토큰으로 구성한 미팅 카드 여백 분해도와 주요 간격 상자예요."
      >
        <div className="dsf-a-sp-stage">
          <div className="dsf-a-sp-card-shell">
            <div className="dsf-a-sp-card-inner">
              <strong className="dsf-a-sp-title">제7차 논문 지도 미팅</strong>
              <span className="dsf-a-sp-band is-4" aria-hidden="true" />
              <span className="dsf-a-sp-meta">11월 28일 (토) 14:00 · 받아쓴 글 저장됨</span>
              <span className="dsf-a-sp-band is-16" aria-hidden="true">16px</span>
              <p className="dsf-a-sp-body">
                2장 선행연구 비교 기준 세 가지를 확정하고 수정 결과를 교수님께 보내기 전 확인해요.
              </p>
              <span className="dsf-a-sp-band is-16" aria-hidden="true">16px</span>
              <div className="dsf-a-sp-actions">
                <Button size="sm" variant="outline">취소</Button>
                <Button size="sm">교수님께 보내기</Button>
              </div>
            </div>
          </div>

          <div className="dsf-a-sp-legend">
            <span className="dsf-a-sp-legend-item">제목↔시각 <strong>4px</strong></span>
            <span className="dsf-a-sp-legend-item">버튼 사이 <strong>8px</strong></span>
            <span className="dsf-a-sp-legend-item">구역 사이 <strong>16px</strong></span>
            <span className="dsf-a-sp-legend-item">바깥 여백 <strong>24px</strong></span>
          </div>

          <div className="dsf-a-sp-bars">
            {heroSpacingSteps.map((item) => (
              <div key={item.cssVar} className="dsf-a-sp-step">
                <span
                  className="dsf-a-sp-step-box"
                  style={{ "--dsx-bar-w": `var(${item.cssVar})` } as CSSProperties}
                />
                <span>{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </Preview>

      <DocSection
        id="sec-principles"
        title="원칙"
        description="여백은 빈 공간이 아니라 정보 사이의 가까움과 거리를 나타내는 장치예요."
      >
        <ol className="dsx-principles">
          <li>
            <div>
              <strong>같은 무리는 좁게, 다른 구역은 넓게 벌려요</strong>
              <span>제목과 날짜는 --spacing-4로 묶고, 본문과는 --spacing-16, 섹션 사이는 --spacing-24에서 --spacing-32로 떼어요.</span>
            </div>
          </li>
          <li>
            <div>
              <strong>4의 배수 눈금 토큰만 써요</strong>
              <span>5px, 11px, 17px 같은 임의 숫자 대신 Montage 19단계(0-80px)에서 골라 모든 화면의 정렬선을 맞춰요.</span>
            </div>
          </li>
          <li>
            <div>
              <strong>바깥 카드 안쪽 여백은 네 면을 맞춰요</strong>
              <span>상하좌우 여백을 같게 두어야 안쪽 요소의 동심원 모서리 공식(바깥 − 안쪽 여백)이 자연스럽게 맞물려요.</span>
            </div>
          </li>
        </ol>
      </DocSection>

      <DocSection
        id="sec-concept"
        title="여백 리듬 기준"
        description="홀수나 눈금 밖 숫자(5px, 11px, 18px 등)를 쓰지 않고 아래 네 구간으로 맞춰요."
      >
        <div className="dsf-a-table-wrap">
          <SpecTable reflow
            head={["구간", "권장 토큰", "쓰는 곳"]}
            rows={[
              ["요소 안 미세 간격", "--spacing-2 · --spacing-4 · --spacing-6", "아이콘과 글자 사이, 배지 안쪽 여백"],
              ["같은 무리 안", "--spacing-8 · --spacing-12 · --spacing-16", "버튼 묶음, 입력칸과 라벨, 목록 줄 간격"],
              ["구역 사이", "--spacing-24 · --spacing-32", "카드 안쪽 여백, 페이지 섹션 구분"],
              ["화면 바깥·대형 구분", "--spacing-40 · --spacing-48 · --spacing-64 · --spacing-80", "페이지 상하 패딩, 랜딩 섹션 간격"],
            ]}
          />
        </div>
      </DocSection>

      <DocSection
        id="sec-tokens"
        title={`간격 토큰 (${SPACING_TOKENS.length}단계 전체)`}
        description="토큰을 누르면 var(--spacing-*)가 복사돼요."
      >
        <SpecTable reflow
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

      <DocSection id="sec-rules" title="사용 가이드">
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
        <DoDont
          doContent={
            <div className="dsx-inline-row">
              <Button size="sm" variant="outline">파일 올리기</Button>
              <Button size="sm">교수님께 보내기</Button>
            </div>
          }
          doText="나란히 놓인 버튼 사이는 --spacing-8(8px)을 지켜 터치 오조작을 막고 한 묶음으로 보이게 해요."
          dontContent={
            <div className="dsf-a-sp-bad-btns">
              <Button size="sm" variant="outline">파일 올리기</Button>
              <Button size="sm">교수님께 보내기</Button>
            </div>
          }
          dontText="버튼 사이를 2px처럼 바짝 붙이면 손가락으로 옆 버튼을 잘못 누르기 쉬워요."
        />
      </DocSection>

      <DocSection id="sec-a11y" title="접근성 요점">
        <SpecTable reflow
          head={["항목", "기준"]}
          rows={[
            ["인접 조작 요소 간격", "작은 버튼이나 칩 사이는 최소 --spacing-8(8px) 이상 띄워 WCAG 2.5.8 목표물 간격을 지켜요."],
            ["읽기 문단 호흡", "원고와 받아쓴 글 문단 사이는 --spacing-12에서 --spacing-16을 두어 긴 글을 읽을 때 줄을 놓치지 않게 해요."],
            ["좁은 화면 패딩 조절", "767px 이하 모바일에서는 화면 바깥 여백을 --spacing-40에서 --spacing-16으로 줄여 글자 읽기 폭을 지켜요."],
          ]}
        />
      </DocSection>

      <DocSection id="sec-related" title="관련 문서">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/layout", title: "레이아웃·그리드", description: `기준점과 Dimension ${DIMENSION_TOKENS.length}단계` },
            { route: "foundations/radius", title: "모서리", description: "안쪽 여백과 맞물리는 모서리 계산" },
            { route: "foundations/tokens", title: "디자인 토큰", description: "전체 토큰 수량과 참조 기준" },
            { route: "patterns/list", title: "Section & List row", description: "목록 줄 높이와 패딩 적용 예" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── 9. 모서리 ───────────────────────── */
export function RadiusPage({ go }: { go?: (route: string) => void }) {
  const heroRadii = [
    { key: "4", cls: "dsf-a-r-4", label: "4px", role: "태그 · 코드" },
    { key: "6", cls: "dsf-a-r-6", label: "6px", role: "작은 버튼 · 배지" },
    { key: "8", cls: "dsf-a-r-8", label: "8px", role: "버튼 · 입력칸 · 찾기 칸" },
    { key: "12", cls: "dsf-a-r-12", label: "12px", role: "카드" },
    { key: "16", cls: "dsf-a-r-16", label: "16px", role: "패널 · 사이드 창 · 대화상자" },
    { key: "full", cls: "dsf-a-r-full", label: "full", role: "알약 · 상태 배지" },
  ] as const;

  return (
    <DocPage
      eyebrow="파운데이션 · 모서리"
      title="모서리"
      description={`Margin은 4·6·8·12·16·999 여섯 단계만 써요(D5). Montage의 나머지 ${RADIUS_TOKENS.length}단계 이름 가운데 10·14·20·24·28·32는 toss-theme.css가 가까운 단계로 접어요.`}
    >
      <Preview
        backdrop="canvas"
        minHeight={280}
        caption="실제 --radius-* 토큰으로 그린 6단계 곡률과 중첩 모서리 동심원 공식(16 − 8 = 8) 견본이에요."
      >
        <div className="dsf-a-rad-stage">
          <div className="dsf-a-rad-samples">
            {heroRadii.map((item) => (
              <div key={item.key} className="dsf-a-rad-tile">
                <span className={`dsf-a-rad-box ${item.cls}`} />
                <strong>{item.label}</strong>
                <span>{item.role}</span>
              </div>
            ))}
          </div>

          <div className="dsf-a-rad-nest-demo">
            <div className="dsf-a-rad-nest-outer">
              <div className="dsf-a-rad-nest-inner">
                <span>바깥 radius-16 · 패딩 8px → 안쪽 radius-8</span>
                <Badge tone="positive">16 − 8 = 8</Badge>
              </div>
            </div>
          </div>
        </div>
      </Preview>

      <DocSection
        id="sec-principles"
        title="원칙"
        description="모서리 곡률을 크기와 중첩 깊이에 맞춰야 화면 전체가 단정하게 맞물려요."
      >
        <ol className="dsx-principles">
          <li>
            <div>
              <strong>요소가 클수록 모서리도 함께 키워요</strong>
              <span>작은 배지는 4·6px, 버튼·입력칸은 8px, 카드는 12px, 대화상자와 큰 면은 16px, 알약과 원형 버튼은 full을 써요.</span>
            </div>
          </li>
          <li>
            <div>
              <strong>중첩된 요소는 동심원 공식을 지켜요</strong>
              <span>안쪽 모서리는 ‘바깥 모서리 − 안쪽 여백’ 이하로 맞춰 바깥 테두리와 안쪽 테두리 사이 틈이 고르게 보이게 해요.</span>
            </div>
          </li>
          <li>
            <div>
              <strong>모든 모서리는 --radius-* 토큰으로 적어요</strong>
              <span>7px, 9px, 15px처럼 눈금 밖 숫자를 직접 적지 않고 여섯 단계 안에서 골라 써요.</span>
            </div>
          </li>
        </ol>
      </DocSection>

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
          minHeight={180}
          code={`.outer-card {
  padding: var(--spacing-8);
  border-radius: var(--radius-16);
}
.inner-item {
  border-radius: var(--radius-8); /* 16 - 8 = 8 */
}`}
        >
          <div className="dsx-radius-nest-outer">
            <div className="dsx-radius-nest-inner">
              바깥 radius-16 · 패딩 8px → 안쪽 radius-8
            </div>
          </div>
        </Preview>

        <SpecTable reflow
          head={["요소", "권장 토큰", "예"]}
          rows={[
            ["인라인 코드·작은 태그", "--radius-4", "키보드 배지(Kbd), 코드"],
            ["작은 버튼·배지", "--radius-6", "작은 버튼, 개수 배지"],
            ["버튼·입력칸·메뉴 항목·찾기 칸", "--radius-8", "Button, TextField, Select, ListRow"],
            ["카드", "--radius-12", "목록 카드, 미리보기 틀"],
            ["패널·사이드 창·대화상자", "--radius-16", "사이드 창, 시트, 모달"],
            ["알약·원형 버튼", "--radius-full", "상태 배지, 칩, 아이콘 버튼"],
          ]}
        />
      </DocSection>

      <DocSection id="sec-rules" title="사용 가이드">
        <DoDont
          doContent={
            <div className="dsx-radius-nest-outer">
              <div className="dsx-radius-nest-inner">안쪽 radius-8</div>
            </div>
          }
          doText="바깥(16)과 안쪽(8) 모서리가 패딩(8)만큼 동심원으로 맞물리게 해요."
          dontContent={
            <div className="dsx-radius-nest-outer">
              <div className="dsx-radius-nest-inner is-wrong">안쪽도 radius-16</div>
            </div>
          }
          dontText="안쪽과 바깥에 똑같은 큰 반지름을 주면 모서리 틈이 두꺼워져 어색해져요."
        />
        <DoDont
          doContent={
            <div className="dsf-a-rad-bar-good">
              <span className="dsf-a-rad-fake-input">받아쓴 글 검색</span>
              <span className="dsf-a-rad-fake-btn">찾기</span>
              <Badge tone="active">3건</Badge>
            </div>
          }
          doText="같은 도구 줄의 입력칸과 버튼은 --radius-8로 맞추고, 상태 배지만 --radius-full로 구분해요."
          dontContent={
            <div className="dsf-a-rad-bar-good">
              <span className="dsf-a-rad-fake-input is-sharp">받아쓴 글 검색</span>
              <span className="dsf-a-rad-fake-btn is-pill">찾기</span>
              <Badge tone="active">3건</Badge>
            </div>
          }
          dontText="한 줄 안에서 직각(0px) 입력칸과 알약(full) 버튼을 임의로 섞어 형태 기준을 흐리지 않아요."
        />
      </DocSection>

      <DocSection id="sec-a11y" title="접근성 요점">
        <SpecTable reflow
          head={["항목", "기준"]}
          rows={[
            ["초점 링 일치", "키보드 focus-visible 외곽선이 버튼·카드 모양을 자연스럽게 따라가도록 요소마다 표준 --radius-* 토큰을 유지해요."],
            ["안쪽 콘텐츠 잘림 방지", "overflow: hidden과 --radius-16을 함께 쓸 때는 안쪽 여백을 --spacing-16 이상 두어 글자나 체크박스가 깎이지 않게 해요."],
            ["모양으로 역할 구분", "완전한 알약(--radius-full)은 상태 배지·칩·아이콘 버튼에만 써서 입력칸(--radius-8)과 형태만으로 구별되게 해요."],
          ]}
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
