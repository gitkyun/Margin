import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { LIST_PAGE } from "@/lib/list-page";

/** 50줄씩 더 그리는 [더 보기] (IA v2 09-states C19). 남은 줄이 없으면 그리지 않아요. */
export function ListMoreButton({
  hidden,
  onMore,
}: {
  hidden: number;
  onMore: () => void;
}) {
  if (hidden <= 0) return null;
  return (
    <div>
      <Button variant="outline" size="sm" onClick={onMore}>
        {t("더 보기 ({count}개 더)", { count: Math.min(LIST_PAGE, hidden) })}
      </Button>
    </div>
  );
}
