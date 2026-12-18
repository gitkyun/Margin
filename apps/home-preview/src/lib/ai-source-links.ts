import type { AIContext, WorkspaceData } from "@/lib/domain";
import type { DetailRef } from "@/lib/item-detail";
import { t } from "@/lib/i18n";

/**
 * 연구 도우미 답의 근거(AIContext)를 실제 기록으로 잇는 규칙.
 * 근거 목록이 '#source-1' 같은 내부 표식이나 종류 이름 첫 글자 대신
 * 기록 이름·종류 아이콘·그 기록으로 가는 길을 보여 주도록 한곳에 모았습니다.
 */

/** 근거 종류 이름(화면용). */
export function sourceKindLabel(kind: AIContext["kind"]): string {
  if (kind === "meetings") return t("미팅 메모");
  if (kind === "feedback") return t("피드백");
  if (kind === "documents") return t("문서");
  if (kind === "versions") return t("파일 버전");
  if (kind === "attachments") return t("첨부 자료");
  if (kind === "tasks") return t("할 일");
  if (kind === "phases") return t("연구 단계");
  if (kind === "milestones") return t("주요 목표");
  if (kind === "questions") return t("질문");
  if (kind === "decisions") return t("결정");
  if (kind === "recordings") return t("받아쓴 글");
  return t("자료");
}

/** 근거 종류 아이콘(`components/icons`의 이름). ⌘K 기록 아이콘과 같은 뜻으로 맞춥니다. */
export function sourceIcon(kind: AIContext["kind"]): string {
  switch (kind) {
    case "meetings":
      return "calendar";
    case "feedback":
      return "feedback";
    case "tasks":
      return "tasks";
    case "questions":
      return "help";
    case "decisions":
      return "decision";
    case "documents":
      return "file";
    case "phases":
      return "ordered-list";
    case "milestones":
      return "goal";
    case "recordings":
      return "mic";
    case "attachments":
      return "paperclip";
    default:
      return "folder";
  }
}

/** 서버(ai-assist/workspace.ts)가 제목 앞에 붙이는 종류 머리. 화면에서는 종류를 따로 보여 주므로 뗍니다. */
const SERVER_PREFIX: Partial<Record<AIContext["kind"], string>> = {
  meetings: "미팅", // i18n-ignore: 서버 제목 머리
  recordings: "전사문", // i18n-ignore: 서버 제목 머리
  feedback: "피드백", // i18n-ignore: 서버 제목 머리
  tasks: "할 일", // i18n-ignore: 서버 제목 머리
  questions: "질문", // i18n-ignore: 서버 제목 머리
  decisions: "결정", // i18n-ignore: 서버 제목 머리
  documents: "문서", // i18n-ignore: 서버 제목 머리
  phases: "연구 단계", // i18n-ignore: 서버 제목 머리
  milestones: "주요 목표", // i18n-ignore: 서버 제목 머리
  materials: "자료", // i18n-ignore: 서버 제목 머리
  attachments: "첨부 파일", // i18n-ignore: 서버 제목 머리
};

/** 근거 이름. 서버가 붙인 '종류 · ' 머리는 떼고, 비어 있으면 '제목 없음'. */
export function sourceTitle(context: Pick<AIContext, "kind" | "title">): string {
  const title = context.title?.trim() ?? "";
  const prefix = SERVER_PREFIX[context.kind];
  const stripped =
    prefix && title.startsWith(`${prefix} · `)
      ? title.slice(prefix.length + 3).trim()
      : title;
  return stripped || t("제목 없음");
}

/** 근거를 눌렀을 때 갈 곳. 항목 상세로 여는 기록, 주소로 가는 기록, 갈 곳이 없는 기록(null). */
export type SourceTarget =
  | { kind: "detail"; ref: DetailRef }
  | { kind: "route"; to: string }
  | null;

/**
 * 이 근거의 기록으로 가는 길. 지금 이 사람에게 내려온 워크스페이스에서 찾은 기록만 잇습니다
 * (보관·삭제했거나 볼 수 없는 기록, 연구 도우미 전용 첨부 파일은 null → 보낸 근거 보기로 대신).
 */
export function sourceTarget(
  context: Pick<AIContext, "kind" | "id">,
  data: Pick<
    WorkspaceData,
    | "meetings"
    | "feedback"
    | "tasks"
    | "questions"
    | "decisions"
    | "documents"
    | "materials"
    | "versions"
    | "phases"
    | "milestones"
    | "recordings"
  >,
  researchId: string,
): SourceTarget {
  const base = `/r/${researchId}`;
  const live = <T extends { id: string; researchId: string; archivedAt?: string }>(
    list: T[],
    id: string,
  ) =>
    list.find(
      (item) =>
        item.id === id && item.researchId === researchId && !item.archivedAt,
    );
  switch (context.kind) {
    case "tasks":
      return live(data.tasks, context.id)
        ? { kind: "detail", ref: { kind: "task", id: context.id } }
        : null;
    case "feedback":
      return live(data.feedback, context.id)
        ? { kind: "detail", ref: { kind: "feedback", id: context.id } }
        : null;
    case "questions":
      return live(data.questions, context.id)
        ? { kind: "detail", ref: { kind: "question", id: context.id } }
        : null;
    case "decisions":
      return live(data.decisions, context.id)
        ? { kind: "detail", ref: { kind: "decision", id: context.id } }
        : null;
    case "meetings":
      return live(data.meetings, context.id)
        ? { kind: "route", to: `${base}/meetings/${context.id}?tab=record` }
        : null;
    case "documents":
      return live(data.documents, context.id)
        ? { kind: "route", to: `${base}/docs/w/${context.id}` }
        : null;
    case "materials":
      return live(data.materials, context.id)
        ? { kind: "route", to: `${base}/docs/m/${context.id}` }
        : null;
    case "versions": {
      const version = live(data.versions, context.id);
      return version && live(data.materials, version.materialId)
        ? {
            kind: "route",
            to: `${base}/docs/m/${version.materialId}?ver=${version.id}`,
          }
        : null;
    }
    case "phases":
      return live(data.phases, context.id)
        ? { kind: "route", to: `${base}/flow` }
        : null;
    case "milestones":
      return live(data.milestones, context.id)
        ? { kind: "route", to: `${base}/flow` }
        : null;
    case "recordings": {
      const recording = live(data.recordings, context.id);
      return recording && live(data.meetings, recording.meetingId)
        ? {
            kind: "route",
            to: `${base}/meetings/${recording.meetingId}?tab=record`,
          }
        : null;
    }
    default:
      return null;
  }
}

/** 주소로 보여 줄 링크(href). 항목 상세는 지금 화면 위에 `?detail=`로 엽니다. */
export function sourceHref(
  target: SourceTarget,
  pathname: string,
  search: string,
): string | undefined {
  if (!target) return undefined;
  if (target.kind === "route") return target.to;
  const params = new URLSearchParams(search);
  params.set("detail", `${target.ref.kind}:${target.ref.id}`);
  return `${pathname}?${params.toString()}`;
}
