import type { AIInput } from "./domain";
import type { MascotState } from "@/components/brand/Brand";
import { t } from "@/lib/i18n";

// Values sent to the server are unchanged. Only allowed capability values enter the UI.
/** 답변 깊이 단계 이름. 모델 고르는 단추가 짧아지게 어느 언어에서나 이 이름을 쓰고, 뜻은 아래 설명이 맡습니다(D-DS-29). */
export const reviewDepthLabels: Record<string, string> = {
  minimal: "Minimal",
  low: "Low",
  medium: "Medium",
  high: "High",
  xhigh: "xHigh",
  max: "Max",
};
export const reviewDepthHints: Record<string, string> = {
  minimal: t("생각 과정을 거의 생략하고 바로 답해요."),
  low: t("빠르게 답해요."),
  medium: t("조금 더 생각한 뒤 답해요."),
  high: t("더 오래 생각한 뒤 답해요."),
  max: t("사용량을 더 써서 깊이 답해요."),
  xhigh: t("사용량을 더 써서 깊이 답해요."),
};
export function resolveReviewDepth(allowed: string[], preferred: string) {
  return allowed.includes(preferred) ? preferred : (allowed[0] ?? "");
}
export function reviewDepthOptions(allowed: string[]) {
  return allowed.map((value) => ({
    value,
    label: reviewDepthLabels[value] ?? value,
  }));
}
export function researchModelLabel(model: { id: string; label: string }) {
  if (model.label !== model.id) return model.label;
  return model.id
    .replace(/^gemini-/, "Gemini ")
    .replace(/\bflash\b/g, "Flash")
    .replace(/\blite\b/g, "Lite")
    .replace(/\bpro\b/g, "Pro")
    .replace(/\bneon\b/g, "Neon")
    .replace(/\bhydrogen\b/g, "Hydrogen")
    .replace(/\bcarbon\b/g, "Carbon")
    .replace(/\btranscribe\b/g, "Transcribe")
    .replace(/-/g, " ");
}
/** 모델 메뉴의 한 줄. '써 볼 수 있어요' 같은 말끝을 빼고 무엇에 좋은지만 적습니다(N186). 목록에 없는 모델은 서버가 준 설명을 씁니다. */
const researchModelNotes: Record<string, string> = {
  "gemini-4-neon": t("연구 분석, 원고·기록 정리"),
  "gemini-4-hydrogen": t("빠른 문서 이해와 정리"),
  "gemini-4-carbon": t("문서 분석과 원고 검토"),
};
export function researchModelNote(model: { id: string; description?: string }) {
  return (
    researchModelNotes[model.id] ??
    (model.description ? t(model.description) : undefined)
  );
}
export function workingMascot(mode: AIInput["mode"] | string): MascotState {
  switch (mode) {
    case "organize_meeting":
      return "processing";
    case "suggest_revisions":
      return "thinking";
    case "continue_writing":
    case "inline_edit":
    case "review_writing":
      return "writing";
    case "plan_research":
    case "check_feedback":
      return "analyzing";
    case "read_material":
    case "extract_document":
    case "translate_paper":
      return "searching";
    case "transcribe_recording":
    case "punctuate_transcript":
      return "processing";
    default:
      return "chatting";
  }
}
export const workMessages: Record<AIInput["mode"], string> = {
  organize_meeting: t("메모에서 피드백과 결정 사항을 정리하고 있어요."),
  suggest_revisions: t("선택한 피드백의 수정 방법을 살펴보고 있어요."),
  continue_writing: t("선택한 문맥을 바탕으로 다음 문장을 준비하고 있어요."),
  inline_edit: t("선택한 문장을 요청에 맞게 다듬고 있어요."),
  review_writing: t("선택한 문단의 근거와 표현을 살펴보고 있어요."),
  suggest_edits: t("글에서 고칠 곳을 찾아 수정 제안을 준비하고 있어요."),
  plan_research: t("남은 할 일과 다음 미팅 준비를 살펴보고 있어요."),
  read_material: t("선택한 자료 구간을 읽고 있어요."),
  ask_research: t("이 연구의 기록을 바탕으로 답변을 준비하고 있어요."),
  check_feedback: t("남은 피드백이 원고에 반영됐는지 대조하고 있어요."),
  transcribe_recording: t("녹음 파일에서 화자와 시각을 구분해 받아쓰고 있어요."),
  extract_document: t("문서와 그림의 내용을 읽고 있어요."),
  punctuate_transcript: t("녹음과 대조해 용어와 문장 부호, 화자 표시를 확인하고 있어요."),
  translate_paper: t("논문을 학술 한국어로 번역하고 핵심을 요약하고 있어요."),
  citation_support: t("인용한 논문 원문과 원고의 주장을 대조하고 있어요."),
  compare_extract: t("논문 원문에서 비교표 칸을 채우고 있어요."),
};
