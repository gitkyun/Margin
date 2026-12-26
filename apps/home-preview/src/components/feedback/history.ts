import {
  feedbackLabels,
  responseLabelsFor,
  type Feedback,
  type WorkspaceData,
} from "@/lib/domain";

/** 한 차수의 파일과 답을 함께 읽습니다. 재요청 뒤 이전 차수의 답은 가져오지 않습니다. */
export function feedbackHistory(data: WorkspaceData, feedback: Feedback) {
  const results = data.results.filter(
    (item) =>
      !item.archivedAt &&
      item.researchId === feedback.researchId &&
      item.feedbackIds.includes(feedback.id),
  );
  const items = data.reviewItems.filter(
    (item) =>
      results.some((result) => result.id === item.resultId) &&
      data.reviews.some(
        (request) =>
          request.id === item.requestId &&
          request.status !== "draft" &&
          !request.archivedAt,
      ),
  );
  const round = data.rounds
    .filter((row) =>
      items.some(
        (item) => item.id === row.itemId && item.requestId === row.requestId,
      ),
    )
    .sort(
      (a, b) => b.createdAt.localeCompare(a.createdAt) || b.number - a.number,
    )[0];
  const response =
    round &&
    data.responses
      .filter((item) => item.roundId === round.id)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
  const request =
    round && data.reviews.find((row) => row.id === round.requestId);
  const result = round
    ? results.find((row) =>
        items.some(
          (item) => item.id === round.itemId && item.resultId === row.id,
        ),
      )
    : results.sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  const version = data.versions.find(
    (row) => row.id === (round ?? result)?.versionId && !row.archivedAt,
  );
  const fileName = round?.fileName || version?.fileName;
  return {
    response,
    /** 댓글에 남은 이름. 없으면 부르는 말만 씁니다. */
    author: response && data.comments.find((row) => row.userId === response.userId)?.authorName,
    fileName,
    sentAt: round?.createdAt,
    resultTitle: fileName || (round ?? result)?.title,
    location: (round ?? result)?.location,
    label: response
      ? responseLabelsFor(request, round.number)[response.result]
      : feedbackLabels[feedback.status],
    state: response?.result ?? feedback.status,
  };
}
