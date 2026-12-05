import type { AIInput } from "./domain";
import type { MascotState } from "@/components/brand/Brand";
import { t } from "@/lib/i18n";

// Values sent to the server are unchanged. Only allowed capability values enter the UI.
export const reviewDepthLabels: Record<string, string> = {
  minimal: t("최소"),
  low: t("간단히"),
  medium: t("보통"),
  high: t("자세히"),
  max: t("최대한 자세히"),
  xhigh: t("최대한 자세히"),
};
export const reviewDepthHints: Record<string, string> = {
  minimal: t("생각 과정을 거의 생략하고 바로 답해요."),
  low: t("빠르게 답해요."),
  medium: t("조금 더 생각한 뒤 답해요."),
  high: t("더 오래 생각한 뒤 답해요. 시간이 더 걸릴 수 있어요."),
  max: t("더 깊이 검토해요. 시간과 크레딧이 더 들 수 있어요."),
  xhigh: t("더 깊이 검토해요. 시간과 크레딧이 더 들 수 있어요."),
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
  check_feedback: t("미해결 피드백이 원고에 반영됐는지 대조하고 있어요."),
  transcribe_recording: t("녹음 파일에서 화자와 시간표를 구분해 전사하고 있어요."),
  extract_document: t("문서와 그림의 내용을 읽고 있어요."),
  punctuate_transcript: t("녹음 파일과 전사문을 대조해 용어·화자·문장부호를 보정하고 있어요."),
  translate_paper: t("논문을 학술 한국어로 번역하고 핵심을 요약하고 있어요."),
  citation_support: t("인용한 논문 원문과 원고의 주장을 대조하고 있어요."),
  compare_extract: t("논문 원문에서 비교표 칸을 채우고 있어요."),
};
