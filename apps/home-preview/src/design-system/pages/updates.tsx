import { Badge } from "@/components/ui/badge";
import { DocPage, DocSection, RelatedDocs } from "../doc";

const RELEASES: {
  date: string;
  version: string;
  tag: string;
  title: string;
  items: string[];
}[] = [
  {
    date: "2026-12-25",
    version: "v2.1",
    tag: "앱과 같은 모양",
    title: "문서의 부품과 색을 지금 앱과 똑같이 맞춤",
    items: [
      "버튼, 입력 칸, 탭, 대화상자 견본이 앱에서 쓰는 색과 모양으로 보여요.",
      "색 표와 글자 대비를 앱의 지금 값으로 다시 쟀어요.",
      "마진이 하지 않는 일(메일 보내기, 교수님이 읽었는지 알려 주기)을 화면 시안에서 뺐어요.",
    ],
  },
  {
    date: "2026-12-02",
    version: "v2.0",
    tag: "재개편",
    title: "패딩 문서 사이트 개편 · pd 심볼 교체 · 파운데이션 전수 복원",
    items: [
      "로고와 파비콘을 바람개비 틀에서 대칭 `pd` 결합 캘리퍼 심볼로 전면 교체했어요.",
      "첫 화면에 소개 영상(`/brand/padding-intro.webm`·`.mp4`, 일시정지 토글, 동작 줄이기 대응)과 6단 인터랙션(수축 히어로 → 직접 조작하는 벤토 → 선언문·원칙 3개 비교 → 파운데이션 2줄 마키 → 커튼 푸터)을 적용했어요.",
      "문서 셸을 3열(구역 메뉴 · 본문 · 실시간 목차 스크롤스파이)로 개편하고 하단 이전·다음 카드, ⌘K 구역 필터 검색, 미리보기/코드 탭과 원클릭 복사를 더했어요.",
      "파운데이션 18종(개요·디자인 토큰·색·타이포그래피·아이콘·그림자·층위·유리 재질·그라디언트·레이아웃·그리드·간격·모서리·움직임·상태·피드백·보이스와 톤·글쓰기·포용적 디자인·국제화)을 Montage 원본 토큰과 패딩 시스템 규칙 기준으로 정리했어요.",
    ],
  },
  {
    date: "2026-12-02",
    version: "v1.2",
    tag: "부품·문구",
    title: "녹음 용어 통일 및 공용 부품 5종 확장",
    items: [
      "녹음 관련 용어를 ‘받아쓰기 · 받아쓴 글 · 원문 · AI 받아쓰기 · AI 다듬기 · 다시 받아쓰기 · 올리기’로 통일했어요.",
      "Callout, Chip/TagGroup, Skeleton, ProgressCircle, NotificationBadge 공용 부품을 패딩 카탈로그에 더했어요.",
    ],
  },
  {
    date: "2026-11-30",
    version: "v1.1",
    tag: "재질·시안",
    title: "유리 재질과 페이즈 6 화면 시안 5종",
    items: [
      "Montage 4.2.0 토큰 위에 떠 있는 층(대화상자·메뉴·선택 막대·상단 알약) 전용 유리 재질(`design/glass.css`)과 스프링 곡선을 정의했어요.",
      "홈·미팅·원고·교수님께 보내기·교수님 화면 5종 시안을 1440×900 기준 배율 미리보기로 연결했어요.",
    ],
  },
  {
    date: "2026-11-16",
    version: "v1.0",
    tag: "기준",
    title: "Wanted Montage 4.2.0 토큰 체계 및 마진 IA v2 정렬",
    items: [
      "단일 테마 제공자(ThemeProvider, 쿠키 `margin-theme`)와 Montage 시맨틱 색·타이포·간격 토큰 체계를 정착했어요.",
      "연구 도우미와 계정 메뉴에는 Kokonut UI 원본 도입 원칙을, 일반 화면에는 Montage 토큰 원칙을 구분해 적용했어요.",
    ],
  },
];

export function UpdatesPage({ go }: { go?: (route: string) => void }) {
  return (
    <DocPage
      eyebrow="업데이트"
      title="업데이트"
      description="패딩 디자인 시스템의 토큰, 컴포넌트, 아이콘, 문구 규칙이 바뀐 기록을 날짜순으로 남겨요."
    >
      {RELEASES.map((rel) => (
        <DocSection key={rel.version + rel.title} id={`sec-${rel.version.replace(".", "-")}`} title={`${rel.date} · ${rel.version}`}>
          <div className="dsx-update-card">
            <div className="dsx-update-head">
              <Badge tone="active">{rel.tag}</Badge>
              <h3>{rel.title}</h3>
            </div>
            <ul className="dsx-update-list">
              {rel.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </DocSection>
      ))}

      <DocSection id="sec-related" title="함께 보기">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/overview", title: "파운데이션 개요", description: "패딩의 5가지 원칙과 토큰 구조" },
            { route: "foundations/iconography", title: "아이콘 라이브러리", description: "@montage-ui/icon 361종과 line·fill 규칙" },
            { route: "foundations/writing", title: "글쓰기", description: "확정 용어표와 해요체 작성 기준" },
            { route: "screens/home", title: "화면 시안", description: "마진 주요 화면 5종 인터랙티브 시안" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}
