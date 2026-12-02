import { useState, type CSSProperties } from "react";
import { GlassSurface } from "@/components/ui/glass";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon, iconNames } from "@/components/icons";
import { Input } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/segmented";
import { toast } from "sonner";
import {
  BackdropArt,
  DocPage,
  DocSection,
  DoDont,
  Preview,
  SpecTable,
  SubHead,
} from "../doc";

export function OverviewPage({ go }: { go: (route: string) => void }) {
  const links: [string, string, string][] = [
    ["foundations/color", "기초", "색·글자·간격·모서리·높이·유리 재질·움직임. 값은 모두 Montage 4.2.0 토큰입니다."],
    ["components/button", "컴포넌트", "버튼부터 아코디언까지 20개. 각 문서에 종류·크기·상태·쓰는 법·마진에서 쓰는 곳을 적었습니다."],
    ["patterns/list", "패턴", "구역 머리, 목록 줄, 단계 표시처럼 화면마다 반복되던 조각입니다."],
    ["screens/home", "화면 시안", "페이즈 6 기준 홈·미팅·원고·보내기·교수님 화면을 이 부품으로 다시 그린 시안입니다."],
  ];
  return (
    <DocPage
      eyebrow="패딩(Padding) · 마진 디자인 시스템"
      title="조용한 도구, 떠 있는 유리"
      description="마진은 대학원생이 지도 미팅과 원고를 이어 가는 작업 도구입니다. 본문은 종이처럼 조용하게 두고, 그 위에 떠서 일을 돕는 층(메뉴·도구 막대·대화상자)만 유리로 만듭니다. 색·글자·간격은 Wanted Montage를 그대로 따르고, 유리 재질과 움직임은 Liquid Glass UI(v2.3.3)의 느낌을 CSS로 옮겼습니다."
      hero={
        <>
          <BackdropArt />
          <div style={{ position: "relative", display: "grid", gap: 16, justifyItems: "center" }}>
            <GlassSurface material="regular" radius={20} style={{ padding: "18px 22px", display: "flex", gap: 12, alignItems: "center" }}>
              <Badge tone="blue" live>
                녹음 중 12:04
              </Badge>
              <span style={{ fontWeight: 600 }}>제7차 논문 지도</span>
              <Button variant="glass-primary" size="sm">
                정리하기
              </Button>
            </GlassSurface>
          </div>
        </>
      }
    >
      <DocSection title="원칙" description="모든 결정은 아래 다섯 가지에서 시작합니다. 충돌하면 위의 원칙이 이깁니다.">
        <ol className="dsx-principles">
          <li>
            <div>
              <strong>원문이 주인공</strong>
              <span>원고·녹취·PDF 위에는 장식을 두지 않습니다. 본문은 흰 면과 글자 위계만으로 나눕니다. 카드 안에 카드를 겹치지 않습니다.</span>
            </div>
          </li>
          <li>
            <div>
              <strong>유리는 떠 있는 층에만</strong>
              <span>메뉴·팝오버·대화상자·선택 막대·움직이는 표시만 유리입니다. 한 화면에 유리 면은 많아야 두 개입니다.</span>
            </div>
          </li>
          <li>
            <div>
              <strong>색은 뜻이 있을 때만</strong>
              <span>파랑은 주 행동과 지금 위치, 초록은 완료, 주황은 기한, 빨강은 지남·삭제에만 씁니다. 아이콘을 색 상자에 넣어 꾸미지 않습니다.</span>
            </div>
          </li>
          <li>
            <div>
              <strong>숫자는 크게, 설명은 짧게</strong>
              <span>날짜·남은 개수·단계처럼 판단에 쓰는 숫자는 크게 둡니다. 설명 문장은 한 줄로 끝냅니다.</span>
            </div>
          </li>
          <li>
            <div>
              <strong>움직임은 결과를 알릴 때</strong>
              <span>눌렀다·옮겨 갔다·끝났다를 알리는 움직임만 씁니다. 동작 줄이기를 켜면 모든 움직임이 바로 끝납니다.</span>
            </div>
          </li>
        </ol>
      </DocSection>
      <DocSection title="둘러보기">
        <div className="dsx-grid-2">
          {links.map(([route, title, text]) => (
            <a
              key={route}
              className="dsx-card-link"
              href={`#/${route}`}
              onClick={(e) => {
                e.preventDefault();
                go(route);
              }}
            >
              <strong>{title}</strong>
              <span>{text}</span>
            </a>
          ))}
        </div>
      </DocSection>
      <DocSection title="출처">
        <SpecTable
          head={["축", "출처", "마진에서 바꾼 것"]}
          rows={[
            ["색·글자·간격·모서리·그림자", "Wanted Montage 4.2.0 (@montage-ui/core)", "다크 표면 층위만 한 단계 밝게(design/tokens.css)"],
            ["유리 재질·스프링", "Liquid Glass UI v2.3.3 (onemorethink)", "WebGL 굴절 대신 CSS blur·채도·안쪽 빛(design/glass.css)"],
            ["기본 부품", "Montage Button·Select·Modal·Menu·Checkbox·Switch", "모양은 그대로, 마진 래퍼가 크기·위계만 정함"],
            ["새 부품", "마진(components/ui)", "보기 전환·실행 버튼·배지·버튼 묶음·아코디언·패턴 7종"],
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

const COLOR_GROUPS: { title: string; note: string; tokens: [string, string][] }[] = [
  {
    title: "면",
    note: "바탕 위에 작업 면, 그 위에 떠 있는 면. 세 층만 씁니다.",
    tokens: [
      ["바탕 canvas", "--canvas"],
      ["작업 면 surface", "--surface"],
      ["옅은 면", "--surface-muted"],
      ["떠 있는 면", "--surface-raised"],
      ["현재 위치 채움", "--navigation-selected-fill"],
      ["고른 값 채움", "--selected-fill"],
    ],
  },
  {
    title: "글자",
    note: "본문은 primary, 설명은 secondary, 날짜·출처 같은 보조 정보는 tertiary.",
    tokens: [
      ["primary", "--text"],
      ["secondary", "--text-secondary"],
      ["tertiary", "--text-tertiary"],
      ["브랜드", "--brand"],
    ],
  },
  {
    title: "상태",
    note: "뜻이 정해진 색. 같은 색을 꾸미는 데 쓰지 않습니다.",
    tokens: [
      ["진행·지금", "--semantic-foreground-brand-primary"],
      ["완료", "--success"],
      ["기한·주의", "--warning"],
      ["지남·삭제", "--danger"],
      ["형광펜", "--mark-fill"],
    ],
  },
  {
    title: "선",
    note: "구역은 선 하나로 나눕니다. 진한 선은 입력 칸과 표 머리에만.",
    tokens: [
      ["기본 선", "--line"],
      ["진한 선", "--line-strong"],
      ["포커스", "--semantic-line-brand-focus"],
    ],
  },
];

export function ColorPage() {
  return (
    <DocPage
      eyebrow="기초"
      title="Color"
      description="색은 Montage 시맨틱 토큰만 씁니다. 다크 모드는 Montage가 같은 이름의 값을 바꾸므로 화면 CSS에 다크 색을 따로 쓰지 않습니다. 오른쪽 위에서 테마를 바꿔 보세요."
    >
      {COLOR_GROUPS.map((group) => (
        <DocSection key={group.title} title={group.title} description={group.note}>
          <div className="dsx-swatches">
            {group.tokens.map(([name, token]) => (
              <div key={token} className="dsx-swatch">
                <span className="dsx-swatch-chip" style={{ background: `var(${token})` }} />
                <b>{name}</b>
                <code>{token}</code>
              </div>
            ))}
          </div>
        </DocSection>
      ))}
      <DocSection title="쓰는 법">
        <DoDont
          doContent={
            <span style={{ display: "flex", gap: 8 }}>
              <Badge tone="amber">오늘</Badge>
              <Badge tone="red">2일 지남</Badge>
              <Badge tone="green">고쳤어요</Badge>
            </span>
          }
          doText="색은 상태의 뜻에만. 같은 색이 화면마다 같은 뜻을 가집니다."
          dontContent={
            <span style={{ display: "flex", gap: 8 }}>
              <Badge tone="violet">카톡</Badge>
              <Badge tone="blue">한글 파일</Badge>
              <Badge tone="green">미팅</Badge>
            </span>
          }
          dontText="출처·분류처럼 뜻 없는 구분에 색을 나눠 주지 않습니다. 회색 배지 하나로 충분합니다."
        />
      </DocSection>
    </DocPage>
  );
}

const TYPE_SCALE: [string, string, string, number][] = [
  ["title3", "--typography-title3-fontSize", "제7차 논문 지도", 700],
  ["heading2", "--typography-heading2-fontSize", "다음 미팅까지 2일", 700],
  ["headline2", "--typography-headline2-fontSize", "가져갈 것", 700],
  ["body2", "--typography-body2-fontSize", "2장 선행연구 비교 기준을 교수님과 정해요.", 400],
  ["label1", "--typography-label1-fontSize", "미팅 준비하기", 600],
  ["label2", "--typography-label2-fontSize", "카카오톡 피드백 · 제6차 미팅", 500],
  ["caption1", "--typography-caption1-fontSize", "11월 28일 토요일 오후 2시", 500],
];

export function TypographyPage() {
  return (
    <DocPage
      eyebrow="기초"
      title="Typography"
      description="글꼴은 Pretendard 하나, 굵기는 400·500·600·700 네 가지입니다. 화면에서 가장 중요한 한 줄(미팅 이름, 장 제목)만 크게 두고 나머지는 label·caption으로 내립니다."
    >
      <DocSection title="크기 눈금" description="Montage 타이포 토큰입니다. 이 눈금 밖의 px를 쓰지 않습니다.">
        {TYPE_SCALE.map(([name, token, sample, weight]) => (
          <div key={name} className="dsx-type-row">
            <span>{name}</span>
            <span style={{ fontSize: `var(${token})`, fontWeight: weight, letterSpacing: "-0.01em" }}>
              {sample}
            </span>
            <span>
              <code className="dsx-inline-code">{token.replace("--typography-", "").replace("-fontSize", "")}</code> · {weight}
            </span>
          </div>
        ))}
      </DocSection>
      <DocSection title="숫자" description="자릿수가 흔들리면 안 되는 곳(타이머, 개수, 표 숫자 열)에만 tabular-nums를 씁니다.">
        <Preview backdrop="canvas">
          <span style={{ fontSize: 40, fontWeight: 700, fontVariantNumeric: "tabular-nums", letterSpacing: "-0.03em" }}>
            D-2
          </span>
          <span style={{ fontSize: 40, fontWeight: 700, fontVariantNumeric: "tabular-nums", letterSpacing: "-0.03em" }}>
            12:04
          </span>
          <span style={{ fontSize: 40, fontWeight: 700, fontVariantNumeric: "tabular-nums", letterSpacing: "-0.03em", color: "var(--text-tertiary)" }}>
            2/3
          </span>
        </Preview>
      </DocSection>
    </DocPage>
  );
}

export function LayoutPage() {
  const spacing = [2, 4, 6, 8, 10, 12, 14, 16, 20, 24, 32, 40, 48, 64];
  const radius = [4, 8, 10, 12, 14, 16, 20, 24];
  return (
    <DocPage
      eyebrow="기초"
      title="Spacing & Radius"
      description="간격과 모서리는 Montage 눈금만 씁니다. 같은 무리 안은 8~12, 구역 사이는 24~32, 화면 바깥 여백은 32~48입니다."
    >
      <DocSection title="간격" description="--spacing-*">
        <div className="dsx-scale">
          {spacing.map((s) => (
            <div key={s} className="dsx-scale-item">
              <span style={{ width: s, height: 48, borderRadius: 2, background: "var(--semantic-surface-brand-primary)", opacity: 0.8 }} />
              {s}
            </div>
          ))}
        </div>
      </DocSection>
      <DocSection title="모서리" description="--radius-*. 작은 칩 8, 버튼 10, 입력·목록 12, 카드 16, 큰 면 20~24, 알약은 full.">
        <div className="dsx-scale">
          {radius.map((r) => (
            <div key={r} className="dsx-scale-item">
              <span style={{ width: 64, height: 64, borderRadius: r, background: "var(--semantic-surface-neutral-secondary)", boxShadow: "inset 0 0 0 1px var(--line-strong)" }} />
              {r}
            </div>
          ))}
        </div>
      </DocSection>
      <DocSection title="화면 너비" description="Montage breakpoint. 판단은 design/responsive.ts의 queryUp·queryDown으로만 합니다.">
        <SpecTable
          head={["이름", "시작", "마진 배치"]}
          rows={[
            ["xs", "0", "아래 탭 막대, 한 열"],
            ["sm", "768", "본문 + 오른쪽 레일(사이드 창은 겹침)"],
            ["md", "992", "본문 + 레일 + 사이드 창"],
            ["lg", "1200", "본문 최대 폭 960"],
            ["xl", "1600", "본문 가운데 정렬, 바깥 여백 증가"],
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

export function ElevationPage() {
  const levels: [string, string, string][] = [
    ["xsmall", "--semantic-elevation-shadow-normal-xsmall", "화면에 붙은 면(쓰지 않아도 됨)"],
    ["small", "--semantic-elevation-shadow-normal-small", "펼친 아코디언, 눌러지는 행"],
    ["medium", "--semantic-elevation-shadow-normal-medium", "메뉴·팝오버·선택 막대"],
    ["large", "--semantic-elevation-shadow-normal-large", "대화상자·떠 있는 녹음기"],
  ];
  return (
    <DocPage
      eyebrow="기초"
      title="Elevation"
      description="그림자는 ‘떠 있다’는 뜻입니다. 화면에 붙은 카드에는 그림자 대신 선이나 바탕 차이를 씁니다."
    >
      <DocSection title="단계">
        <Preview backdrop="canvas" minHeight={220}>
          {levels.map(([name, token]) => (
            <div
              key={name}
              style={{ display: "grid", placeItems: "center", width: 132, height: 96, borderRadius: 16, background: "var(--surface)", boxShadow: `var(${token})`, fontSize: 13, fontWeight: 600 }}
            >
              {name}
            </div>
          ))}
        </Preview>
        <SpecTable head={["단계", "토큰", "쓰는 곳"]} rows={levels.map(([a, b, c]) => [a, <code key={b}>{b}</code>, c])} />
      </DocSection>
    </DocPage>
  );
}

export function MaterialPage() {
  return (
    <DocPage
      eyebrow="기초"
      title="Material"
      description="유리 재질은 Liquid Glass UI의 면 유리(흐림 10px, 채도 1.5, 위쪽 빛 테두리)를 CSS로 옮긴 것입니다. 실제 굴절(WebGL)은 쓰지 않습니다. 대신 흐림·채도·안쪽 빛 두 줄·비스듬한 반사광으로 ‘두께’를 만듭니다."
      hero={
        <>
          <BackdropArt />
          <div style={{ position: "relative", display: "flex", gap: 20, flexWrap: "wrap", justifyContent: "center" }}>
            {(["thin", "regular", "thick"] as const).map((m) => (
              <GlassSurface key={m} material={m} radius={20} style={{ width: 168, height: 120, display: "grid", placeItems: "center", fontWeight: 600 }}>
                {m === "thin" ? "얇음" : m === "regular" ? "보통" : "두꺼움"}
              </GlassSurface>
            ))}
          </div>
        </>
      }
    >
      <DocSection title="세 단계">
        <SpecTable
          head={["재질", "채움", "흐림", "쓰는 곳"]}
          rows={[
            ["얇음 thin", "배경 52%", "6px", "보기 전환 렌즈, 배지, 작은 칩"],
            ["보통 regular", "배경 74%", "12px", "메뉴·팝오버·선택 막대·버튼 묶음·떠 있는 녹음기"],
            ["두꺼움 thick", "배경 88%", "20px", "대화상자처럼 글이 많은 면"],
          ]}
        />
      </DocSection>
      <DocSection title="구성" description="모든 유리 면은 네 겹입니다. 값은 design/glass.css 한 곳에 있습니다.">
        <SpecTable
          head={["겹", "토큰", "역할"]}
          rows={[
            ["1 반사광", <code key="1">--glass-sheen</code>, "왼쪽 위에서 들어오는 빛 한 줄기(160°)"],
            ["2 채움", <code key="2">--glass-fill*</code>, "배경색에 투명도. 다크는 coolNeutral-22"],
            ["3 흐림·채도", <code key="3">--glass-blur* · --glass-saturate</code>, "뒤 색이 번져 보이게"],
            ["4 테두리 빛", <code key="4">--glass-rim</code>, "위 1px 빛, 아래 1px 그늘, 둘레 머리카락 선"],
          ]}
        />
      </DocSection>
      <DocSection title="절제 규칙">
        <DoDont
          doContent={
            <div style={{ position: "relative", width: "100%", height: 150, borderRadius: 12, overflow: "hidden" }}>
              <BackdropArt />
              <GlassSurface material="regular" radius={12} style={{ position: "absolute", left: "50%", bottom: 16, translate: "-50% 0", padding: "8px 12px", fontSize: 13, fontWeight: 600 }}>
                + 피드백 · + 할 일 · 형광펜
              </GlassSurface>
            </div>
          }
          doText="글 위에 잠깐 떠서 일을 돕는 층에만 씁니다."
          dontContent={
            <div style={{ display: "grid", gap: 8, width: "100%" }}>
              {[1, 2, 3].map((i) => (
                <GlassSurface key={i} material="thin" radius={12} style={{ padding: 12, fontSize: 13 }}>
                  할 일 {i}
                </GlassSurface>
              ))}
            </div>
          }
          dontText="목록 행·본문 카드처럼 화면에 붙은 면을 유리로 만들지 않습니다. 뒤에 흐릴 것이 없으면 탁한 회색일 뿐입니다."
        />
      </DocSection>
      <DocSection title="접근성">
        <SpecTable
          head={["상황", "처리"]}
          rows={[
            ["투명도 줄이기(prefers-reduced-transparency)", "유리 대신 불투명한 떠 있는 면(--surface-raised)"],
            ["글자 대비", "유리 위 글자는 primary·secondary만. tertiary는 쓰지 않습니다."],
            ["다크", "채움을 coolNeutral-22로, 빛 테두리를 16%로 낮춥니다."],
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

export function MotionPage() {
  const [on, setOn] = useState<Record<string, boolean>>({});
  const curves: [string, string, string, string][] = [
    ["micro", "120ms · standard", "--motion-ease-standard", "색·밑줄·호버"],
    ["enter / exit", "200 / 160ms", "--motion-ease-standard", "나타남·사라짐"],
    ["slide", "520ms · 넘침 2.8%", "--motion-ease-slide", "렌즈·손잡이가 옮겨 감"],
    ["spring", "570ms · 넘침 9.5%", "--motion-ease-spring", "누름·부풂·합쳐짐"],
    ["morph", "450ms · ease-in-out", "--motion-ease-glide", "알약이 카드로 펼쳐짐"],
  ];
  return (
    <DocPage
      eyebrow="기초"
      title="Motion"
      description="원본의 스프링 수치(ω·ζ)를 CSS linear() 곡선으로 옮겼습니다. 눌러서 비교해 보세요. 동작 줄이기를 켜면 모든 이동이 바로 끝납니다."
    >
      <DocSection title="곡선">
        <div style={{ display: "grid", gap: 16, marginTop: 16 }}>
          {curves.map(([name, time, token, use]) => {
            const duration =
              name === "slide" ? "var(--motion-duration-slide)" : name === "spring" ? "var(--motion-duration-spring)" : name === "morph" ? "var(--motion-duration-morph)" : name === "micro" ? "var(--motion-duration-micro)" : "var(--motion-duration-enter)";
            return (
              <div key={name} style={{ display: "grid", gridTemplateColumns: "160px minmax(0,1fr) 88px", gap: 16, alignItems: "center" }}>
                <div>
                  <div style={{ fontWeight: 700 }}>{name}</div>
                  <div style={{ fontSize: 12, color: "var(--text-tertiary)" }}>
                    {time} · {use}
                  </div>
                </div>
                <div className="dsx-motion-track" data-on={on[name] || undefined}>
                  <span className="dsx-motion-dot" style={{ transition: `left ${duration} var(${token})` } as CSSProperties} />
                </div>
                <Button size="sm" variant="outline" onClick={() => setOn((s) => ({ ...s, [name]: !s[name] }))}>
                  움직이기
                </Button>
              </div>
            );
          })}
        </div>
      </DocSection>
      <DocSection title="규칙">
        <SpecTable
          head={["언제", "무엇을"]}
          rows={[
            ["눌렀을 때", "0.97로 줄었다가 spring으로 돌아옴. 유리 렌즈는 반대로 부풂"],
            ["값이 옮겨 갈 때", "slide. 옮기는 동안만 렌즈가 부풀고 맑아짐"],
            ["결과가 나왔을 때", "실행 버튼의 물방울이 합쳐지고 체크로 바뀜"],
            ["하지 않는 것", "들어올 때마다 튀는 카드, 끝없이 도는 장식, 스크롤에 붙은 시차 효과"],
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

export function IconographyPage() {
  const [query, setQuery] = useState("");
  const [size, setSize] = useState("20");
  const sizes = ["16", "20", "24"];
  const matches = iconNames.filter((name) => name.includes(query.trim().toLowerCase()));

  async function copyName(name: string) {
    try {
      await navigator.clipboard.writeText(name);
      toast.success("복사했어요");
    } catch {
      toast.error("아이콘 이름을 복사하지 못했어요.");
    }
  }

  return (
    <DocPage eyebrow="기초" title="Iconography" description="마진에서 쓰는 아이콘입니다. 이름을 검색하거나 아이콘을 눌러 코드에 넣을 이름을 복사할 수 있어요.">
      <DocSection title="아이콘 찾아보기">
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--spacing-12)", marginBottom: "var(--spacing-16)" }}>
          <Input
            fieldSize="medium"
            type="search"
            aria-label="아이콘 이름 검색"
            placeholder="이름으로 검색"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <SegmentedControl
            size="small"
            label="아이콘 크기"
            value={size}
            onValueChange={setSize}
            options={sizes.map((value) => ({ value, label: `${value}px` }))}
          />
        </div>
        {matches.length > 0 ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, var(--spacing-80)), 1fr))", gap: "var(--spacing-8)" }}>
            {matches.map((name) => (
              <button
                key={name}
                type="button"
                className="dsx-card-link"
                aria-label={`${name} 아이콘 이름 복사`}
                style={{ alignItems: "center", padding: "var(--spacing-8)", textAlign: "center", overflowWrap: "anywhere" }}
                onClick={() => void copyName(name)}
              >
                <Icon name={name} size={Number(size)} />
                <span>{name}</span>
              </button>
            ))}
          </div>
        ) : (
          <p role="status">검색한 이름과 일치하는 아이콘이 없어요.</p>
        )}
      </DocSection>
      <DocSection title="사용 규칙">
        <SpecTable head={["항목", "규칙"]} rows={[
          ["크기", "16px은 보조 표시, 20px은 기본 동작, 24px은 주요 탐색에 씁니다."],
          ["선 두께", "아이콘 세트의 기본 두께를 유지합니다. 같은 줄에서 임의로 두께를 섞지 않습니다."],
          ["색", "currentColor로 주변 글자색이나 상태색을 따릅니다."],
          ["의미", "동작이나 대상을 알아보는 데 필요한 아이콘만 둡니다. 문구와 함께 있으면 아이콘은 낭독에서 숨깁니다."],
          ["아이콘만 있는 버튼", "aria-label에 ‘알림 열기’처럼 버튼을 누르면 일어날 일을 적습니다."],
        ]} />
      </DocSection>
    </DocPage>
  );
}
