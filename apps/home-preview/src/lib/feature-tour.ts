import { t } from "@/lib/i18n";

/**
 * 처음 시작할 때 보여 주는 주요 기능 둘러보기(2026-12-20, D-PRD-28).
 * 장면마다 움직이는 예시 화면이 있고, 글은 모두 예시예요(실제 기록 아님).
 */
export type FeatureId =
  "meeting" | "feedback" | "tasks" | "manuscript" | "review" | "schedule";

export interface TourFeature {
  id: FeatureId;
  icon: string;
  /** 짧은 이름(진행 표시와 목록) */
  label: string;
  title: string;
  text: string;
}

export const TOUR_FEATURES: TourFeature[] = [
  {
    id: "meeting",
    icon: "mic",
    label: t("미팅 기록"),
    title: t("미팅을 녹음하면 받아쓴 글이 남아요"),
    text: t(
      "지도 미팅을 녹음하거나 메모로 남기면, 누가 어떤 말을 했는지 시간과 함께 정리돼요.",
    ),
  },
  {
    id: "feedback",
    icon: "feedback",
    label: t("피드백"),
    title: t("교수님 말씀을 피드백으로 모아요"),
    text: t(
      "받아쓴 글에서 중요한 말을 고르면 피드백 한 건이 돼요. 다음 미팅 전에 놓친 말이 없는지 볼 수 있어요.",
    ),
  },
  {
    id: "tasks",
    icon: "tasks",
    label: t("할 일"),
    title: t("피드백이 바로 할 일이 돼요"),
    text: t(
      "고칠 것을 할 일로 옮기고, 끝내면 체크해요. 어떤 피드백에서 나온 일인지 함께 남아요.",
    ),
  },
  {
    id: "manuscript",
    icon: "edit",
    label: t("원고"),
    title: t("원고를 어디서 왜 고쳤는지 남아요"),
    text: t(
      "버전마다 바뀐 문장과 고친 이유가 남아서, 무엇을 바꿨는지 바로 보여 드릴 수 있어요.",
    ),
  },
  {
    id: "review",
    icon: "send",
    label: t("교수 검토"),
    title: t("고친 내용을 교수님께 확인받아요"),
    text: t(
      "검토를 요청하면 교수님이 항목마다 검토 의견을 남기고, 더 고칠 것은 다시 할 일로 이어져요.",
    ),
  },
  {
    id: "schedule",
    icon: "calendar",
    label: t("시간 조율"),
    title: t("모두 되는 미팅 시간을 찾아 줘요"),
    text: t(
      "후보 시간을 보내면 각자 되는 시간을 고르고, 가장 많은 사람이 되는 시간을 먼저 추천해요.",
    ),
  },
];

/** 장면 하나에 머무는 시간(ms). 장면 안의 움직임이 끝나고 읽을 시간이 남도록 잡았어요. */
export const TOUR_SCENE_MS = 6500;

/** 다음 장면 번호. 마지막 장면에서는 더 넘기지 않아요(연구 만들기는 사람이 누릅니다). */
export function nextTourIndex(index: number): number | null {
  return index >= TOUR_FEATURES.length - 1 ? null : index + 1;
}

/** 옆으로 민 거리로 넘길 방향을 정해요. 짧게 민 것은 누른 것으로 봐요. */
export function swipeDirection(dx: number, dy: number): -1 | 0 | 1 {
  if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.2) return 0;
  return dx < 0 ? 1 : -1;
}
