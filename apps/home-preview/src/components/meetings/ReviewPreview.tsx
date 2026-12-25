import { Link } from "react-router-dom";
import { t } from "@/lib/i18n";
import { formatDate, kstDateKey } from "@/lib/domain";
import { useWorkspace } from "@/lib/workspace";
import { reviewListProgress } from "@/lib/review-progress";
import { latestResponse, latestRound } from "@/pages/reviews/helpers";
import { responseLabelsFor } from "@/lib/domain";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icons";

/**
 * 미팅의 '검토 요청' 보기에서 아직 아무 것도 고르지 않았을 때 본문에 보이는 카드.
 * 고칠 곳이 있는 요청을 먼저, 없으면 가장 최근 요청을 다음 미팅 카드와 같은 모양으로 보여 줘요.
 */
export function ReviewPreview({ researchId }: { researchId: string }) {
  const { data } = useWorkspace();
  const requests = data.reviews
    .filter((r) => r.researchId === researchId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const request =
    requests.find(
      (r) =>
        r.status === "shared" &&
        reviewListProgress(data, r.id).state === "changes",
    ) ??
    requests.find((r) => r.status === "shared") ??
    requests[0];
  if (!request)
    return (
      <section
        className="meetings-next"
        aria-labelledby="meetings-next-heading"
        data-look="start"
      >
        <h2 id="meetings-next-heading" className="sr-only">
          {t("검토 요청")}
        </h2>
        <span className="meetings-next-mark" aria-hidden>
          <Icon name="send" variant="fill" size={26} />
        </span>
        <p className="meetings-next-title">{t("아직 검토 요청이 없어요")}</p>
        <p className="meetings-next-summary">
          {t("고친 원고를 보내면 교수님 의견이 여기에 모여요.")}
        </p>
        <div className="meetings-next-actions">
          <Button asChild>
            <Link to="?type=review&new=review">{t("검토 요청")}</Link>
          </Button>
        </div>
      </section>
    );
  const items = data.reviewItems.filter((i) => i.requestId === request.id);
  const answered = reviewListProgress(data, request.id).answered;
  return (
    <section
      className="meetings-next"
      aria-labelledby="meetings-next-heading"
      data-look="1"
    >
      <h2 id="meetings-next-heading">{t("검토 요청")}</h2>
      <p className="meetings-next-when">
        {t("{date}에 보냄", {
          date: formatDate(kstDateKey(request.createdAt)),
        })}
      </p>
      <p className="meetings-next-title">{request.title}</p>
      <ul className="meetings-next-prep">
        {items.slice(0, 5).map((item) => {
          const round = latestRound(data, item.id);
          const response = latestResponse(data, round?.id);
          return (
            <li key={item.id} data-state={response?.result}>
              <Icon
                name={
                  response?.result === "changes_requested"
                    ? "edit"
                    : response?.result === "confirmed"
                      ? "check-circle"
                      : "clock"
                }
                variant="fill"
                size={18}
              />
              <span>{round?.title ?? item.title}</span>
              <strong>
                {response
                  ? responseLabelsFor(request, round?.number ?? 1)[
                      response.result
                    ]
                  : t("검토 전")}
              </strong>
            </li>
          );
        })}
      </ul>
      <div className="meetings-next-actions">
        <Button asChild>
          <Link to={`/reviews/${request.id}`}>
            {answered ? t("의견 보기") : t("검토 요청 열기")}
          </Link>
        </Button>
      </div>
    </section>
  );
}
