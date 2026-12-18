import { t } from "@/lib/i18n";
import { formatInstant } from "@/lib/datetime";
import { timeParts } from "@/lib/time-format";
import { friendlyError } from "@/lib/supabase";
import { StatusBadge } from "@/components/common";
import { Icon } from "@/components/icons";
import {
  responseLabels,
  type MaterialVersion,
  type ReviewRequest,
  type ReviewResponse,
  type ReviewRound,
  type RevisionResult,
  type WorkspaceData,
} from "@/lib/domain";
export const sharingLabels = {
  draft: t("준비 중"),
  shared: t("공유 중"),
  stopped: t("공유 중지"),
} as const;
export const sharingTone = {
  draft: "neutral",
  shared: "neutral",
  stopped: "neutral",
} as const;
export function timeText(value?: string) {
  return formatInstant(value, {
    month: "short",
    day: "numeric",
    ...timeParts(),
  });
}
export function errorText(e: unknown) {
  return e instanceof Error
    ? friendlyError(e)
    : t("요청을 처리하지 못했어요. 다시 시도해 주세요.");
}
/** 교수님께 전하는 검토 링크. 차수를 붙이지 않으면 각 항목의 최신 차수로 열립니다. */
export function reviewLink(requestId: string) {
  return new URL(`/reviews/${requestId}`, window.location.origin).href;
}
export function latestRound(data: WorkspaceData, itemId: string) {
  return data.rounds
    .filter((r) => r.itemId === itemId)
    .sort((a, b) => b.number - a.number)[0];
}
// The server accepts professor responses only on an item's newest round.
export function isLatestRound(
  data: WorkspaceData,
  round: ReviewRound,
): boolean {
  return latestRound(data, round.itemId)?.id === round.id;
}
export function latestResponse(data: WorkspaceData, roundId?: string) {
  return data.responses
    .filter((r) => r.roundId === roundId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
}
export interface IncomingSummary {
  /** 검토를 보낸 학생 이름. 회차에 이름이 없으면 빈 문자열 */
  studentName: string;
  /** 검토 항목 수 */
  total: number;
  /** 최신 회차에 교수 응답이 아직 없는 항목 수 */
  pending: number;
}

/** 교수가 받은 검토 요청 한 건의 요약: 누가 보냈고, 몇 항목에 아직 응답하지 않았는지. */
export function incomingSummary(
  data: WorkspaceData,
  requestId: string,
): IncomingSummary {
  const items = data.reviewItems.filter((item) => item.requestId === requestId);
  const latest = items.map((item) => latestRound(data, item.id));
  return {
    studentName:
      latest.find((round) => round?.createdByName)?.createdByName ?? "",
    total: items.length,
    pending: latest.filter((round) => round && !latestResponse(data, round.id))
      .length,
  };
}

export function evidenceIssue(result: RevisionResult, data: WorkspaceData) {
  if (!result.title.trim() || !result.description.trim())
    return t("제목과 수정한 내용을 적어 주세요.");
  if (
    result.kind === "document" &&
    (!result.versionId ||
      !data.versions.some(
        (v) => v.id === result.versionId && v.researchId === result.researchId,
      ) ||
      !result.location.trim())
  )
    return t(
      "문서 수정에는 파일과 볼 위치가 필요해요. 수정 결과에서 추가해 주세요.",
    );
  return "";
}
export function sourceExcerpt(result: RevisionResult, data: WorkspaceData) {
  return data.feedback
    .filter(
      (f) =>
        f.researchId === result.researchId && result.feedbackIds.includes(f.id),
    )
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((f) => `${f.title}\n${f.body}`)
    .join("\n\n");
}
export function versionForRound(
  round: ReviewRound,
  request: ReviewRequest,
  data: WorkspaceData,
): MaterialVersion | undefined {
  if (!round.versionId) return undefined;
  const own = data.versions.find((v) => v.id === round.versionId);
  if (own) return own;
  if (!round.storagePath || !round.fileName) return undefined;
  return {
    id: round.versionId,
    researchId: request.researchId,
    materialId: "",
    number: 0,
    fileName: round.fileName,
    storagePath: round.storagePath,
    size: 0,
    mimeType: "application/pdf",
    createdAt: round.createdAt,
    updatedAt: round.createdAt,
  };
}
/** 교수 결과. 학생 작업 상태(채운 배지)와 섞이지 않게 테두리 배지 + 고정 아이콘으로 표시합니다. */
export function ResponseStatus({
  response,
  labels = responseLabels,
}: {
  response?: ReviewResponse;
  /** 차수에 맞는 문구(responseLabelsFor). 없으면 수정 결과 문구 */
  labels?: Record<ReviewResponse["result"], string>;
}) {
  return (
    <StatusBadge
      className="response-status"
      variant="outlined"
      icon={
        <Icon
          name={
            response?.result === "changes_requested"
              ? "edit"
              : response?.result === "confirmed"
                ? "check-circle"
                : "clock"
          }
          size={12}
        />
      }
      tone={
        response?.result === "changes_requested"
          ? "cautionary"
          : response?.result === "confirmed"
            ? "positive"
            : "neutral"
      }
    >
      {response ? labels[response.result] : t("응답 전")}
    </StatusBadge>
  );
}

/**
 * 이 연구의 검토 요청에 이미 쓴 교수 이메일. 가장 최근에 쓴 순서로, 겹치지 않게 돌려줍니다.
 * 검토 요청을 만들 때 다시 입력하지 않고 고르는 데 씁니다.
 */
export function knownProfessorEmails(
  reviews: { researchId: string; professorEmail: string; createdAt: string }[],
  researchId: string,
): string[] {
  const recentFirst = reviews
    .filter((r) => r.researchId === researchId && r.professorEmail.trim())
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((r) => r.professorEmail.trim().toLowerCase());
  return [...new Set(recentFirst)];
}

/** 댓글 하나를 가리키는 화면 안 위치(id)와 주소 조각(#)입니다. */
export function commentAnchor(id: string): string {
  return `comment-${id}`;
}

/** 지금 주소에서 원래 #조각만 바꿔, 댓글 하나로 바로 가는 링크를 만들어요. */
export function commentLink(href: string, id: string): string {
  const url = new URL(href);
  url.hash = commentAnchor(id);
  return url.href;
}

/**
 * 맨 위 댓글을 아직 열린 것과 해결한 것으로 나눠요(감사 F6).
 * 답글은 부모를 따라가므로 여기서 나누지 않습니다. ‘해결’은 댓글 상태일 뿐
 * 교수 결과·읽음과 섞지 않아요.
 */
export function splitResolvedThreads<T extends { resolved: boolean }>(
  threads: readonly T[],
): { open: T[]; resolved: T[] } {
  return {
    open: threads.filter((thread) => !thread.resolved),
    resolved: threads.filter((thread) => thread.resolved),
  };
}
