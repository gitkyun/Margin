import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { BrandMark } from "@/components/brand/Brand";
import { Badge } from "@/components/ui/badge";
import { Icon } from "@/components/icons";
import { PaddingMark, PaddingWordmark } from "./PaddingMark";
import { PaddingHome } from "./home";
import { useTheme } from "@/lib/theme";
import {
  ColorPage,
  ElevationPage,
  LayoutPage,
  MaterialPage,
  MotionPage,
  OverviewPage,
  TypographyPage,
} from "./pages/foundations";
import {
  AccordionPage,
  ActionButtonPage,
  AssetPage,
  BadgePage,
  ButtonGroupPage,
  ButtonPage,
  ControlsPage,
  DialogPage,
  FeedbackPage,
  InputPage,
  MenuPage,
  SegmentedPage,
  SelectPage,
  SlidePage,
  SurfacePage,
  TabsPage,
  TooltipPage,
} from "./pages/components";
import {
  ListPatternPage,
  SmallPatternsPage,
  StepperPatternPage,
} from "./pages/patterns";
import {
  HomeMock,
  MeetingMock,
  ProfessorMock,
  SendMock,
  WritingMock,
} from "./mockups/screens";
import "./catalog.css";

type Entry = {
  route: string;
  title: string;
  tag?: "new" | "glass" | "renewed";
  wide?: boolean;
  render: (go: (r: string) => void) => ReactNode;
};

type Screen = {
  title: string;
  summary: string;
  notes: [string, string][];
  node: ReactNode;
};

const SCREENS: Record<string, Screen> = {
  home: {
    title: "홈 · 다음 미팅 중심",
    summary: "페이즈 6 HOM-01. 첫 피그마 시안의 순서(연구 흐름 → 다음 미팅 → 할 일)를 유지하고, 인터뷰에서 나온 ‘지난번 말씀 되짚기’와 두 번째 시안의 ‘보낸 것’ 현황을 한 화면에 넣었습니다.",
    notes: [
      ["가장 중요한 한 줄을 크게", "‘다음 미팅까지 2일’을 제목으로. 이전 홈은 연구 이름이 제목이라 오늘 할 일을 읽는 데 시선이 세 번 옮겨 갔습니다."],
      ["카드 안 카드를 없앰", "다음 미팅은 흰 면 하나를 선으로 나눴습니다. 테두리 상자·색 아이콘 상자·반짝이 아이콘 목록을 모두 뺐습니다."],
      ["색은 뜻이 있을 때만", "파랑은 ‘다음 미팅’과 주 행동, 주황은 ‘오늘’·‘남음’, 초록은 ‘반영’. 출처(카톡·한글 파일)는 회색 글자로 내렸습니다."],
    ],
    node: <HomeMock />,
  },
  meeting: {
    title: "미팅 · 진행 중",
    summary: "페이즈 6 미팅 한 페이지(준비 → 미팅 → 기록 → 정리)의 ‘미팅’ 단계입니다. 빈 메모에 바로 받아 적고, 번호(7-1)가 자동으로 붙습니다. 떠 있는 녹음기만 유리입니다.",
    notes: [
      ["받아 적기가 먼저", "인터뷰 장면 ①: 미팅 중에는 타자로 받아 적는다. 메모 칸을 가장 넓게 두고, 정리는 끝난 뒤로 미뤘습니다."],
      ["번호로 부르기", "‘6-2번 말씀하신 거요’처럼 교수님과 같은 번호를 쓰도록 미팅 차수-순번을 자동으로 붙입니다."],
      ["유리는 녹음기 하나", "본문 위에 떠 있는 녹음기만 유리입니다. 진행 중 배지 하나에만 흐르는 빛을 씁니다."],
    ],
    node: <MeetingMock />,
  },
  writing: {
    title: "원고 · 고칠 것",
    summary: "페이즈 6 WRT-07. 원고 문장과 고칠 것을 같은 번호로 잇습니다. 글을 고르면 유리 버튼 묶음이 떠서 메모·고칠 것·형광펜을 바로 붙입니다.",
    notes: [
      ["번호 하나로 양쪽 연결", "본문의 ①과 오른쪽 ‘고칠 것 1’이 같은 항목입니다. 피드백 출처는 회색 배지 하나로 통일했습니다."],
      ["무엇 · 왜 · 다음", "항목은 제목(무엇) · 교수님 말(왜) · 원문 보기/고쳤어요(다음) 세 줄입니다. 지금 보는 항목만 행동을 펼칩니다."],
      ["도구 막대는 화면에 붙은 묶음", "서식 막대는 옅은 버튼 묶음, 글 선택 막대만 유리입니다."],
    ],
    node: <WritingMock />,
  },
  send: {
    title: "교수님께 보내기",
    summary: "페이즈 6 ‘보내기 한 곳’. 보낼 때 ‘지난번 말씀과 반영’ 첫 장이 함께 갑니다. 대화상자는 두꺼운 유리, 보내기는 결과가 버튼 위에 나타나는 실행 버튼입니다.",
    notes: [
      ["첫 장을 먼저 보여 줌", "인터뷰 장면 ②: 미팅 준비의 첫 장은 ‘지난번 말씀 → 이렇게 반영했어요’. 무엇이 같이 가는지 보내기 전에 확인합니다."],
      ["보낸 결과는 버튼에서", "‘보내는 중 → 보냈어요’가 버튼 안에서 바뀝니다. 토스트를 따로 띄우지 않습니다."],
      ["링크 복사는 보조", "메일이 주 행동(실행 버튼), 링크 복사는 글자 버튼입니다. 한 줄에 물방울 버튼은 하나만 둡니다."],
    ],
    node: <SendMock />,
  },
  professor: {
    title: "교수님 화면 · 링크로 열기",
    summary: "인터뷰 장면 ③: 교수님은 가입 없이 링크로 읽고 짧게 답하고 싶다. 되짚기 → 바뀐 곳 → 답 순서로만 구성했습니다. 메뉴·레일이 없습니다.",
    notes: [
      ["읽는 순서 그대로", "지난번 말씀과 반영 → 형광펜으로 표시한 바뀐 문장 → 아래 떠 있는 답 막대."],
      ["답은 두 가지", "‘네, 좋아요’ 한 번, 또는 문장에 메모. AI가 쓴 피드백은 두지 않습니다."],
      ["바뀌지 않은 곳은 접음", "2.4 이후처럼 지난번과 같은 부분은 한 줄로 접었습니다."],
    ],
    node: <ProfessorMock />,
  },
};

/** 1440px 시안을 창 너비에 맞게 줄여 보여 줍니다(글자·간격 비율 유지). */
function ScaledFrame({ children }: { children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = host.current;
    if (!el) return;
    const fit = () => setScale(Math.min(1, el.clientWidth / 1440));
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={host} className="dsx-frame-host">
      <div className="dsx-frame" style={{ zoom: scale }}>
        {children}
      </div>
    </div>
  );
}

function screenEntry(key: string): Entry {
  const s = SCREENS[key];
  return {
    route: `screens/${key}`,
    title: s.title.split(" · ")[0],
    wide: true,
    render: () => (
      <>
        <div className="dsx-screen-head">
          <div>
            <p className="dsx-eyebrow">화면 시안 · 페이즈 6 · 1440 × 900</p>
            <h1>{s.title}</h1>
            <p>{s.summary}</p>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <Badge tone="violet">시안 · 가상 데이터</Badge>
            <a className="ds-text-action" href={`#/frame/${key}`} target="_blank" rel="noreferrer">
              실제 크기로 보기
            </a>
          </div>
        </div>
        <ScaledFrame>{s.node}</ScaledFrame>
        <div className="dsx-notes">
          {s.notes.map(([title, text]) => (
            <div key={title} className="dsx-note">
              <strong>{title}</strong>
              <span>{text}</span>
            </div>
          ))}
        </div>
      </>
    ),
  };
}

const GROUPS: { title: string; entries: Entry[] }[] = (() => {
  const { IconographyPage } = import.meta.glob<typeof import("./pages/foundations")>(
    "./pages/foundations.tsx", { eager: true },
  )["./pages/foundations.tsx"];
  const { CalloutPage, ChipPage, SkeletonPage, ProgressCirclePage, NotificationBadgePage } =
    import.meta.glob<typeof import("./pages/components")>(
      "./pages/components.tsx", { eager: true },
    )["./pages/components.tsx"];
  return [
    { title: "시작", entries: [{ route: "overview", title: "개요", render: (go) => <OverviewPage go={go} /> }] },
    {
      title: "기초",
      entries: [
        { route: "foundations/color", title: "Color", render: () => <ColorPage /> },
        { route: "foundations/typography", title: "Typography", render: () => <TypographyPage /> },
        { route: "foundations/layout", title: "Spacing & Radius", render: () => <LayoutPage /> },
        { route: "foundations/elevation", title: "Elevation", render: () => <ElevationPage /> },
        { route: "foundations/material", title: "Material", tag: "new", render: () => <MaterialPage /> },
        { route: "foundations/motion", title: "Motion", tag: "renewed", render: () => <MotionPage /> },
        { route: "foundations/iconography", title: "Iconography", tag: "new", render: () => <IconographyPage /> },
      ],
    },
    {
      title: "컴포넌트",
      entries: [
        { route: "components/button", title: "Button", tag: "renewed", render: () => <ButtonPage /> },
        { route: "components/action-button", title: "Action Button", tag: "new", render: () => <ActionButtonPage /> },
        { route: "components/button-group", title: "Button Group", tag: "new", render: () => <ButtonGroupPage /> },
        { route: "components/chip", title: "Chip", tag: "new", render: () => <ChipPage /> },
        { route: "components/segmented", title: "Segmented Control", tag: "renewed", render: () => <SegmentedPage /> },
        { route: "components/tabs", title: "Tabs", render: () => <TabsPage /> },
        { route: "components/badge", title: "Badge", tag: "renewed", render: () => <BadgePage /> },
        { route: "components/notification-badge", title: "Notification Badge", tag: "new", render: () => <NotificationBadgePage /> },
        { route: "components/asset", title: "Asset", tag: "new", render: () => <AssetPage /> },
        { route: "components/surface", title: "Glass Surface", tag: "new", render: () => <SurfacePage /> },
        { route: "components/slide", title: "Slide to Confirm", tag: "renewed", render: () => <SlidePage /> },
        { route: "components/accordion", title: "Accordion", tag: "new", render: () => <AccordionPage /> },
        { route: "components/dialog", title: "Dialog", tag: "glass", render: () => <DialogPage /> },
        { route: "components/menu", title: "Menu", tag: "glass", render: () => <MenuPage /> },
        { route: "components/select", title: "Select", tag: "glass", render: () => <SelectPage /> },
        { route: "components/controls", title: "Checkbox & Switch", render: () => <ControlsPage /> },
        { route: "components/input", title: "Input & Field", render: () => <InputPage /> },
        { route: "components/tooltip", title: "Tooltip", render: () => <TooltipPage /> },
        { route: "components/callout", title: "Callout", tag: "new", render: () => <CalloutPage /> },
        { route: "components/feedback", title: "Empty & Toast", render: () => <FeedbackPage /> },
        { route: "components/skeleton", title: "Skeleton", tag: "new", render: () => <SkeletonPage /> },
        { route: "components/progress-circle", title: "Progress Circle", tag: "new", render: () => <ProgressCirclePage /> },
      ],
    },
    {
      title: "패턴",
      entries: [
        { route: "patterns/list", title: "Section & List row", tag: "new", render: () => <ListPatternPage /> },
        { route: "patterns/stepper", title: "Stepper", tag: "new", render: () => <StepperPatternPage /> },
        { route: "patterns/small", title: "Date · Meter · Kbd", tag: "new", render: () => <SmallPatternsPage /> },
      ],
    },
    {
      title: "화면 시안 · 페이즈 6",
      entries: ["home", "meeting", "writing", "send", "professor"].map(screenEntry),
    },
  ];
})();

const ALL = GROUPS.flatMap((g) => g.entries);

function readRoute() {
  const hash = window.location.hash.replace(/^#\/?/, "");
  return ALL.some((e) => e.route === hash) ? hash : "overview";
}

function readFrame() {
  const match = window.location.hash.match(/^#\/frame\/(\w+)/);
  return match && SCREENS[match[1]] ? match[1] : null;
}

export function DesignSystemApp() {
  const [frame, setFrame] = useState(readFrame);
  useEffect(() => {
    const onHash = () => setFrame(readFrame());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  if (frame) {
    return <div style={{ width: 1440, margin: "0 auto" }}>{SCREENS[frame].node}</div>;
  }
  return <Catalog />;
}

function Catalog() {
  const [route, setRoute] = useState(readRoute);
  const { resolvedTheme, setTheme } = useTheme();
  const [searching, setSearching] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearching(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    const onHash = () => setRoute(readRoute());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const go = (next: string) => {
    window.location.hash = `/${next}`;
    window.scrollTo({ top: 0 });
  };
  const entry = ALL.find((e) => e.route === route) ?? ALL[0];
  useEffect(() => {
    document.title = `${entry.title} · 패딩 디자인 시스템`;
  }, [entry]);
  const group = GROUPS.find((g) => g.entries.includes(entry)) ?? GROUPS[0];
  const isHome = entry.route === "overview";
  return (
    <div className="dsx-app" data-home={isHome || undefined}>
      <TopBar
        current={group.title}
        onTab={(g) => go(g.entries[0].route)}
        onHome={() => go("overview")}
        onSearch={() => setSearching(true)}
        dark={resolvedTheme === "dark"}
        onToggleTheme={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      />
      {searching ? <SearchDialog onClose={() => setSearching(false)} onPick={(r) => { setSearching(false); go(r); }} /> : null}
      {isHome ? (
        <main className="dsx-home-main">
          <PaddingHome go={go} />
          {entry.render(go)}
        </main>
      ) : (
      <div className="dsx-shell">
        <nav className="dsx-nav" aria-label={`${group.title} 문서`}>
          {[group].map((group) => (
            <div key={group.title} className="dsx-nav-group">
              <p>{group.title}</p>
              {group.entries.map((e) => (
                <a
                  key={e.route}
                  href={`#/${e.route}`}
                  aria-current={e.route === entry.route ? "page" : undefined}
                  onClick={(ev) => {
                    ev.preventDefault();
                    go(e.route);
                  }}
                >
                  {e.title}
                  {e.tag === "new" ? <Badge tone="blue">신규</Badge> : null}
                </a>
              ))}
            </div>
          ))}
        </nav>
        <main className="dsx-main" data-wide={entry.wide || undefined} key={entry.route}>
          {entry.render(go)}
        </main>
      </div>
      )}
    </div>
  );
}

/** 상단 구역 탭 이름(GROUPS 제목 → 탭 글자) */
const TAB_LABEL: Record<string, string> = { 시작: "시작하기" };
const tabLabel = (title: string) => TAB_LABEL[title] ?? title.replace(/\s*·.*$/, "");

/**
 * SEED 첫 화면처럼 맨 위에서는 평평한 막대, 스크롤하면 가운데 떠 있는 유리 알약으로 바뀝니다.
 */
function TopBar({
  current,
  onTab,
  onHome,
  onSearch,
  dark,
  onToggleTheme,
}: {
  current: string;
  onTab: (g: (typeof GROUPS)[number]) => void;
  onHome: () => void;
  onSearch: () => void;
  dark: boolean;
  onToggleTheme: () => void;
}) {
  const [floating, setFloating] = useState(false);
  useEffect(() => {
    const onScroll = () => setFloating(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <header className="dsx-topbar" data-floating={floating || undefined}>
      <div className="dsx-topbar-pill">
        <a className="dsx-brand" href="#/overview" aria-label="패딩 첫 화면" onClick={(e) => { e.preventDefault(); onHome(); }}>
          <PaddingMark />
          <span className="dsx-brand-title"><PaddingWordmark height={22} /></span>
        </a>
        <nav className="dsx-tabs" aria-label="구역">
          {GROUPS.map((g) => (
            <a
              key={g.title}
              href={`#/${g.entries[0].route}`}
              aria-current={g.title === current ? "page" : undefined}
              onClick={(e) => {
                e.preventDefault();
                onTab(g);
              }}
            >
              {tabLabel(g.title)}
            </a>
          ))}
        </nav>
        <div className="dsx-topbar-end">
          <button type="button" className="dsx-icon-btn" aria-label={dark ? "라이트 모드로" : "다크 모드로"} onClick={onToggleTheme}>
            <Icon name={dark ? "sun" : "moon"} size={18} />
          </button>
          <button type="button" className="dsx-icon-btn" aria-label="문서 찾기 (⌘K)" onClick={onSearch}>
            <Icon name="search" size={18} />
          </button>
          <a className="dsx-icon-btn" href="/" aria-label="마진 홈으로" title="마진 홈">
            <BrandMark />
          </a>
        </div>
      </div>
    </header>
  );
}

function SearchDialog({ onClose, onPick }: { onClose: () => void; onPick: (route: string) => void }) {
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const results = ALL.filter((e) => e.title.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 12);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    return () => prev?.focus();
  }, []);
  return (
    <div className="dsx-search-backdrop" onMouseDown={onClose}>
      <div
        className="dsx-search ds-glass"
        data-material="thick"
        role="dialog"
        aria-modal="true"
        aria-label="문서 찾기"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose();
          if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
          if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
          if (e.key === "Enter" && results[active]) onPick(results[active].route);
        }}
      >
        <label className="dsx-search-field">
          <Icon name="search" size={18} />
          <input
            autoFocus
            value={q}
            onChange={(e) => { setQ(e.target.value); setActive(0); }}
            placeholder="컴포넌트, 기초, 패턴 찾기"
            aria-label="찾을 문서"
          />
          <kbd className="ds-kbd">esc</kbd>
        </label>
        <ul role="listbox" aria-label="찾은 문서">
          {results.map((e, i) => (
            <li key={e.route} role="option" aria-selected={i === active}>
              <button type="button" onMouseEnter={() => setActive(i)} onClick={() => onPick(e.route)}>
                {e.title}
                <span>{tabLabel(GROUPS.find((g) => g.entries.includes(e))?.title ?? "")}</span>
              </button>
            </li>
          ))}
          {results.length === 0 ? <li className="dsx-search-empty">찾는 문서가 없어요.</li> : null}
        </ul>
      </div>
    </div>
  );
}
