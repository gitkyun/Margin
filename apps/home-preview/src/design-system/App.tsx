import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type Ref,
} from "react";
import {
  IconArrowLeft,
  IconArrowRight,
  IconMoon,
  IconSearch,
  IconSun,
} from "@montage-ui/icon";
import { BrandMark } from "@/components/brand/Brand";
import { Badge } from "@/components/ui/badge";
import { useTheme } from "@/lib/theme";
import { t } from "@/lib/i18n";
import { PaddingMark, PaddingWordmark } from "./PaddingMark";
import { PaddingHome } from "./home";
import {
  ColorPage,
  DesignTokensPage,
  ElevationPage,
  FeedbackFoundationPage,
  FoundationsOverviewPage,
  GradientPage,
  I18nPage,
  IconographyPage,
  InclusiveDesignPage,
  LayoutPage,
  MaterialPage,
  MotionPage,
  RadiusPage,
  SpacingPage,
  StatePage,
  TypographyPage,
  VoiceTonePage,
  WritingPage,
} from "./pages/foundations";
import {
  AccordionPage,
  ActionButtonPage,
  AssetPage,
  BadgePage,
  ButtonGroupPage,
  ButtonPage,
  CalloutPage,
  ChipPage,
  ControlsPage,
  DialogPage,
  FeedbackPage,
  InputPage,
  MenuPage,
  NotificationBadgePage,
  ProgressCirclePage,
  SegmentedPage,
  SelectPage,
  SkeletonPage,
  SlidePage,
  SurfacePage,
  TabsPage,
  TooltipPage,
} from "./pages/components";
import {
  CommandPalettePage,
  CommonPatternsPage,
  ListPatternPage,
  SmallPatternsPage,
  StepperPatternPage,
} from "./pages/patterns";
import {
  AssistantInputPage,
  FileUploadPatternPage,
  MeetingRecordPage,
  PdfViewPage,
  ProfessorSuggestionPage,
  ReviewCommentsPage,
  ReviewRequestPatternPage,
  VersionPatternPage,
} from "./pages/work-patterns";
import { paddingComponentEntries } from "./pages/padding-components";
import { kokonutComponentEntries } from "./pages/kokonut-components";
import { libraryComponentEntries } from "./pages/library-components";
import { UpdatesPage } from "./pages/updates";
import { CharacterPage } from "./pages/character";
import {
  HomeMock,
  MeetingMock,
  ProfessorMock,
  SendMock,
  WritingMock,
} from "./mockups/screens";
import "./catalog.css";

type GroupId = "start" | "foundations" | "components" | "patterns" | "screens" | "updates";

type Entry = {
  route: string;
  title: string;
  description: string;
  keywords: string[];
  tag?: "new" | "glass" | "renewed";
  wide?: boolean;
  render: (go: (r: string) => void) => ReactNode;
};

type Group = {
  id: GroupId;
  title: string;
  entries: Entry[];
  sections?: NavSection[];
};

type NavSection = { title: string; entries: Entry[] };

type Screen = {
  title: string;
  summary: string;
  keywords: string[];
  notes: [string, string][];
  node: ReactNode;
};

const SCREENS: Record<string, Screen> = {
  home: {
    title: "홈 · 다음 미팅 중심",
    summary:
      "페이즈 6 HOM-01. 연구 흐름 → 다음 미팅 → 할 일 순서와 지난번 말씀 되짚기, 보낸 것 현황을 한 화면에 담았어요.",
    keywords: ["홈", "대시보드", "다음 미팅", "할 일", "home"],
    notes: [
      ["가장 중요한 한 줄을 크게", "‘다음 미팅까지 2일’을 제목으로 두어 오늘 할 일을 바로 읽게 했어요."],
      ["카드 안 카드를 없앰", "다음 미팅은 흰 면 하나를 1px 선으로 나눴어요."],
      ["색은 뜻이 있을 때만", "주 행동과 추가 수정 필요는 파랑, 가까운 마감은 진한 글자, 지난 마감은 빨강으로 보여요."],
    ],
    node: <HomeMock />,
  },
  meeting: {
    title: "미팅 · 진행 중",
    summary:
      "미팅 한 페이지(준비 → 미팅 → 기록 → 정리)의 진행 중 단계예요. 빈 메모에 바로 받아 적고 떠 있는 녹음기만 유리로 둬요.",
    keywords: ["미팅", "녹음", "받아쓰기", "메모", "meeting"],
    notes: [
      ["받아 적기가 먼저", "미팅 중에는 메모 칸을 가장 넓게 두고 정리는 끝난 뒤로 미뤘어요."],
      ["번호로 부르기", "미팅 차수-순번(7-1)을 자동으로 붙여 교수님과 같은 번호로 불러요."],
      ["유리는 녹음기 하나", "본문 위에 떠 있는 녹음기만 유리 재질을 써요."],
    ],
    node: <MeetingMock />,
  },
  writing: {
    title: "원고 · 고칠 것",
    summary:
      "원고 문장과 고칠 것을 같은 번호로 이어 줘요. 글을 고르면 유리 버튼 묶음이 떠서 메모·고칠 것·형광펜을 바로 붙여요.",
    keywords: ["원고", "글쓰기", "형광펜", "고칠 것", "writing"],
    notes: [
      ["번호 하나로 양쪽 연결", "본문의 ①과 오른쪽 ‘고칠 것 1’이 같은 항목이에요."],
      ["무엇 · 왜 · 다음", "제목·교수님 말·행동 세 줄로 정리하고 선택한 항목만 펼쳐요."],
      ["선택 막대만 유리", "상단 서식 막대는 평면 묶음, 글 선택 막대만 유리예요."],
    ],
    node: <WritingMock />,
  },
  send: {
    title: "교수님께 보내기",
    summary:
      "보낼 때 ‘지난번 말씀과 반영’ 첫 장이 함께 가요. 대화상자는 두꺼운 유리, 보내기는 결과가 버튼 위에 나타나는 실행 버튼이에요.",
    keywords: ["검토 요청", "보내기", "링크", "send", "review"],
    notes: [
      ["첫 장을 먼저 보여 줌", "지난번 말씀 → 반영 내역을 보내기 전에 확인해요."],
      ["만든 결과는 버튼에서", "링크 만드는 중 → 링크를 만들었어요가 버튼 안에서 바로 바뀌어요."],
      ["링크로 전해요", "마진은 메일을 보내지 않아요. 만든 링크를 복사해 교수님께 직접 전해요."],
    ],
    node: <SendMock />,
  },
  professor: {
    title: "교수님 화면 · 링크로 열기",
    summary:
      "교수님은 링크를 열고 로그인하면 바로 읽고 짧게 답해요. 되짚기 → 바뀐 곳 → 답 순서로만 구성하고 메뉴·레일을 비웠어요.",
    keywords: ["교수", "검토 응답", "수정 내용 확인", "professor"],
    notes: [
      ["읽는 순서 그대로", "지난번 말씀과 반영 → 형광펜 문장 → 아래 떠 있는 답 막대."],
      ["답은 두 가지", "수정 내용 확인 또는 추가 수정 필요(이유 필수)."],
      ["바뀌지 않은 곳은 접음", "지난번과 같은 절은 한 줄로 접어 검토 피로를 줄여요."],
    ],
    node: <ProfessorMock />,
  },
};

/** 1440px 시안을 창 너비에 맞게 줄여 보여 줘요(글자·간격 비율 유지). */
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
      <div className="dsx-frame" style={{ "--dsx-frame-scale": scale } as CSSProperties}>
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
    description: s.summary,
    keywords: s.keywords,
    wide: true,
    render: () => (
      <>
        <div className="dsx-screen-head">
          <div>
            <p className="dsx-eyebrow">화면 시안 · 페이즈 6 · 1440 × 900</p>
            <h1>{s.title}</h1>
            <p>{s.summary}</p>
          </div>
          <div className="dsx-screen-actions">
            <Badge>시안 · 가상 데이터</Badge>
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

const PATTERN_SECTIONS: NavSection[] = [
  {
    title: t("공통 패턴"),
    entries: [
      { route: "patterns/list", title: "Section & List row", description: "제목·개수·모두 보기 머리와 선 하나로 나누는 목록 줄", keywords: ["목록", "리스트", "섹션", "list", "row"], tag: "new", render: () => <ListPatternPage /> },
      { route: "patterns/stepper", title: "Stepper", description: "연구 흐름 5단계와 미팅 진행 단계 표시", keywords: ["단계", "스텝", "연구 흐름", "stepper"], tag: "new", render: () => <StepperPatternPage /> },
      { route: "patterns/small", title: "Date · Meter · Kbd", description: "날짜 타일, 준비 비율 미터, 단축키 배지, 아바타", keywords: ["날짜", "단축키", "아바타", "date", "kbd", "avatar"], tag: "new", render: () => <SmallPatternsPage /> },
      { route: "patterns/common", title: t("빈 상태 · 피드백 · 폼"), description: t("빈 화면, 실행 결과, 입력 안내"), keywords: ["empty", "feedback", "form"], render: () => <CommonPatternsPage /> },
      { route: "patterns/command-palette", title: t("명령 팔레트"), description: t("작업 공간에서 화면과 기록 찾기"), keywords: ["command palette", "⌘K", "Ctrl+K"], render: () => <CommandPalettePage /> },
    ],
  },
  {
    title: t("마진 업무 패턴"),
    entries: [
      { route: "patterns/meeting-record", title: t("미팅 기록"), description: t("미팅 진행 단계와 녹음 파형"), keywords: ["meeting", "recording", "waveform"], render: () => <MeetingRecordPage /> },
      { route: "patterns/review-request", title: t("검토 요청"), description: t("설명과 파일을 보내고 항목별 결과 받기"), keywords: ["review", "검토 요청", "보내기"], render: () => <ReviewRequestPatternPage /> },
      { route: "patterns/file-upload", title: t("파일 올리기 흐름"), description: t("파일 선택, 올리기 진행 상태와 업로드 대기열"), keywords: ["upload", "queue", "업로드 큐"], render: () => <FileUploadPatternPage /> },
      { route: "patterns/pdf-view", title: t("PDF 보기"), description: t("PDF 도구와 쪽 이동"), keywords: ["PDF", "zoom"], render: () => <PdfViewPage /> },
      { route: "patterns/review-comments", title: t("검토 의견"), description: t("원문에 연결하는 댓글"), keywords: ["review", "comment", "원문 댓글"], render: () => <ReviewCommentsPage /> },
      { route: "patterns/professor-suggestion", title: t("교수 수정 제안 카드"), description: t("문장 단위 수정 제안의 설계 예시"), keywords: ["professor", "suggestion", "수정 제안"], render: () => <ProfessorSuggestionPage /> },
      { route: "patterns/version", title: t("원고 버전"), description: t("원고 버전 남기기, 비교와 복원"), keywords: ["version", "diff", "restore"], render: () => <VersionPatternPage /> },
      { route: "patterns/assistant-input", title: t("연구 도우미 입력창"), description: t("연구 도우미 질문 입력"), keywords: ["AI", "assistant", "composer"], render: () => <AssistantInputPage /> },
    ],
  },
];

const PADDING_COMPONENT_ENTRIES: Entry[] = [
  { route: "components/button", title: "Button", description: "기본·보조·유리·위험 행동 버튼과 크기·아이콘 규칙", keywords: ["버튼", "button", "cta"], tag: "renewed", render: () => <ButtonPage /> },
  { route: "components/action-button", title: "Action Button", description: "대기→진행→완료→오류 4상태 비동기 실행 버튼", keywords: ["실행 버튼", "비동기", "action"], tag: "new", render: () => <ActionButtonPage /> },
  { route: "components/button-group", title: "Button Group", description: "글 선택 막대와 PDF 도구 막대용 유리·평면 묶음", keywords: ["버튼 묶음", "툴바", "toolbar"], tag: "new", render: () => <ButtonGroupPage /> },
  { route: "components/chip", title: "Chip", description: "필터·선택 칩과 태그 그룹", keywords: ["칩", "필터", "태그", "chip", "tag"], tag: "new", render: () => <ChipPage /> },
  { route: "components/segmented", title: "Segmented Control", description: "슬라이딩 렌즈로 보기를 전환하는 세그먼트 컨트롤", keywords: ["세그먼트", "보기 전환", "segmented"], tag: "renewed", render: () => <SegmentedPage /> },
  { route: "components/tabs", title: "Tabs", description: "한 화면 안 하위 구역을 나누는 탭", keywords: ["탭", "tabs"], render: () => <TabsPage /> },
  { route: "components/badge", title: "Badge", description: "기한·완료·상태를 알리는 의미 배지", keywords: ["배지", "상태", "badge"], tag: "renewed", render: () => <BadgePage /> },
  { route: "components/notification-badge", title: "Notification Badge", description: "읽지 않은 알림 점과 숫자 배지", keywords: ["알림", "배지", "dot", "notification"], tag: "new", render: () => <NotificationBadgePage /> },
  { route: "components/asset", title: "Asset", description: "목록 앞 아이콘·파일을 감싸는 표준 에셋 틀", keywords: ["에셋", "아이콘 틀", "asset"], tag: "new", render: () => <AssetPage /> },
  { route: "components/surface", title: "Glass Surface", description: "떠 있는 층에 쓰는 thin·regular·thick 유리 틀", keywords: ["유리", "표면", "glass", "surface"], tag: "new", render: () => <SurfacePage /> },
  { route: "components/slide", title: "Slide to Confirm", description: "공유 중지·완전 삭제 등 되돌릴 수 없는 동작 확인 슬라이더", keywords: ["슬라이드", "확인", "삭제", "slide"], tag: "renewed", render: () => <SlidePage /> },
  { route: "components/accordion", title: "Accordion", description: "자주 묻는 질문과 부가 정보를 여닫는 접힘 목록", keywords: ["아코디언", "접기", "펼치기", "accordion"], tag: "new", render: () => <AccordionPage /> },
  { route: "components/dialog", title: "Dialog", description: "두꺼운 유리 대화상자와 확인 창", keywords: ["대화상자", "모달", "dialog", "modal"], tag: "glass", render: () => <DialogPage /> },
  { route: "components/menu", title: "Menu", description: "떠 있는 유리 드롭다운·더보기 메뉴", keywords: ["메뉴", "드롭다운", "menu", "dropdown"], tag: "glass", render: () => <MenuPage /> },
  { route: "components/select", title: "Select", description: "단일 선택 드롭다운과 좁은 패널 선택기", keywords: ["선택", "셀렉트", "초성 검색", "select"], tag: "glass", render: () => <SelectPage /> },
  { route: "components/controls", title: "Checkbox & Switch", description: "할 일 체크박스와 설정 켜기·끄기 스위치", keywords: ["체크박스", "스위치", "토글", "checkbox", "switch"], render: () => <ControlsPage /> },
  { route: "components/input", title: "Input & Field", description: "한 줄·여러 줄 입력칸과 라벨·오류 메시지", keywords: ["입력", "폼", "input", "textarea", "field"], render: () => <InputPage /> },
  { route: "components/tooltip", title: "Tooltip", description: "아이콘 버튼 설명과 단축키 힌트", keywords: ["툴팁", "힌트", "tooltip"], render: () => <TooltipPage /> },
  { route: "components/callout", title: "Callout", description: "안내·주의·오류 본문 배너와 해결 행동", keywords: ["안내문", "콜아웃", "경고", "callout", "banner"], tag: "new", render: () => <CalloutPage /> },
  { route: "components/feedback", title: "Empty & Toast", description: "빈 화면 안내와 실행 결과 토스트 알림", keywords: ["빈 화면", "토스트", "알림", "empty", "toast"], render: () => <FeedbackPage /> },
  { route: "components/skeleton", title: "Skeleton", description: "콘텐츠 로딩 자리 표시 스켈레톤", keywords: ["스켈레톤", "로딩", "skeleton"], tag: "new", render: () => <SkeletonPage /> },
  { route: "components/progress-circle", title: "Progress Circle", description: "파일 올리기 등 확정 진행률 원형 표시", keywords: ["진행률", "원형", "로딩", "progress"], tag: "new", render: () => <ProgressCirclePage /> },
];

const COMPONENT_SECTIONS: NavSection[] = [
  { title: t("패딩 공용 부품"), entries: [...PADDING_COMPONENT_ENTRIES, ...paddingComponentEntries] },
  { title: "AI", entries: kokonutComponentEntries },
  { title: t("라이브러리"), entries: libraryComponentEntries },
];

const GROUPS: Group[] = [
  {
    id: "start",
    title: "시작하기",
    entries: [
      {
        route: "overview",
        title: "패딩 시작하기",
        description: "소개 영상, 인터랙티브 부품 진열, 세 가지 디자인 원칙, 파운데이션 바로가기",
        keywords: ["홈", "소개", "시작", "패딩", "padding", "video", "bento"],
        render: (go) => <PaddingHome go={go} />,
      },
    ],
  },
  {
    id: "foundations",
    title: "파운데이션",
    entries: [
      {
        route: "foundations/overview",
        title: "개요",
        description: "패딩의 5가지 원칙, 토큰 출처, 18개 파운데이션 구성",
        keywords: ["개요", "원칙", "montage", "overview", "principles"],
        render: (go) => <FoundationsOverviewPage go={go} />,
      },
      {
        route: "foundations/tokens",
        title: "디자인 토큰",
        description: "원자·시맨틱 두 겹 구조, 패딩 추가 3묶음, 글자 단계와 실시간 계산 값",
        keywords: ["토큰", "디자인 토큰", "변수", "css", "theme", "tokens", "semantic", "atomic", "원자 토큰", "시맨틱 토큰", "글자 단계"],
        tag: "renewed",
        render: (go) => <DesignTokensPage go={go} />,
      },
      {
        route: "foundations/color",
        title: "색",
        description: "역할(시맨틱 162)과 팔레트(원자 332) 탭 · 라이트·다크 나란히 비교",
        keywords: ["색", "컬러", "시맨틱", "팔레트", "형광펜", "color", "palette", "semantic"],
        render: (go) => <ColorPage go={go} />,
      },
      {
        route: "foundations/typography",
        title: "타이포그래피",
        description: "Pretendard 19단계 크기·줄간격·굵기 변형과 마진 문장 예시",
        keywords: ["글꼴", "폰트", "타이포", "크기", "굵기", "pretendard", "typography", "font"],
        render: (go) => <TypographyPage go={go} />,
      },
      {
        route: "foundations/iconography",
        title: "아이콘",
        description: "@montage-ui/icon 361종 라이브러리와 line·fill·thick·color 사용 규칙",
        keywords: ["아이콘", "line", "fill", "thick", "color", "icon", "iconography", "361"],
        render: (go) => <IconographyPage go={go} />,
      },
      {
        route: "foundations/elevation",
        title: "그림자·층위",
        description: "Elevation 12단계(normal·drop·spread), Z-Index, 떠 있는 유리 층",
        keywords: ["그림자", "층위", "높이", "z-index", "유리", "elevation", "shadow", "glass"],
        render: (go) => <ElevationPage go={go} />,
      },
      {
        route: "foundations/material",
        title: "유리 재질",
        description: "얇음·보통·두꺼움 3단계 유리 토큰과 절제 규칙",
        keywords: ["유리", "재질", "blur", "material", "glass"],
        tag: "glass",
        render: (go) => <MaterialPage go={go} />,
      },
      {
        route: "foundations/gradient",
        title: "그라디언트",
        description: "연구 도우미(AI) 아이콘·shimmer 반짝임과 16-32px 끝 흐림 마스크 제한 기준",
        keywords: ["그라디언트", "shimmer", "반짝임", "뼈대", "스켈레톤", "마스크", "fade", "연구 도우미", "AI", "gradient"],
        tag: "new",
        render: (go) => <GradientPage go={go} />,
      },
      {
        route: "foundations/layout",
        title: "레이아웃·그리드",
        description: "대시보드형·콘텐츠형, 375·768·1200·1440 기준점, 하단 버튼 줄, Dimension 13단계",
        keywords: ["레이아웃", "그리드", "중단점", "너비 기준점", "대시보드형", "콘텐츠형", "오토레이아웃", "하단 버튼 줄", "사이드 창", "아이콘 레일", "반응형", "크기", "layout", "grid", "dimension", "breakpoint"],
        tag: "renewed",
        render: (go) => <LayoutPage go={go} />,
      },
      {
        route: "foundations/spacing",
        title: "간격",
        description: "0-80px 19단계 간격 눈금과 여백 리듬 기준",
        keywords: ["간격", "여백", "패딩", "spacing", "margin", "gap"],
        render: (go) => <SpacingPage go={go} />,
      },
      {
        route: "foundations/radius",
        title: "모서리",
        description: "0-full 12단계 모서리 곡률과 중첩 모서리 공식",
        keywords: ["모서리", "곡률", "둥글기", "radius", "border-radius"],
        render: (go) => <RadiusPage go={go} />,
      },
      {
        route: "foundations/motion",
        title: "움직임",
        description: "실시간 --motion-* 토큰, 스프링 곡선, 동작 줄이기 대응",
        keywords: ["움직임", "애니메이션", "모션", "스프링", "motion", "spring", "transition"],
        render: (go) => <MotionPage go={go} />,
      },
      {
        route: "foundations/state",
        title: "상태",
        description: "상호작용·옵션 8개 상태 비교 표(버튼·스위치·탭)와 불투명도 15단계",
        keywords: ["상태", "상호작용 상태", "옵션 상태", "기본", "마우스 올림", "호버", "누름", "키보드 초점", "포커스", "선택", "비활성", "불러오는 중", "오류", "불투명도", "state", "opacity", "hover", "pressed", "focus", "disabled", "loading", "error"],
        tag: "renewed",
        render: (go) => <StatePage go={go} />,
      },
      {
        route: "foundations/feedback",
        title: "피드백",
        description: "겹침 층 3강도 비교, 2px 축소 공식 계산기, 피드백 부품 고르기",
        keywords: ["피드백", "누름", "축소", "2px", "겹침 층", "WithInteraction", "유리 부풂", "토스트", "확인창", "안내문", "입력 오류", "밀어서 확인", "알림 배지", "feedback", "press", "scale"],
        tag: "new",
        render: (go) => <FeedbackFoundationPage go={go} />,
      },
      {
        route: "foundations/voice-tone",
        title: "보이스와 톤",
        description: "차분한 조교 보이스, 3가지 원칙, 상황별 톤 7가지 기준",
        keywords: ["보이스", "톤", "보이스와 톤", "조교", "차분하게", "정확하게", "짧고 쉽게", "문구", "voice", "tone"],
        tag: "new",
        render: (go) => <VoiceTonePage go={go} />,
      },
      {
        route: "foundations/character",
        title: "캐릭터",
        description: "연구 도우미 마진이: 성격, 표정 6가지, 색 5가지, 움직임 원칙과 쓰지 않는 자리",
        keywords: ["캐릭터", "마진이", "마스코트", "도우미", "표정", "색 바꾸기", "회전", "character", "mascot", "majini"],
        tag: "new",
        render: (go) => <CharacterPage go={go} />,
      },
      {
        route: "foundations/writing",
        title: "글쓰기",
        description: "단어·문장·말투·상태 구분·문장부호·요소별 작성 규칙과 부품 미리보기",
        keywords: ["글쓰기", "문구", "라이팅", "해요체", "범위 표기", "붙임표", "용어", "받아쓰기", "받아쓴 글", "AI 다듬기", "올리기", "잡초 뽑기", "빈 화면", "확인창", "오류", "writing", "ux writing"],
        tag: "renewed",
        render: (go) => <WritingPage go={go} />,
      },
      {
        route: "foundations/inclusive-design",
        title: "포용적 디자인",
        description: "4.5:1 대비, 32·40px 누름 영역, 대체 조작, 키보드·스크린리더·동작 줄이기 11가지 기준",
        keywords: ["포용적 디자인", "접근성", "대비", "WCAG", "4.5:1", "3:1", "누름 영역", "키보드", "초점", "포커스", "스크린리더", "대체 텍스트", "동작 줄이기", "투명도 줄이기", "자동 재생", "a11y", "accessibility", "inclusive"],
        tag: "renewed",
        render: (go) => <InclusiveDesignPage go={go} />,
      },
      {
        route: "foundations/i18n",
        title: "국제화",
        description: "한국어·일본어 대응, 24시간제 날짜·상대 시각, 1.5-2.5배 글자 늘어남 기준",
        keywords: ["국제화", "다국어", "한국어", "일본어", "번역", "글자 늘어남", "날짜", "시각", "상대 시각", "범위 표기", "글꼴", "Pretendard JP", "i18n", "localization"],
        tag: "new",
        render: (go) => <I18nPage go={go} />,
      },
    ],
  },
  {
    id: "components",
    title: "컴포넌트",
    entries: COMPONENT_SECTIONS.flatMap(({ entries }) => entries),
    sections: COMPONENT_SECTIONS,
  },
  {
    id: "patterns",
    title: "패턴",
    entries: PATTERN_SECTIONS.flatMap(({ entries }) => entries),
    sections: PATTERN_SECTIONS,
  },
  {
    id: "screens",
    title: "화면 시안",
    entries: ["home", "meeting", "writing", "send", "professor"].map(screenEntry),
  },
  {
    id: "updates",
    title: "업데이트",
    entries: [
      {
        route: "updates",
        title: "업데이트",
        description: "패딩 디자인 시스템 버전별 변경 기록과 용어·토큰 개편 내역",
        keywords: ["업데이트", "변경 내역", "changelog", "release", "버전"],
        render: (go) => <UpdatesPage go={go} />,
      },
    ],
  },
];

const ALL = GROUPS.flatMap((g) => g.entries);
const DOC_ORDER = GROUPS.filter((g) => g.id !== "start").flatMap((g) => g.entries);

const GROUP_BY_ROUTE = new Map<string, Group>();
for (const g of GROUPS) {
  for (const e of g.entries) {
    GROUP_BY_ROUTE.set(e.route, g);
  }
}

const LEGACY_ROUTES: Record<string, string> = {
  "foundations/accessibility": "foundations/inclusive-design",
};

function resolveRouteFromHash() {
  const hash = window.location.hash.replace(/^#\/?/, "");
  const mapped = LEGACY_ROUTES[hash];
  if (mapped && ALL.some((e) => e.route === mapped)) {
    return { route: mapped, redirected: true };
  }
  return {
    route: ALL.some((e) => e.route === hash) ? hash : "overview",
    redirected: false,
  };
}

function readRoute() {
  const resolved = resolveRouteFromHash();
  if (resolved.redirected) {
    window.history.replaceState(null, "", `#/${resolved.route}`);
  }
  return resolved.route;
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
    return <div className="dsx-frame-standalone">{SCREENS[frame].node}</div>;
  }
  return <Catalog />;
}

interface TocItem {
  id: string;
  title: string;
}

function TableOfContents({ route }: { route: string }) {
  const [items, setItems] = useState<TocItem[]>([]);
  const [activeId, setActiveId] = useState<string>("");

  useEffect(() => {
    const collect = () => {
      const nodes = Array.from(
        document.querySelectorAll<HTMLElement>(".dsx-main section.dsx-section[id]"),
      );
      const next = nodes.map((el) => ({
        id: el.id,
        title:
          el.dataset.tocTitle ||
          el.querySelector("h2")?.textContent?.trim() ||
          el.id,
      }));
      setItems(next);
      if (next.length > 0) setActiveId(next[0].id);
    };

    const raf = window.requestAnimationFrame(collect);
    return () => window.cancelAnimationFrame(raf);
  }, [route]);

  useEffect(() => {
    if (items.length === 0) return;

    const updateActive = () => {
      const offset = 128;
      let current = items[0].id;
      for (const item of items) {
        const el = document.getElementById(item.id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= offset) {
          current = item.id;
        }
      }
      setActiveId(current);
    };

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(
        () => updateActive(),
        { rootMargin: "-96px 0px -65% 0px", threshold: [0, 1] },
      );
      for (const item of items) {
        const el = document.getElementById(item.id);
        if (el) io.observe(el);
      }
    }

    window.addEventListener("scroll", updateActive, { passive: true });
    updateActive();
    return () => {
      io?.disconnect();
      window.removeEventListener("scroll", updateActive);
    };
  }, [items]);

  if (items.length === 0) return null;

  return (
    <aside className="dsx-toc" aria-label="이 문서의 목차">
      <p className="dsx-toc-title">이 페이지 목차</p>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              aria-current={activeId === item.id ? "location" : undefined}
              onClick={(e) => {
                e.preventDefault();
                const target = document.getElementById(item.id);
                if (target) {
                  target.scrollIntoView({ behavior: "smooth", block: "start" });
                  setActiveId(item.id);
                }
              }}
            >
              {item.title}
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}

function Catalog() {
  const [route, setRoute] = useState(readRoute);
  const { resolvedTheme, setTheme } = useTheme();
  const [searching, setSearching] = useState(false);
  const navRef = useRef<HTMLElement>(null);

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
    const onHash = () => {
      setRoute(readRoute());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const go = (next: string) => {
    window.location.hash = `/${next}`;
    setRoute(next);
    window.scrollTo({ top: 0 });
  };

  const entry = ALL.find((e) => e.route === route) ?? ALL[0];
  useEffect(() => {
    document.title = `${entry.title} · 패딩 디자인 시스템`;
  }, [entry]);

  const group = GROUP_BY_ROUTE.get(entry.route) ?? GROUPS[0];
  const isHome = entry.route === "overview";
  useEffect(() => {
    const nav = navRef.current;
    const current = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !current) return;
    if (nav.scrollWidth > nav.clientWidth) {
      const left = current.getBoundingClientRect().left - nav.getBoundingClientRect().left;
      nav.scrollLeft += left - (nav.clientWidth - current.offsetWidth) / 2;
    } else {
      const top = current.getBoundingClientRect().top - nav.getBoundingClientRect().top;
      if (top < 0 || top + current.offsetHeight > nav.clientHeight) {
        nav.scrollTop += top - (nav.clientHeight - current.offsetHeight) / 2;
      }
    }
  }, [entry.route]);
  const docIndex = DOC_ORDER.findIndex((e) => e.route === entry.route);
  const prevEntry = docIndex > 0 ? DOC_ORDER[docIndex - 1] : null;
  const nextEntry = docIndex >= 0 && docIndex < DOC_ORDER.length - 1 ? DOC_ORDER[docIndex + 1] : null;

  return (
    <div className="dsx-app" data-home={isHome || undefined}>
      <TopBar
        current={group.id}
        isHome={isHome}
        onTab={(g) => go(g.entries[0].route)}
        onHome={() => go("overview")}
        onGo={go}
        onSearch={() => setSearching(true)}
        dark={resolvedTheme === "dark"}
        onToggleTheme={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      />

      {searching ? (
        <SearchDialog
          onClose={() => setSearching(false)}
          onPick={(r) => {
            setSearching(false);
            go(r);
          }}
        />
      ) : null}

      {isHome ? (
        <main className="dsx-home-main">
          <PaddingHome go={go} />
        </main>
      ) : (
        <div className="dsx-shell" data-wide={entry.wide || undefined}>
          <nav ref={navRef} className="dsx-nav" data-group={group.id} aria-label={`${group.title} 문서`}>
            {(group.sections ?? [group]).map((section) => (
              <div className="dsx-nav-group" key={section.title}>
                <p>{section.title}</p>
                {section.entries.map((e) => (
                  <a
                    key={e.route}
                    href={`#/${e.route}`}
                    aria-current={e.route === entry.route ? "page" : undefined}
                    onClick={(ev) => {
                      ev.preventDefault();
                      go(e.route);
                    }}
                  >
                    <span>{e.title}</span>
                    {e.tag === "new" ? <Badge tone="active">신규</Badge> : null}
                    {e.tag === "renewed" ? <Badge tone="positive">개편</Badge> : null}
                  </a>
                ))}
              </div>
            ))}
          </nav>

          <main className="dsx-main" data-wide={entry.wide || undefined} key={entry.route}>
            {entry.render(go)}

            {prevEntry || nextEntry ? (
              <nav className="dsx-pager" aria-label="이전·다음 문서">
                {prevEntry ? (
                  <a
                    className="dsx-pager-card"
                    href={`#/${prevEntry.route}`}
                    onClick={(ev) => {
                      ev.preventDefault();
                      go(prevEntry.route);
                    }}
                  >
                    <span className="dsx-pager-dir">
                      <IconArrowLeft width={14} height={14} aria-hidden="true" />
                      이전 · {GROUP_BY_ROUTE.get(prevEntry.route)?.title}
                    </span>
                    <strong>{prevEntry.title}</strong>
                  </a>
                ) : (
                  <span />
                )}
                {nextEntry ? (
                  <a
                    className="dsx-pager-card is-next"
                    href={`#/${nextEntry.route}`}
                    onClick={(ev) => {
                      ev.preventDefault();
                      go(nextEntry.route);
                    }}
                  >
                    <span className="dsx-pager-dir">
                      다음 · {GROUP_BY_ROUTE.get(nextEntry.route)?.title}
                      <IconArrowRight width={14} height={14} aria-hidden="true" />
                    </span>
                    <strong>{nextEntry.title}</strong>
                  </a>
                ) : (
                  <span />
                )}
              </nav>
            ) : null}
          </main>

          {!entry.wide ? <TableOfContents route={entry.route} /> : null}
        </div>
      )}
    </div>
  );
}

/**
 * 상단 내비게이션(76px):
 * 최상단 7-트랙 그리드(0fr auto 1fr auto 1fr auto 0fr) → 스크롤 시 가운데 유리 알약(1fr auto 0fr auto 0fr auto 1fr) 수축.
 * 어두운 구간([data-topbar-tone="dark"]) 위를 지날 때 전경색을 밝게 자동 전환해요.
 */
function TopBar({
  current,
  isHome,
  onTab,
  onHome,
  onGo,
  onSearch,
  dark,
  onToggleTheme,
}: {
  current: GroupId;
  isHome: boolean;
  onTab: (g: Group) => void;
  onHome: () => void;
  onGo: (route: string) => void;
  onSearch: () => void;
  dark: boolean;
  onToggleTheme: () => void;
}) {
  const [floating, setFloating] = useState(false);
  const [surfaceTone, setSurfaceTone] = useState<"auto" | "dark" | "light">("auto");
  // 구역 미리보기: 데스크톱에서 구역 이름에 마우스를 올리거나 ↓ 키를 누르면 열려요.
  const [menu, setMenu] = useState<GroupId | null>(null);
  const closeTimer = useRef(0);
  const tabsRef = useRef<HTMLElement>(null);
  const megaRef = useRef<HTMLDivElement>(null);
  const canPreview = () =>
    typeof window.matchMedia === "function" &&
    window.matchMedia("(min-width: 992px)").matches;
  const openMenu = (id: GroupId) => {
    window.clearTimeout(closeTimer.current);
    if (canPreview()) setMenu(id);
  };
  const scheduleClose = () => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setMenu(null), 160);
  };
  useEffect(() => () => window.clearTimeout(closeTimer.current), []);
  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const tab = tabsRef.current?.querySelector<HTMLElement>(`[data-group="${menu}"]`);
      setMenu(null);
      tab?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menu]);

  useEffect(() => {
    let raf = 0;
    const sync = () => {
      raf = 0;
      setFloating(window.scrollY > 24);
      if (!isHome) {
        setSurfaceTone("auto");
        return;
      }
      const probeY = 38;
      const tonedSections = Array.from(
        document.querySelectorAll<HTMLElement>("[data-topbar-tone]"),
      );
      let nextTone: "auto" | "dark" | "light" = "auto";
      for (const el of tonedSections) {
        const rect = el.getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom > probeY) {
          const t = el.dataset.topbarTone;
          if (t === "dark" || t === "light") nextTone = t;
          break;
        }
      }
      setSurfaceTone(nextTone);
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(sync);
    };
    sync();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    // 영상 구역이 줄어들며 색 표시를 바꾸면 스크롤이 멈춰 있어도 바로 다시 읽어요.
    window.addEventListener("dsx-topbar-sync", onScroll);
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("dsx-topbar-sync", onScroll);
    };
  }, [isHome]);

  const menuGroup = menu ? GROUPS.find((g) => g.id === menu) ?? null : null;

  return (
    <header
      className="dsx-topbar"
      data-floating={floating || undefined}
      data-home={isHome || undefined}
      data-over-dark={surfaceTone === "dark" || undefined}
      data-over-light={surfaceTone === "light" || undefined}
      data-menu-open={menuGroup ? true : undefined}
    >
      <div className="dsx-topbar-track">
        <span className="dsx-topbar-pill-bg" aria-hidden="true" />
        <a
          className="dsx-brand"
          href="#/overview"
          aria-label="패딩 첫 화면"
          onClick={(e) => {
            e.preventDefault();
            onHome();
          }}
        >
          <PaddingMark size={26} />
          <span className="dsx-brand-title">
            <PaddingWordmark height={20} />
          </span>
        </a>

        <nav ref={tabsRef} className="dsx-tabs" aria-label="구역">
          {GROUPS.map((g) => (
            <a
              key={g.id}
              href={`#/${g.entries[0].route}`}
              data-group={g.id}
              aria-current={g.id === current ? "page" : undefined}
              aria-haspopup="true"
              aria-expanded={menu === g.id}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") openMenu(g.id);
              }}
              onPointerLeave={scheduleClose}
              onKeyDown={(e) => {
                if (e.key !== "ArrowDown") return;
                e.preventDefault();
                openMenu(g.id);
                window.requestAnimationFrame(() =>
                  megaRef.current?.querySelector<HTMLElement>(".dsx-mega-list a")?.focus(),
                );
              }}
              onClick={(e) => {
                e.preventDefault();
                setMenu(null);
                onTab(g);
              }}
            >
              {g.title}
            </a>
          ))}
        </nav>

        <div className="dsx-topbar-end">
          <button
            type="button"
            className="dsx-icon-btn"
            aria-label={dark ? "라이트 모드로" : "다크 모드로"}
            onClick={onToggleTheme}
          >
            {dark ? (
              <IconSun width={18} height={18} aria-hidden="true" />
            ) : (
              <IconMoon width={18} height={18} aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            className="dsx-icon-btn"
            aria-label="문서 찾기 (⌘K)"
            onClick={onSearch}
          >
            <IconSearch width={18} height={18} aria-hidden="true" />
          </button>
          <a className="dsx-icon-btn" href="/" aria-label="마진 홈으로" title="마진 홈">
            <BrandMark />
          </a>
        </div>
      </div>
      {menuGroup ? (
        <MegaPreview
          key={menuGroup.id}
          ref={megaRef}
          group={menuGroup}
          onEnter={() => window.clearTimeout(closeTimer.current)}
          onLeave={scheduleClose}
          onBlurOut={() => setMenu(null)}
          onPick={(route) => {
            setMenu(null);
            onGo(route);
          }}
        />
      ) : null}
    </header>
  );
}

/**
 * 구역 미리보기 패널: 왼쪽은 그 구역의 문서 목록, 오른쪽은 고른 문서의 실제 화면을 줄여 보여 줘요.
 * 미리보기는 실제 문서 부품을 그대로 그리되 누르거나 초점이 가지 않게(inert) 막아요.
 * 시작하기는 첫 화면 전체(영상·스크롤 연출)를 다시 그리지 않고 영상 첫 장면으로 대신해요.
 */
function MegaPreview({
  ref,
  group,
  onEnter,
  onLeave,
  onBlurOut,
  onPick,
}: {
  ref: Ref<HTMLDivElement>;
  group: Group;
  onEnter: () => void;
  onLeave: () => void;
  onBlurOut: () => void;
  onPick: (route: string) => void;
}) {
  const sections = group.sections ?? [{ title: group.title, entries: group.entries }];
  const [previewRoute, setPreviewRoute] = useState(group.entries[0].route);
  const hoverTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(hoverTimer.current), []);
  const entry = group.entries.find((e) => e.route === previewRoute) ?? group.entries[0];
  const showSoon = (route: string) => {
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => setPreviewRoute(route), 70);
  };

  return (
    <div
      ref={ref}
      className="dsx-mega"
      data-group={group.id}
      data-count={group.entries.length}
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) onBlurOut();
      }}
    >
      <nav className="dsx-mega-list" aria-label={`${group.title} 문서 미리보기`}>
        <p className="dsx-mega-eyebrow">
          {group.title} · 문서 {group.entries.length}개
        </p>
        {sections.map((section) => (
          <div className="dsx-mega-section" key={section.title}>
            {group.sections ? <p className="dsx-mega-section-title">{section.title}</p> : null}
            <ul>
              {section.entries.map((e) => (
                <li key={e.route}>
                  <a
                    href={`#/${e.route}`}
                    data-active={e.route === entry.route || undefined}
                    onPointerEnter={() => showSoon(e.route)}
                    onFocus={() => setPreviewRoute(e.route)}
                    onClick={(ev) => {
                      ev.preventDefault();
                      onPick(e.route);
                    }}
                  >
                    {e.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="dsx-mega-preview">
        <div className="dsx-mega-stage" inert aria-hidden="true">
          {group.id === "start" ? (
            <img className="dsx-mega-poster" src="/brand/padding-intro-poster.jpg" alt="" />
          ) : (
            <div className="dsx-mega-doc" data-wide={entry.wide || undefined} key={entry.route}>
              {entry.render(() => {})}
            </div>
          )}
        </div>
        <div className="dsx-mega-caption">
          <div>
            <strong>{entry.title}</strong>
            <span>{entry.description}</span>
          </div>
          <a
            className="dsx-mega-open"
            href={`#/${entry.route}`}
            onClick={(ev) => {
              ev.preventDefault();
              onPick(entry.route);
            }}
          >
            문서 열기
            <IconArrowRight width={14} height={14} aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );
}

type SearchFilter = "all" | "foundations" | "components" | "patterns" | "screens";

const SEARCH_FILTERS: { id: SearchFilter; label: string }[] = [
  { id: "all", label: "전체" },
  { id: "foundations", label: "파운데이션" },
  { id: "components", label: "컴포넌트" },
  { id: "patterns", label: "패턴" },
  { id: "screens", label: "화면 시안" },
];

function SearchDialog({
  onClose,
  onPick,
}: {
  onClose: () => void;
  onPick: (route: string) => void;
}) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<SearchFilter>("all");
  const [active, setActive] = useState(0);

  const results = useMemo(() => {
    const query = q.trim().toLowerCase();
    return ALL.filter((entry) => {
      const grp = GROUP_BY_ROUTE.get(entry.route);
      if (filter !== "all" && grp?.id !== filter) return false;
      if (!query) return true;
      return (
        entry.title.toLowerCase().includes(query) ||
        entry.description.toLowerCase().includes(query) ||
        entry.route.toLowerCase().includes(query) ||
        entry.keywords.some((k) => k.toLowerCase().includes(query))
      );
    }).slice(0, 16);
  }, [q, filter]);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    return () => prev?.focus();
  }, []);

  useEffect(() => {
    setActive(0);
  }, [q, filter]);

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
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Escape") onClose();
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, Math.max(0, results.length - 1)));
          }
          if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
          }
          if (e.key === "Enter" && results[active]) {
            e.preventDefault();
            onPick(results[active].route);
          }
        }}
      >
        <label className="dsx-search-field">
          <IconSearch width={18} height={18} aria-hidden="true" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="토큰, 피드백, 글쓰기, 대비, 컴포넌트 키워드 찾기"
            aria-label="찾을 문서"
          />
          <kbd className="ds-kbd">esc</kbd>
        </label>

        <div className="dsx-search-filters" role="tablist" aria-label="검색 구역 필터">
          {SEARCH_FILTERS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              className="dsx-search-filter"
              onClick={() => setFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <ul role="listbox" aria-label="찾은 문서">
          {results.map((e, i) => {
            const grp = GROUP_BY_ROUTE.get(e.route);
            return (
              <li key={e.route} role="option" aria-selected={i === active}>
                <button
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onClick={() => onPick(e.route)}
                >
                  <span className="dsx-search-item-main">
                    <strong>{e.title}</strong>
                    <small>{e.description}</small>
                  </span>
                  <span className="dsx-search-item-group">{grp?.title ?? ""}</span>
                </button>
              </li>
            );
          })}
          {results.length === 0 ? (
            <li className="dsx-search-empty">찾는 문서가 없어요.</li>
          ) : null}
        </ul>
      </div>
    </div>
  );
}
