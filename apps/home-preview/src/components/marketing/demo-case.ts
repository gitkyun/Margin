import { t } from "@/lib/i18n";

/**
 * 소개 화면 체험의 가상 연구 사례 '선행연구 비교 기준'(소개페이지 개편 설계안 5-A).
 * 홈 체험·수정 근거·교수 검토·기능 상세가 모두 이 한 파일의 내용을 씁니다.
 * 날짜·시각·문장은 데모용 가상 데이터이며 실제 AI 결과가 아닙니다.
 */
export const DEMO_SOURCE = t("12월 2일 미팅 · 02:14");
export const DEMO_FEEDBACK = t("비교 기준을 더 분명히 해볼까요?");
export const DEMO_FILE = t("연구계획서_v2.pdf");

export interface DemoLine {
  time: string;
  speaker: string;
  text: string;
  /** 고른 피드백이 나온 발화 */
  source?: boolean;
}

export const DEMO_TRANSCRIPT: readonly DemoLine[] = [
  {
    time: "01:52",
    speaker: t("학생"),
    text: t("선행연구는 다섯 편 정도 정리해 봤어요. 몇 편이 적당할지 궁금해요."),
  },
  {
    time: "02:14",
    speaker: t("교수"),
    text: t(
      "목록은 좋아요. 비교 기준을 더 분명히 해볼까요? 연구 목적, 자료 수집, 분석 관점으로 나눠 보면 좋겠어요.",
    ),
    source: true,
  },
  {
    time: "02:41",
    speaker: t("교수"),
    text: t("다음 미팅에는 그 기준을 고른 이유도 같이 설명해 주세요."),
  },
];

export const DEMO_ITEMS = [
  { kind: "feedback", icon: "feedback", label: t("피드백"), text: DEMO_FEEDBACK, time: "02:14" },
  { kind: "decision", icon: "decision", label: t("결정 사항"), text: t("다음 미팅 전에 비교표 초안 공유"), time: "02:41" },
  { kind: "question", icon: "help", label: t("질문"), text: t("선행연구는 몇 편이 적당할까요?"), time: "01:52" },
] as const;

export type DemoMethodId = "table" | "narrative";

export interface DemoMethod {
  id: DemoMethodId;
  name: string;
  summary: string;
  assumption: string;
  steps: readonly string[];
  task: string;
  before: string;
  after: string;
  reason: string;
  note: string;
}

const BEFORE = t("선행연구를 비교해 보았다. 기존 연구와 본 연구는 차이가 있다.");

export const DEMO_METHODS: readonly DemoMethod[] = [
  {
    id: "table",
    name: t("비교표의 기준부터 정리하기"),
    summary: t("연구 목적, 자료 수집 방법, 분석 관점에 따라 선행연구를 비교하는 표를 만들어요."),
    assumption: t("세 기준이 내 연구 질문과 바로 이어진다고 가정해요. 고른 이유는 다음 미팅에서 확인받아요."),
    steps: [
      t("선행연구 5편을 세 기준으로 표에 정리"),
      t("기준을 고른 이유를 두 문장으로 쓰기"),
    ],
    task: t("선행연구의 비교 기준 정리"),
    before: BEFORE,
    after: t(
      "선행연구 5편을 연구 목적, 자료 수집 방법, 분석 관점의 세 기준으로 비교하였다.\n기존 연구는 주로 설문으로 사용 경험을 측정하였다.\n본 연구는 면담으로 협업 과정을 살핀다는 점에서 다르다.",
    ),
    reason: t("비교 기준을 표의 열로 먼저 세워, 본 연구가 어디에서 다른지 한 줄로 드러나게 했어요."),
    note: t("비교 기준을 세 가지로 나누고, 각 기준을 고른 이유를 덧붙였습니다."),
  },
  {
    id: "narrative",
    name: t("서술 구조부터 정리하기"),
    summary: t("표 대신 문단 순서를 바꿔, 기준마다 한 문단씩 선행연구를 묶어 서술해요."),
    assumption: t("읽는 사람이 표보다 문단 흐름에서 차이를 더 잘 읽는다고 가정해요. 문단이 길어지면 표를 함께 둬요."),
    steps: [
      t("2장 문단을 기준별 세 문단으로 나누기"),
      t("문단 끝에 본 연구와의 차이를 한 문장씩 쓰기"),
    ],
    task: t("선행연구 서술 구조 다시 짜기"),
    before: BEFORE,
    after: t(
      "선행연구는 연구 목적에 따라 세 갈래로 나뉜다.\n사용 경험을 측정한 연구들은 설문에 기반하였고, 협업 과정을 다룬 연구는 드물었다.\n본 연구는 이 빈자리를 면담으로 채운다.",
    ),
    reason: t("기준마다 문단을 나누고 문단 끝에 본 연구와의 차이를 붙여, 흐름 속에서 비교가 읽히게 했어요."),
    note: t("선행연구 서술을 기준별 세 문단으로 나누고, 문단마다 본 연구와의 차이를 적었습니다."),
  },
];

export const demoMethod = (id: DemoMethodId) =>
  DEMO_METHODS.find((method) => method.id === id) ?? DEMO_METHODS[0];

/** 교수 화면에 보이지 않는 기록 */
export const DEMO_HIDDEN = [
  t("개인 메모"),
  t("받아쓴 글"),
  t("AI 대화"),
  t("선택하지 않은 제안"),
];
