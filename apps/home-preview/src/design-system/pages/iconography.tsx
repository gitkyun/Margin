import { useMemo, useState, type ComponentType, type SVGProps } from "react";
import * as MontageIcons from "@montage-ui/icon";
import {
  IconAgentColor,
  IconArrowRight,
  IconArrowRightThick,
  IconBell,
  IconBellFill,
  IconBookmarkFill,
  IconCalendar,
  IconCalendarFill,
  IconCircleCheck,
  IconCircleCheckFill,
  IconClock,
  IconDocumentText,
  IconDocumentTextFill,
  IconEyeSlash,
  IconHome,
  IconHomeFill,
  IconList,
  IconMicrophoneSlash,
  IconPin,
  IconPinFill,
  IconSearch,
  IconSend,
  IconSendFill,
  IconSparkle,
  IconSparkleFill,
} from "@montage-ui/icon";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/segmented";
import { toast } from "sonner";
import {
  copyToClipboard,
  CopyToken,
  DocPage,
  DocSection,
  DoDont,
  Preview,
  RelatedDocs,
  SpecTable,
  SubHead,
} from "../doc";
import "./dsf-b.css";

type IconVariant = "line" | "fill" | "thick" | "color";
type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

interface MontageIconEntry {
  name: string;
  baseName: string;
  variant: IconVariant;
  Component: IconComponent;
}

function classifyIcon(name: string): { variant: IconVariant; baseName: string } {
  if (name.endsWith("Color")) {
    return { variant: "color", baseName: name.slice(0, -5) };
  }
  if (name.endsWith("Fill")) {
    return { variant: "fill", baseName: name.slice(0, -4) };
  }
  if (name.endsWith("Thick")) {
    return { variant: "thick", baseName: name.slice(0, -5) };
  }
  return { variant: "line", baseName: name };
}

const ALL_MONTAGE_ICONS: MontageIconEntry[] = Object.entries(MontageIcons)
  .filter(([name, mod]) => name.startsWith("Icon") && Boolean(mod))
  .map(([name, mod]) => {
    const { variant, baseName } = classifyIcon(name);
    return {
      name,
      baseName,
      variant,
      Component: mod as IconComponent,
    };
  })
  .sort((a, b) => a.name.localeCompare(b.name));

const ICON_COUNTS = ALL_MONTAGE_ICONS.reduce(
  (acc, item) => {
    acc.all += 1;
    acc[item.variant] += 1;
    return acc;
  },
  { all: 0, line: 0, fill: 0, thick: 0, color: 0 },
);

const MOBILE_TABS = [
  { key: "home", label: "홈", Line: IconHome, Fill: IconHomeFill },
  { key: "meeting", label: "미팅", Line: IconCalendar, Fill: IconCalendarFill },
  { key: "tasks", label: "할 일", Line: IconCircleCheck, Fill: IconCircleCheckFill },
  { key: "writing", label: "원고", Line: IconDocumentText, Fill: IconDocumentTextFill },
  { key: "assistant", label: "도우미", Line: IconSparkle, Fill: IconSparkleFill },
] as const;

export function IconographyPage({ go }: { go?: (route: string) => void }) {
  const [heroMode, setHeroMode] = useState<"line" | "fill">("fill");
  const [query, setQuery] = useState("");
  const [variant, setVariant] = useState<"all" | IconVariant>("all");
  const [size, setSize] = useState("20");
  const [copiedName, setCopiedName] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>("home");
  const [pinned, setPinned] = useState(true);

  const normalizedQuery = query.trim().toLowerCase();

  const matches = useMemo(() => {
    return ALL_MONTAGE_ICONS.filter((item) => {
      if (variant !== "all" && item.variant !== variant) return false;
      if (!normalizedQuery) return true;
      return item.name.toLowerCase().includes(normalizedQuery);
    });
  }, [variant, normalizedQuery]);

  async function handleCopyIcon(name: string) {
    const ok = await copyToClipboard(name);
    if (ok) {
      setCopiedName(name);
      toast.success(`${name} 복사했어요`);
      window.setTimeout(() => {
        setCopiedName((prev) => (prev === name ? null : prev));
      }, 1600);
    } else {
      toast.error("아이콘 이름을 복사하지 못했어요.");
    }
  }

  const iconPx = Number(size);

  return (
    <DocPage
      eyebrow="파운데이션 · 아이콘"
      title="아이콘"
      description={`패딩은 @montage-ui/icon ${ICON_COUNTS.all}종 한 벌을 기준으로 삼아요. line과 fill 변형을 일관되게 나눠 요소의 선택·켜짐·중요도를 색에만 기대지 않고 드러내요.`}
    >
      <Preview
        minHeight={280}
        caption={`@montage-ui/icon ${ICON_COUNTS.all}종의 네 변형(line · fill · thick · color)과 마진 탐색 아이콘의 기본(line) ↔ 선택(fill) 전환 견본이에요.`}
      >
        <div className="dsf-b-stage">
          <div className="dsf-b-bar">
            <Badge tone="active">@montage-ui/icon · {ICON_COUNTS.all}종</Badge>
            <SegmentedControl
              size="small"
              label="아이콘 상태 전환 예시"
              value={heroMode}
              onValueChange={(v) => setHeroMode(v as "line" | "fill")}
              options={[
                { value: "line", label: "기본 (line)" },
                { value: "fill", label: "선택·켜짐 (fill)" },
              ]}
            />
          </div>

          <div className="dsf-b-grid-4">
            <div className="dsf-b-icon-hero-card">
              <div className="dsf-b-icon-hero-glyphs" aria-hidden="true">
                {heroMode === "fill" ? (
                  <>
                    <IconHomeFill width={28} height={28} />
                    <IconCalendarFill width={28} height={28} />
                    <IconDocumentTextFill width={28} height={28} />
                  </>
                ) : (
                  <>
                    <IconHome width={28} height={28} />
                    <IconCalendar width={28} height={28} />
                    <IconDocumentText width={28} height={28} />
                  </>
                )}
              </div>
              <strong>{heroMode === "fill" ? `fill (${ICON_COUNTS.fill})` : `line (${ICON_COUNTS.line})`}</strong>
              <span>{heroMode === "fill" ? "선택됨·켜짐·버튼 안" : "기본·목록 앞·보조 동작"}</span>
            </div>

            <div className="dsf-b-icon-hero-card">
              <div className="dsf-b-icon-hero-glyphs" aria-hidden="true">
                <IconBell width={28} height={28} />
                <IconArrowRight width={20} height={20} />
                <IconBellFill width={28} height={28} />
              </div>
              <strong>line → fill 전환</strong>
              <span>색 없이도 상태 구분</span>
            </div>

            <div className="dsf-b-icon-hero-card">
              <div className="dsf-b-icon-hero-glyphs" aria-hidden="true">
                <IconArrowRightThick width={28} height={28} />
                <MontageIcons.IconCheckThick width={28} height={28} />
              </div>
              <strong>thick ({ICON_COUNTS.thick})</strong>
              <span>강조 화살표·핵심 체크</span>
            </div>

            <div className="dsf-b-icon-hero-card">
              <div className="dsf-b-icon-hero-glyphs" aria-hidden="true">
                <IconAgentColor width={28} height={28} />
                <MontageIcons.IconLogoGoogleColor width={28} height={28} />
              </div>
              <strong>color ({ICON_COUNTS.color})</strong>
              <span>외부 로그인·브랜드 전용</span>
            </div>
          </div>
        </div>
      </Preview>

      <DocSection
        id="sec-principles"
        title="세 가지 원칙"
        description="화면 전체의 선 굵기와 상태 신호를 하나로 맞추기 위한 기준이에요."
      >
        <ol className="dsx-principles">
          <li>
            <div>
              <strong>상태 변화를 선(line)과 채움(fill)으로 드러내기</strong>
              <span>
                기본은 line, 선택한 탭·고정한 연구·완료한 할 일은 fill, 꺼짐은 line+사선으로 나눠
                색을 보지 않아도 상태가 읽히게 해요.
              </span>
            </div>
          </li>
          <li>
            <div>
              <strong>한 벌(@montage-ui/icon)과 세 크기만 쓰기</strong>
              <span>
                아이콘은 Montage 361종을 기준으로 16·20·24px 세 단계만 써서 선 두께와 모서리 인상을
                일정하게 유지해요.
              </span>
            </div>
          </li>
          <li>
            <div>
              <strong>글자와 무게를 맞추고 장식 상자를 피하기</strong>
              <span>
                굵은 제목·버튼·칩·16px 이하에는 fill, 얇은 보조 설명에는 line을 쓰고, 이유 없이 색
                상자 안에 아이콘을 가두지 않아요.
              </span>
            </div>
          </li>
        </ol>
      </DocSection>

      <DocSection
        id="sec-overview"
        title="크기·변형 토큰과 기준"
        description="아이콘은 네 가지 변형(line·fill·thick·color)과 세 가지 크기(16·20·24px)로 써요. 색은 기본 currentColor로 글자색 토큰을 따라요."
      >
        <div className="dsf-b-reflow">
          <SpecTable
            reflow
            head={["구분 · 토큰 (클릭 복사)", "값", "쓰임"]}
            rows={[
              [
                <CopyToken key="ic-16" token="--dimension-16" />,
                <code key="ic-16-v">16px</code>,
                "배지 앞 상태 표시·칩·보조 메타 (16px 이하는 fill 권장)",
              ],
              [
                <CopyToken key="ic-20" token="--dimension-20" />,
                <code key="ic-20-v">20px</code>,
                "기본 버튼·목록 행·상단 도구 막대 (src/components/icons.tsx 기본값)",
              ],
              [
                <CopyToken key="ic-24" token="--dimension-24" />,
                <code key="ic-24-v">24px</code>,
                "주요 탐색·모바일 하단 탭·빈 화면 대표 아이콘",
              ],
              [
                <CopyToken key="ic-32" token="--dimension-32" />,
                <code key="ic-32-v">32×32px</code>,
                "데스크톱 아이콘 전용 버튼 최소 누름 영역",
              ],
              [
                <CopyToken key="ic-40" token="--dimension-40" />,
                <code key="ic-40-v">40×40px</code>,
                "터치·모바일 아이콘 전용 버튼 최소 누름 영역",
              ],
              [
                <CopyToken key="ic-fg" token="--semantic-foreground-neutral-primary" />,
                <code key="ic-fg-v">currentColor 상속</code>,
                "color 변형(외부 브랜드)을 제외한 모든 아이콘은 시맨틱 전경 토큰을 따라요",
              ],
            ]}
          />
        </div>

        <SubHead>네 가지 변형</SubHead>
        <div className="dsx-icon-variant-grid">
          <div className="dsx-icon-variant-card">
            <div className="dsx-icon-variant-sample">
              <IconBell width={24} height={24} aria-hidden="true" />
              <IconHome width={24} height={24} aria-hidden="true" />
              <IconPin width={24} height={24} aria-hidden="true" />
            </div>
            <strong>line ({ICON_COUNTS.line})</strong>
            <span>기본 상태, 목록 앞, 상단 막대 보조 동작</span>
          </div>
          <div className="dsx-icon-variant-card">
            <div className="dsx-icon-variant-sample">
              <IconBellFill width={24} height={24} aria-hidden="true" />
              <IconHomeFill width={24} height={24} aria-hidden="true" />
              <IconPinFill width={24} height={24} aria-hidden="true" />
            </div>
            <strong>fill ({ICON_COUNTS.fill})</strong>
            <span>선택됨·켜짐, 버튼·칩 안, 16px 이하 작은 표시</span>
          </div>
          <div className="dsx-icon-variant-card">
            <div className="dsx-icon-variant-sample">
              <IconArrowRightThick width={24} height={24} aria-hidden="true" />
              <MontageIcons.IconCheckThick width={24} height={24} aria-hidden="true" />
              <MontageIcons.IconSearchThick width={24} height={24} aria-hidden="true" />
            </div>
            <strong>thick ({ICON_COUNTS.thick})</strong>
            <span>강조 방향 화살표, 핵심 체크 표시</span>
          </div>
          <div className="dsx-icon-variant-card">
            <div className="dsx-icon-variant-sample">
              <IconAgentColor width={24} height={24} aria-hidden="true" />
              <MontageIcons.IconLogoKakaoColor width={24} height={24} aria-hidden="true" />
              <MontageIcons.IconLogoGoogleColor width={24} height={24} aria-hidden="true" />
            </div>
            <strong>color ({ICON_COUNTS.color})</strong>
            <span>외부 로그인·브랜드 식별이 필요한 자리</span>
          </div>
        </div>

        <Preview
          backdrop="canvas"
          caption="크기는 16·20·24px 세 단계만 써요. 아이콘만 있는 버튼의 누름 영역은 데스크톱 최소 32px, 터치 화면 최소 40px을 지켜요."
          code={`import { IconBell, IconBellFill } from "@montage-ui/icon";

<IconBell width={20} height={20} aria-hidden="true" />
<IconBellFill width={20} height={20} aria-hidden="true" />`}
        >
          <div className="dsx-icon-size-strip">
            {([
              [16, "16px · 배지·보조 표시"],
              [20, "20px · 기본 버튼·목록"],
              [24, "24px · 주요 탐색·하단 탭"],
            ] as const).map(([px, label]) => (
              <div key={px} className="dsx-icon-size-item">
                <span className="dsx-icon-hit-box" data-touch={px === 24 || undefined}>
                  <IconBellFill width={px} height={px} aria-hidden="true" />
                </span>
                <strong>{px}px</strong>
                <span>{label}</span>
              </div>
            ))}
          </div>
        </Preview>
      </DocSection>

      <DocSection
        id="sec-rules"
        title="사용 가이드"
        description="SEED 아이콘 구분 규칙을 마진 화면에 맞췄어요. 아래 표의 예시를 직접 눌러 상태에 따른 line·fill 전환을 확인해 보세요."
      >
        <div className="dsf-b-reflow">
          <SpecTable
            reflow
            head={["상황", "변형", "예시 그림", "마진 적용 예"]}
            rows={[
              [
                "기본, 설명이 필요한 자리",
                <code key="r1">line</code>,
                <span key="e1" className="dsx-icon-rule-demo">
                  <IconList width={20} height={20} aria-hidden="true" />
                  <IconSearch width={20} height={20} aria-hidden="true" />
                </span>,
                "목록 앞 아이콘, 상단 막대 버튼",
              ],
              [
                "켜짐·선택됨",
                <code key="r2">fill</code>,
                <button
                  key="e2"
                  type="button"
                  className="dsx-icon-rule-toggle"
                  aria-pressed={pinned}
                  onClick={() => setPinned((v) => !v)}
                >
                  {pinned ? (
                    <IconPinFill width={18} height={18} aria-hidden="true" />
                  ) : (
                    <IconPin width={18} height={18} aria-hidden="true" />
                  )}
                  <span>고정</span>
                  <span aria-hidden="true">{pinned ? "(fill)" : "(line)"}</span>
                </button>,
                "고정한 연구, 선택한 탭, 완료한 할 일",
              ],
              [
                "꺼짐",
                <code key="r3">line + 사선</code>,
                <span key="e3" className="dsx-icon-rule-demo">
                  <IconMicrophoneSlash width={20} height={20} aria-hidden="true" />
                  <IconEyeSlash width={20} height={20} aria-hidden="true" />
                </span>,
                "알림 끔, 마이크 끔, 비공개 표시",
              ],
              [
                "하단 탭(모바일)",
                <code key="r4">선택 fill · 나머지 line</code>,
                <div key="e4" className="dsx-icon-mini-tabs" role="tablist" aria-label="하단 탭 예시">
                  {MOBILE_TABS.map(({ key, label, Line, Fill }) => {
                    const selected = activeTab === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        className="dsx-icon-mini-tab"
                        onClick={() => setActiveTab(key)}
                      >
                        {selected ? (
                          <Fill width={20} height={20} aria-hidden="true" />
                        ) : (
                          <Line width={20} height={20} aria-hidden="true" />
                        )}
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>,
                "홈·미팅·할 일·원고·도우미",
              ],
              [
                "버튼·칩 안",
                <code key="r5">fill</code>,
                <span key="e5" className="dsx-icon-rule-demo">
                  <span className="dsx-icon-pill-demo is-brand">
                    <IconSendFill width={16} height={16} aria-hidden="true" />
                    교수님께 보내기
                  </span>
                  <span className="dsx-icon-pill-demo">
                    <IconBookmarkFill width={16} height={16} aria-hidden="true" />
                    저장한 기록
                  </span>
                </span>,
                "교수님께 보내기, 필터 칩",
              ],
              [
                "16px 이하",
                <code key="r6">fill</code>,
                <span key="e6" className="dsx-icon-rule-demo">
                  <Badge
                    tone="positive"
                    icon={<IconCircleCheckFill width={14} height={14} aria-hidden="true" />}
                  >
                    반영 완료
                  </Badge>
                </span>,
                "배지 앞 점 아이콘, 작은 상태 표시",
              ],
              [
                "굵은 글자 옆 / 얇은 글자 옆",
                <code key="r7">fill / line</code>,
                <span key="e7" className="dsx-icon-weight-demo">
                  <span className="is-bold">
                    <IconDocumentTextFill width={18} height={18} aria-hidden="true" />
                    2장 선행연구 초고
                  </span>
                  <span className="is-thin">
                    <IconClock width={16} height={16} aria-hidden="true" />
                    방금 전 저장됨
                  </span>
                </span>,
                "카드 제목 옆(fill) / 보조 설명 옆(line)",
              ],
              [
                "방향 화살표 강조",
                <code key="r8">Thick</code>,
                <span key="e8" className="dsx-icon-rule-demo">
                  <span className="dsx-icon-pill-demo is-dark">
                    시작하기
                    <IconArrowRightThick width={16} height={16} aria-hidden="true" />
                  </span>
                </span>,
                "시작하기 →, 다음 단계 이동 CTA",
              ],
            ]}
          />
        </div>

        <SubHead>해도 되는 것 · 하지 말 것</SubHead>
        <DoDont
          doContent={
            <div className="dsx-icon-dodont-row">
              <span className="dsx-icon-pill-demo is-brand">
                <IconCircleCheckFill width={16} height={16} aria-hidden="true" />
                선택한 필터
              </span>
              <span className="dsx-icon-pill-demo">
                <IconCircleCheck width={16} height={16} aria-hidden="true" />
                선택 안 함
              </span>
            </div>
          }
          doText="선택·켜짐 상태는 fill, 기본 상태는 line으로 구분해 색을 보지 않아도 상태가 드러나게 해요."
          dontContent={
            <div className="dsx-icon-dodont-row">
              <span className="dsx-icon-pill-demo is-brand">
                <IconArrowRight width={16} height={16} aria-hidden="true" />
                시작하기
              </span>
              <span className="dsx-icon-box-dont">
                <IconSparkleFill width={16} height={16} aria-hidden="true" />
              </span>
            </div>
          }
          dontText="장식용 색 상자에 아이콘을 가두거나, 강조 화살표와 일반 화살표 두께를 기준 없이 섞지 않아요."
        />

        <DoDont
          doContent={
            <div className="dsx-icon-dodont-row">
              <span className="dsx-icon-pill-demo is-brand">
                <IconSendFill width={16} height={16} aria-hidden="true" />
                교수님께 보내기
              </span>
              <Badge
                tone="positive"
                icon={<IconCircleCheckFill width={14} height={14} aria-hidden="true" />}
              >
                반영 완료
              </Badge>
            </div>
          }
          doText="주 버튼 안과 16px 이하 배지에는 획이 선명하게 읽히는 fill 변형을 써요."
          dontContent={
            <div className="dsx-icon-dodont-row">
              <span className="dsx-icon-pill-demo is-brand">
                <IconSend width={16} height={16} aria-hidden="true" />
                교수님께 보내기
              </span>
              <Badge
                tone="positive"
                icon={<IconCircleCheck width={14} height={14} aria-hidden="true" />}
              >
                반영 완료
              </Badge>
            </div>
          }
          dontText="14-16px 작은 배지나 진한 버튼 안에 가는 line 아이콘을 넣어 획이 흐려지게 두지 않아요."
        />
      </DocSection>

      <DocSection id="sec-a11y" title="접근성">
        <SpecTable reflow
          head={["항목", "기준"]}
          rows={[
            ["장식 아이콘 숨김", "옆에 보이는 글자 라벨이 있는 아이콘은 aria-hidden='true'를 붙여 중복 낭독을 막아요."],
            ["아이콘 전용 버튼", "글자 없이 아이콘만 두는 버튼에는 반드시 동작을 설명하는 aria-label을 적어요(예: 교수님께 보내기)."],
            ["비텍스트 대비 3:1", "뜻을 전하는 아이콘은 배경 대비 3:1 이상을 지키고, currentColor로 시맨틱 전경 토큰을 따라요."],
            ["누름 영역", "아이콘 크기가 16-24px이어도 버튼 클릭·터치 영역은 데스크톱 32×32px, 터치 40×40px 이상을 유지해요."],
          ]}
        />
      </DocSection>

      <DocSection
        id="sec-library"
        title={`아이콘 라이브러리 (${ICON_COUNTS.all}종)`}
        description="@montage-ui/icon 전체를 직접 불러와요. 변형과 크기를 바꿔 미리 보고, 카드를 눌러 컴포넌트 이름을 복사하세요."
      >
        <div className="dsx-icon-toolbar">
          <div className="dsx-icon-search">
            <Input
              fieldSize="medium"
              type="search"
              aria-label="아이콘 이름 검색"
              placeholder="아이콘 이름 검색 (예: Bell, Arrow, Check, Home)"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <SegmentedControl
            size="small"
            label="아이콘 변형 필터"
            value={variant}
            onValueChange={(v) => setVariant(v as "all" | IconVariant)}
            options={[
              { value: "all", label: `전체 ${ICON_COUNTS.all}` },
              { value: "line", label: `line ${ICON_COUNTS.line}` },
              { value: "fill", label: `fill ${ICON_COUNTS.fill}` },
              { value: "thick", label: `thick ${ICON_COUNTS.thick}` },
              { value: "color", label: `color ${ICON_COUNTS.color}` },
            ]}
          />
          <SegmentedControl
            size="small"
            label="아이콘 크기"
            value={size}
            onValueChange={setSize}
            options={[
              { value: "16", label: "16px" },
              { value: "20", label: "20px" },
              { value: "24", label: "24px" },
            ]}
          />
        </div>

        <p className="dsx-icon-count" role="status" aria-live="polite">
          전체 {ICON_COUNTS.all}개 중 <strong>{matches.length}개</strong> 표시 · 카드를 누르면 이름이 복사돼요
        </p>

        {matches.length > 0 ? (
          <div className="dsx-icon-grid">
            {matches.map(({ name, variant: v, Component }) => {
              const isCopied = copiedName === name;
              return (
                <button
                  key={name}
                  type="button"
                  className="dsx-icon-tile"
                  data-copied={isCopied || undefined}
                  aria-label={`${name} 아이콘 이름 복사`}
                  onClick={() => void handleCopyIcon(name)}
                >
                  <span className="dsx-icon-tile-glyph">
                    <Component width={iconPx} height={iconPx} aria-hidden="true" />
                  </span>
                  <span className="dsx-icon-tile-name">{isCopied ? "복사됨" : name.replace(/^Icon/, "")}</span>
                  <span className="dsx-icon-tile-tag">{v}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="dsx-empty-note" role="status">
            “{query}”와 일치하는 아이콘이 없어요.
          </p>
        )}
      </DocSection>

      <DocSection id="sec-related" title="관련 문서">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/color", title: "색", description: "아이콘 전경색과 의미 상태 색 규칙" },
            { route: "foundations/inclusive-design", title: "포용적 디자인", description: "아이콘만 있는 버튼의 aria-label과 40px 터치 영역" },
            { route: "components/button", title: "Button", description: "버튼 안 앞·뒤 아이콘과 iconOnly 사용법" },
            { route: "components/asset", title: "Asset", description: "목록 앞 32·40·56px 아이콘 틀 사용 기준" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}
