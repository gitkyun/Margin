import { t } from "@/lib/i18n";
import { keepParticle } from "@/lib/keep-particle";
import { commentDisplayText } from "@/lib/comment-display";
import type {
  AppUser,
  ReviewRequest,
  ReviewRound,
  WorkspaceData,
} from "./domain";

export interface ReviewNotification {
  id: string;
  kind: "response" | "comment" | "round";
  requestId: string;
  researchId: string;
  roundId: string;
  itemId: string;
  roundNumber: number;
  title: string;
  message: string;
  excerpt?: string;
  /** 교수님이 의견을 남길 때 읽던 쪽. '의견 보기'가 그 쪽을 엽니다(07 3-1의 10). */
  page?: number;
  tone: "amber" | "green" | "blue";
  createdAt: string;
  readAt?: string;
}

/** Uses only the caller's authorized workspace records; reads never imply review. */
export function unreadReviewNotifications(
  data: WorkspaceData,
  user: AppUser,
  researchId?: string,
): ReviewNotification[] {
  return reviewNotifications(data, user, researchId).filter(
    (event) => !event.readAt,
  );
}

export function reviewNotifications(
  data: WorkspaceData,
  user: AppUser,
  researchId?: string,
): ReviewNotification[] {
  if (user.preferences?.review === false) return [];
  const permitted = new Map<
    string,
    { request: ReviewRequest; owner: boolean }
  >();
  for (const request of data.reviews) {
    if (researchId && request.researchId !== researchId) continue;
    const owner = data.researches.some(
      (r) =>
        r.id === request.researchId &&
        !r.deletedAt &&
        (r.ownerId === user.id ||
          data.members.some(
            (m) =>
              m.researchId === r.id &&
              m.userId === user.id &&
              m.status === "active",
          )),
    );
    const recipient = request.professorId === user.id;
    if (recipient ? request.status === "shared" : owner)
      permitted.set(request.id, { request, owner: owner && !recipient });
  }
  const notifications: ReviewNotification[] = [];
  const add = (
    round: ReviewRound,
    details: Pick<
      ReviewNotification,
      "id" | "kind" | "message" | "excerpt" | "page" | "tone" | "createdAt"
    >,
  ) => {
    const permittedRequest = permitted.get(round.requestId);
    if (!permittedRequest) return;
    const lastSeen = data.reads.find(
      (read) => read.roundId === round.id && read.userId === user.id,
    )?.lastSeenAt;
    const time = Date.parse(details.createdAt);
    if (!Number.isFinite(time)) return;
    notifications.push({
      ...details,
      requestId: round.requestId,
      researchId: permittedRequest.request.researchId,
      roundId: round.id,
      itemId: round.itemId,
      roundNumber: round.number,
      title: round.title,
      ...(lastSeen && Date.parse(lastSeen) >= time ? { readAt: lastSeen } : {}),
    });
  };
  for (const round of data.rounds) {
    const permission = permitted.get(round.requestId);
    if (!permission) continue;
    if (!permission.owner)
      add(round, {
        id: `round:${round.id}`,
        kind: "round",
        message: permission.request.firstManuscript
          ? round.number > 1
            ? t("다시 검토를 요청한 원고가 있어요.")
            : t("검토할 첫 원고가 있어요.")
          : round.number > 1
            ? t("다시 확인을 요청한 수정 결과가 있어요.")
            : t("검토할 수정 결과가 있어요."),
        tone: "blue",
        createdAt: round.createdAt,
      });
    if (permission.owner) {
      for (const response of data.responses.filter(
        (r) => r.roundId === round.id && r.userId !== user.id,
      )) {
        // 첫 원고의 1차만 원고 말로 알리고, 다시 보낸 차수부터는 수정본 말로 알려요(07 2절).
        const manuscript =
          !!permission.request.firstManuscript && round.number === 1;
        const page =
          response.result === "changes_requested" ? response.page : undefined;
        add(round, {
          id: `response:${response.id}`,
          kind: "response",
          message:
            response.result === "changes_requested"
              ? manuscript
                ? page
                  ? t("교수님이 {page}쪽에 의견을 남겼어요.", { page })
                  : t("교수님이 원고에 의견을 남겼어요.")
                : keepParticle(t("교수님이 ‘추가 수정 필요’를 남겼어요."))
              : manuscript
                ? t("교수님이 원고를 확인했어요.")
                : keepParticle(t("교수님이 ‘수정 내용 확인’을 남겼어요.")),
          excerpt: response.comment || undefined,
          ...(page ? { page } : {}),
          tone: response.result === "changes_requested" ? "amber" : "green",
          createdAt: response.updatedAt,
        });
      }
    }
    for (const comment of data.comments.filter(
      (c) => c.roundId === round.id && c.userId !== user.id && !c.deletedAt,
    ))
      add(round, {
        id: `comment:${comment.id}`,
        kind: "comment",
        message: comment.parentId
          ? t("{name}님이 답글을 남겼어요.", {
              name: comment.authorName || t("검토 참여자"),
            })
          : t("{name}님이 댓글을 남겼어요.", {
              name: comment.authorName || t("검토 참여자"),
            }),
        excerpt: commentDisplayText(comment.body) || undefined,
        tone: "blue",
        createdAt: comment.createdAt,
      });
  }
  return notifications.sort(
    (a, b) =>
      Date.parse(b.createdAt) - Date.parse(a.createdAt) ||
      a.id.localeCompare(b.id),
  );
}

export function notificationHref(event: ReviewNotification): string {
  const page = event.page ? `&page=${event.page}` : "";
  return `/reviews/${event.requestId}?item=${event.itemId}&round=${event.roundId}${page}`;
}

export function activityEnabled(
  event: WorkspaceData["events"][number],
  user: AppUser,
  data: WorkspaceData,
): boolean {
  const key =
    event.kind === "schedule"
      ? "schedule"
      : event.kind === "review"
        ? "review"
        : event.href.includes("/tasks/")
          ? "assignment"
          : "collaboration";
  return user.preferences?.[key] !== false;
}
