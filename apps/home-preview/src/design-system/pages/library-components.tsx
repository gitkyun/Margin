import { useId, useState } from "react";
import {
  Checkbox,
  ContentBadge,
  DatePicker,
  IconButton,
  Loading,
  ProgressIndicator,
  ProgressStepIndicator,
  ProgressStepIndicatorItem,
  PushBadge,
  RadioGroup,
  RadioGroupItem,
  SectionMessage,
  Slider,
  Switch,
  TimePicker,
  ToggleIcon,
} from "@montage-ui/core";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icons";
import { RollingNumber } from "@/components/RollingNumber";
import { VersionCompareSlider } from "@/components/VersionCompareSlider";
import { t } from "@/lib/i18n";
import { DocPage, DocSection, Preview, SpecTable, SubHead } from "../doc";
import { CatalogPreview } from "./catalog-entry";

const montageTitle = "Montage에서 그대로 쓰는 부품";
const montageDescription =
  "앱에서 쓰는 Montage 원본과 패딩에서 사용 방식을 정한 부품을 비교해요.";

const montageRules = [
  [
    "Checkbox",
    "할 일과 목록 필터에서 여러 항목을 선택해요.",
    "일부 위치에서는 패딩 체크 표시와 선택 영역을 붙여요.",
  ],
  [
    "Switch",
    "알림과 미팅 반복 설정을 즉시 켜고 꺼요.",
    "설정 화면에서 저장이 실패하면 이전 값으로 돌아가요.",
  ],
  [
    "RadioGroup · RadioGroupItem",
    "시작 안내, 회원 가입, 교수 응답에서 하나를 골라요.",
    "선택지 전체를 누를 수 있도록 라벨을 연결해요.",
  ],
  [
    "DatePicker · TimePicker",
    "기한과 미팅 일정을 입력해요.",
    "Date Field가 표시 형식과 저장 문자열을 맞춰요.",
  ],
  [
    "Slider · ToggleIcon",
    "녹음 재생 위치를 옮기고 재생·일시정지를 바꿔요.",
    "슬라이더 값은 재생 시각에 연결하고, 버튼에 현재 동작 이름을 붙여요.",
  ],
  [
    "ProgressIndicator",
    "파일 올리기, 준비물, 사용량의 진행률을 보여 줘요.",
    "화면에 맞춰 막대의 높이·너비를 조정하고 진행률 이름을 붙여요.",
  ],
  [
    "ProgressStepIndicator · ProgressStepIndicatorItem",
    "시작 안내가 몇 번째 질문인지 보여 줘요.",
    "이전·다음 동작과 질문 내용은 시작 안내 화면에서 관리해요.",
  ],
  [
    "SectionMessage",
    "본문에서 알아야 할 안내·주의·오류를 보여 줘요.",
    "Callout이 색상, 오류 읽기, 해결 동작을 정해요.",
  ],
  [
    "PushBadge · ContentBadge",
    "읽지 않은 알림과 항목의 상태를 표시해요.",
    "Notification Badge는 점·개수를, Badge는 상태마다 색과 문구를 정해요.",
  ],
  [
    "IconButton",
    "대화상자와 본문 안내를 닫거나 도구를 실행해요.",
    "아이콘만 쓰는 버튼에는 동작 이름을 붙여요.",
  ],
  [
    "Loading",
    "진행률을 알 수 없는 로딩에 사용해요.",
    "Spinner가 원형과 크기를 정하고 상태 문구는 사용하는 화면에서 제공해요.",
  ],
];

function MontageExamples() {
  const id = useId();
  const [date, setDate] = useState<Date | string | null | undefined>(
    new Date(2026, 11, 3, 14),
  );
  const [time, setTime] = useState<Date | string | null | undefined>(
    new Date(2026, 11, 3, 14),
  );
  const [playing, setPlaying] = useState(false);

  return (
    <>
      <SubHead>Checkbox · Switch · RadioGroup</SubHead>
      <label className="dsx-catalog-choice" htmlFor={id + "-checkbox"}>
        <Checkbox id={id + "-checkbox"} defaultChecked /> {t("완료")}
      </label>
      <label className="dsx-catalog-choice" htmlFor={id + "-switch"}>
        <Switch id={id + "-switch"} defaultChecked /> {t("알림")}
      </label>
      <RadioGroup
        name={id}
        defaultValue="first"
        orientation="vertical"
        aria-label={t("검토 결과")}
      >
        <label className="dsx-catalog-choice">
          <RadioGroupItem value="first" size="small" /> {t("수정 내용 확인")}
        </label>
        <label className="dsx-catalog-choice">
          <RadioGroupItem value="second" size="small" /> {t("추가 수정 필요")}
        </label>
      </RadioGroup>
      <SubHead>DatePicker · TimePicker</SubHead>
      <DatePicker
        value={date}
        onChange={setDate}
        aria-label={t("날짜")}
        width="100%"
      />
      <TimePicker
        value={time}
        onChange={setTime}
        aria-label={t("시각")}
        width="100%"
      />
      <SubHead>Slider · ToggleIcon</SubHead>
      <ToggleIcon
        active={playing}
        onActiveChange={setPlaying}
        aria-label={playing ? t("일시정지") : t("재생")}
      >
        <Icon name={playing ? "pause" : "play"} />
      </ToggleIcon>
      <Slider
        aria-label={t("재생 위치")}
        min={0}
        max={100}
        defaultValue={[35]}
      />
      <SubHead>ProgressIndicator · ProgressStepIndicator</SubHead>
      <ProgressIndicator
        aria-label={t("파일 업로드 진행률")}
        percent={60}
        sx={{ height: "var(--spacing-4)", borderRadius: "var(--radius-full)" }}
      />
      <ProgressStepIndicator value="2" aria-label={t("단계 이동")}>
        {["1", "2", "3"].map((value) => (
          <ProgressStepIndicatorItem key={value} value={value} />
        ))}
      </ProgressStepIndicator>
      <SubHead>SectionMessage</SubHead>
      <SectionMessage variant="info">{t("문서용 예시예요.")}</SectionMessage>
      <SubHead>PushBadge · ContentBadge · IconButton · Loading</SubHead>
      <div className="dsx-inline-row">
        <PushBadge variant="max-count" text={3} maxCount={99}>
          <IconButton aria-label={t("새 알림 {count}개", { count: 3 })}>
            <Icon name="bell" />
          </IconButton>
        </PushBadge>
        <ContentBadge>{t("검토 요청")}</ContentBadge>
        <span className="dsx-catalog-choice" role="status">
          <Loading
            variant="circular"
            size="var(--spacing-16)"
            aria-hidden="true"
          />
          {t("불러오는 중")}
        </span>
      </div>
    </>
  );
}

function MontagePage() {
  return (
    <DocPage
      eyebrow="Wanted Montage · 4.2.0"
      title={t(montageTitle)}
      description={t(montageDescription)}
    >
      <DocSection id="preview" title={t("미리보기")}>
        <CatalogPreview>
          <Preview minHeight={0} stack>
            <MontageExamples />
          </Preview>
        </CatalogPreview>
      </DocSection>
      <DocSection id="usage" title={t("사용 기준")}>
        <div className="dsx-catalog-rules">
          <SpecTable
            reflow
            head={[t("이름"), t("쓰는 곳"), t("패딩에서 정한 점")]}
            rows={montageRules.map(([name, usage, rule]) => [
              name,
              t(usage),
              t(rule),
            ])}
          />
        </div>
      </DocSection>
    </DocPage>
  );
}

const externalTitle = "외부 라이브러리";
const externalDescription =
  "앱을 구성하는 외부 라이브러리의 역할, 버전, 라이선스와 쓰는 화면이에요.";

const externalLibraries = [
  [
    "Tiptap",
    "3.32.2",
    "MIT",
    "서식·표·선택 영역을 관리하는 편집기",
    "원고 편집, 수정 제안, 이어쓰기",
  ],
  [
    "sonner",
    "2.0.8",
    "MIT",
    "잠깐 나타나는 실행 결과 알림",
    "작업 공간의 저장·오류·되돌리기",
  ],
  [
    "motion",
    "14.9.0",
    "MIT",
    "상태 전환, 끌기, 놓기 애니메이션",
    "연구 도우미, 목록 행, 시작 화면",
  ],
  ["@fullcalendar/react", "7.1.4", "MIT", "달력과 보기 전환", "연구 일정"],
  [
    "@xyflow/react",
    "12.12.1",
    "MIT",
    "노드와 연결선이 있는 그래프",
    "연구 로드맵",
  ],
  [
    "voice-glow",
    "0.3.0",
    "MIT",
    "마이크 입력의 음성 감지",
    "연구 도우미와 미팅 받아쓰기",
  ],
  [
    "react-compare-slider",
    "4.0.0",
    "MIT",
    "두 내용을 손잡이로 비교",
    "원고 버전 비교",
  ],
  [
    "cmdk",
    "1.1.1",
    "MIT",
    "키보드 검색과 항목 선택",
    "명령 팔레트, Compact Select",
  ],
  [
    "@number-flow/react",
    "0.6.2",
    "MIT",
    "자릿수가 바뀌는 숫자 표시",
    "진행률과 사용량 표시",
  ],
  [
    "react-dropzone",
    "20.2.0",
    "MIT",
    "파일 고르기와 끌어 놓기 연결",
    "원고·자료, 연구 도우미, PDF 등록",
  ],
  [
    "radix-ui",
    "1.8.1",
    "MIT",
    "팝업과 선택의 접근성 기반",
    "항목 동작 메뉴, 필터, 자료 보기",
  ],
  [
    "@base-ui/react",
    "1.9.0",
    "MIT",
    "탭·아코디언·접힘·펼침과 선택의 접근성 기반",
    "공통 부품과 모델·깊이 칩",
  ],
  [
    "lucide-react",
    "1.67.0",
    "ISC",
    "선형 아이콘",
    "Kokonut 부품의 입력·상태·메뉴",
  ],
  [
    "pdfjs-dist",
    "6.5.438",
    "Apache-2.0",
    "PDF 표시, 텍스트와 미리보기 추출",
    "PDF 자료 보기와 자료 목록",
  ],
  ["@react-pdf/renderer", "4.9.0", "MIT", "원고를 PDF로 생성", "원고 내려받기"],
  [
    "@formkit/auto-animate",
    "0.10.0",
    "MIT",
    "목록이 바뀔 때 이동 애니메이션",
    "할 일과 기록 목록",
  ],
  [
    "@floating-ui/react",
    "0.27.20",
    "MIT",
    "선택 영역 주변 떠 있는 도구 배치",
    "받아쓴 글 선택 도구",
  ],
  [
    "react-markdown",
    "10.1.0",
    "MIT",
    "마크다운을 화면에 표시",
    "연구 도우미 답변, PDF 번역",
  ],
  [
    "disarto-icons-react",
    "1.0.0",
    "MIT",
    "패딩 Icon이 쓰는 아이콘",
    "작업 공간과 문서 사이트의 메뉴·도구",
  ],
] as const;

function ExternalExamples() {
  const [value, setValue] = useState(60);
  return (
    <>
      <SubHead>sonner</SubHead>
      <Button
        variant="outline"
        onClick={() => toast.success(t("문서용 예시예요."))}
      >
        {t("알림 열기")}
      </Button>
      <SubHead>@number-flow/react</SubHead>
      <div className="dsx-inline-row">
        <RollingNumber value={value} />
        <Button
          variant="outline"
          size="sm"
          onClick={() => setValue((count) => count + 1)}
        >
          +1
        </Button>
      </div>
      <SubHead>react-compare-slider</SubHead>
      <VersionCompareSlider
        before={<p>{t("이전 버전")}</p>}
        after={<p>{t("수정 버전")}</p>}
      />
    </>
  );
}

function ExternalLibrariesPage() {
  return (
    <DocPage
      eyebrow={t("컴포넌트 · 출처")}
      title={t(externalTitle)}
      description={t(externalDescription)}
    >
      <CatalogPreview>
        <DocSection
          id="libraries"
          title={t("라이브러리 목록")}
          description={t(
            "버전과 라이선스는 프로젝트의 package-lock.json을 기준으로 확인했어요.",
          )}
        >
          <SpecTable
            reflow
            head={[
              t("이름"),
              t("버전"),
              t("라이선스"),
              t("용도"),
              t("쓰는 곳"),
            ]}
            rows={externalLibraries.map(
              ([name, version, license, purpose, screen]) => [
                <code>{name}</code>,
                version,
                license,
                t(purpose),
                t(screen),
              ],
            )}
          />
        </DocSection>
        <DocSection id="preview" title={t("미리보기")}>
          <Preview stack minHeight={0}>
            <ExternalExamples />
          </Preview>
        </DocSection>
      </CatalogPreview>
    </DocPage>
  );
}

export const libraryComponentEntries = [
  {
    route: "components/montage",
    title: t(montageTitle),
    description: t(montageDescription),
    keywords: [
      "@montage-ui/core",
      ...montageRules.flatMap(([name, usage]) => [name, usage]),
    ],
    render: () => <MontagePage />,
  },
  {
    route: "components/external-libraries",
    title: t(externalTitle),
    description: t(externalDescription),
    keywords: [
      "FullCalendar",
      "number-flow",
      "xyflow",
      "라이선스",
      ...externalLibraries.flatMap(([name, , , purpose]) => [name, purpose]),
    ],
    render: () => <ExternalLibrariesPage />,
  },
];
