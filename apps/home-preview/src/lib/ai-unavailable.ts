import { t } from "@/lib/i18n";
import { useAINotConfigured } from "./ai-availability";
import { useWorkspace } from "./workspace";

/**
 * 'AI 사용 불가' 공용 상태(IA v2 09 A1·A2, QA-44).
 * 연구 도우미를 부르는 모든 자리(연구 도우미 창, [정리하기], [연구 도우미에게 제안받기],
 * [문장 점검], 계획 제안, 논문 번역)가 같은 판단과 같은 문구를 씁니다.
 * 실행 버튼은 처음부터 꺼 두고 이 이유를 보여 주며, 직접 쓰기는 그대로 둡니다.
 */
export const AI_PREVIEW_REASON = t(
  "미리보기에서는 연구 도우미를 실행할 수 없어요.",
);
export const AI_OFF_REASON = t(
  "지금은 연구 도우미를 쓸 수 없어요. 직접 정리하고 저장할 수 있어요.",
);

/** 미리보기(A1)·서버 연결 안 됨(A2)이면 이유, 쓸 수 있으면 null. */
export function aiUnavailableReason(
  mode: "preview" | "connected",
  notConfigured: boolean,
): string | null {
  if (mode === "preview") return AI_PREVIEW_REASON;
  if (notConfigured) return AI_OFF_REASON;
  return null;
}

/** 지금 화면에서 연구 도우미를 쓸 수 없는 이유(없으면 null). */
export function useAIUnavailable(): string | null {
  const { mode } = useWorkspace();
  const notConfigured = useAINotConfigured();
  return aiUnavailableReason(mode, notConfigured);
}
