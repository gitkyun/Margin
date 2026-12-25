import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { EmptyState } from "@/components/common";
import { AnimatedList } from "@/components/AnimatedList";
import { Segments } from "@/components/experience";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Press } from "@/components/ui/press";
import { formatTime } from "@/lib/datetime";
import { formatDateTime, kstDateKey, type ActivityEvent } from "@/lib/domain";
import { sinceLabel } from "@/lib/docs-labels";
import { useExperience } from "@/lib/experience";
import { t } from "@/lib/i18n";
import { notificationHref, type ReviewNotification } from "@/lib/notifications";
import { friendlyError } from "@/lib/supabase";
import "./notifications.css";

const activityTitles: Record<string, string> = {
  // i18n-ignore: 서버에 저장된 알림 제목(자료)
  "새 기록이 추가되었습니다": t("새 기록을 추가했어요"),
  // i18n-ignore: 서버에 저장된 알림 제목(자료)
  "연구 기록이 변경되었습니다": t("기록을 수정했어요"),
  // i18n-ignore: 서버에 저장된 알림 제목(자료)
  "공동연구에 참여했습니다": t("공동연구에 참여했어요"),
  // i18n-ignore: 서버에 저장된 알림 제목(자료)
  "수정 결과를 검토에 공개했습니다": t("검토 요청에 수정 결과를 넣었어요"),
  // i18n-ignore: 서버에 저장된 알림 제목(자료)
  "새 차수의 재확인을 요청했습니다": t("다시 확인을 요청했어요"),
  // i18n-ignore: 서버에 저장된 알림 제목(자료)
  "미팅 시간이 확정되었습니다": t("미팅 시간을 정했어요"),
  // i18n-ignore: 서버에 저장된 알림 제목(자료)
  "시간 조율이 취소되었습니다": t("시간 조율을 취소했어요"),
};

interface Notice {
  id: string;
  href: string;
  icon: string;
  tone?: "caution";
  /** 무슨 일인지 */
  title: string;
  /** 어디에서, 누가 */
  where: string;
  excerpt?: string;
  createdAt: string;
  unread: boolean;
  open?: () => Promise<void>;
}

/** 줄의 그림은 일의 종류를 말합니다. 색은 '추가 수정 필요'에만 씁니다(D-DS-13). */
const KIND_ICON: Record<string, string> = {
  schedule: "calendar",
  meetings: "calendar",
  invite: "users",
  member: "users",
  review: "send",
  tasks: "tasks",
  feedback: "feedback",
  decisions: "decision",
  questions: "help",
};

const joined = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(" · ");
/** 제목 줄은 문장 끝 마침표 없이 씁니다. */
const asTitle = (text: string) => text.replace(/[.。]$/, "");

/** 활동 알림과 검토 알림을 한 목록으로, 온 순서대로 놓습니다(N158). */
export function buildNotices(
  events: ActivityEvent[],
  reviews: ReviewNotification[],
  markEvent: (id: string) => Promise<void>,
): Notice[] {
  return [
    ...events.map((event): Notice => ({
      id: event.id,
      href: event.href,
      icon: KIND_ICON[event.kind] ?? "file",
      title: activityTitles[event.title] ?? event.title,
      where: joined(event.message, event.actorName),
      createdAt: event.createdAt,
      unread: !event.readAt,
      open: () => markEvent(event.id),
    })),
    ...reviews.map((event): Notice => ({
      id: event.id,
      href: notificationHref(event),
      icon: event.kind === "round" ? "send" : event.tone === "green" ? "check" : "message",
      tone: event.tone === "amber" ? "caution" : undefined,
      title: asTitle(event.message),
      where: joined(event.title, t("{round}차 검토", { round: event.roundNumber })),
      excerpt: event.excerpt,
      createdAt: event.createdAt,
      unread: !event.readAt,
    })),
  ].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || a.id.localeCompare(b.id));
}

function dayGroups(notices: Notice[]) {
  const today = kstDateKey(new Date().toISOString());
  const yesterday = kstDateKey(new Date(Date.now() - 86_400_000).toISOString());
  const groups: { label: string; time: (at: string) => string; items: Notice[] }[] = [];
  for (const notice of notices) {
    const day = kstDateKey(notice.createdAt);
    const label = day >= today ? t("오늘") : day === yesterday ? t("어제") : t("이전");
    // 묶음 이름이 날을 말하면 줄에는 시각만 적습니다.
    const time = day === yesterday ? formatTime : sinceLabel;
    const last = groups.at(-1);
    if (last?.label === label) last.items.push(notice);
    else groups.push({ label, time, items: [notice] });
  }
  return groups;
}

/** 종 아래로 여는 알림 창. 머리와 줄 간격은 옆 창·설정 창과 같은 규격입니다. */
export function NotificationsSheet({
  open,
  onOpenChange,
  events,
  reviews,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  events: ActivityEvent[];
  reviews: ReviewNotification[];
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="notifications-sheet" bare showCloseButton={false}>
        <Body events={events} reviews={reviews} close={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function Body({
  events,
  reviews,
  close,
}: {
  events: ActivityEvent[];
  reviews: ReviewNotification[];
  close: () => void;
}) {
  const { markEvent, markEvents } = useExperience();
  const notices = buildNotices(events, reviews, markEvent);
  const unread = notices.filter((notice) => notice.unread);
  // 교수님 답장은 그 차수를 열어 봐야 읽은 것이 됩니다(02-shell §3.4). 여기서는 활동 알림만 정리해요.
  const unreadEvents = events.filter((event) => !event.readAt).map((event) => event.id);
  // 새 알림이 없을 때 빈 칸부터 보이지 않게, 읽지 않은 것이 있을 때만 그 칸으로 엽니다.
  const [filter, setFilter] = useState(unread.length ? "unread" : "all");
  const [busy, setBusy] = useState(false);
  const shown = filter === "all" ? notices : unread;
  const rows: ReactNode[] = dayGroups(shown).flatMap((group) => [
    <h3 key={group.label} className="notice-day">
      {group.label}
    </h3>,
    ...group.items.map((notice) => (
      <Link
        key={notice.id}
        to={notice.href}
        className="notice-row"
        data-unread={notice.unread || undefined}
        onClick={() => {
          close();
          if (notice.unread) void notice.open?.().catch((e) => toast.error(friendlyError(e)));
        }}
      >
        <span className="notice-icon" data-tone={notice.tone}>
          <Icon name={notice.icon} size={18} />
        </span>
        <strong>
          {notice.title}
          {notice.unread && <span className="sr-only"> {t("읽지 않음")}</span>}
        </strong>
        <time dateTime={notice.createdAt} title={formatDateTime(notice.createdAt)}>
          {group.time(notice.createdAt)}
        </time>
        <small>{notice.where}</small>
        {notice.excerpt && <p>{notice.excerpt}</p>}
      </Link>
    )),
  ]);
  return (
    <div className="notices">
      <header className="notices-head">
        <DialogTitle>{t("알림")}</DialogTitle>
        {unreadEvents.length > 0 && (
          <Button
            size="sm"
            variant="ghost"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              void markEvents(unreadEvents)
                .then(() => {
                  if (unread.length > unreadEvents.length)
                    toast.info(t("검토 답장은 열어 보면 읽은 것으로 바뀌어요."));
                })
                .catch((e) => toast.error(friendlyError(e)))
                .finally(() => setBusy(false));
            }}
          >
            {t("모두 읽음")}
          </Button>
        )}
        <Press className="notices-close" aria-label={t("닫기")} onClick={close}>
          <Icon name="close" size={20} />
        </Press>
      </header>
      {notices.length > 0 && (
        <div className="notices-filter">
          <Segments
            value={filter}
            onChange={setFilter}
            label={t("알림 필터")}
            size="small"
            fill
            options={[
              { value: "unread", label: t("읽지 않음"), count: unread.length || undefined },
              { value: "all", label: t("전체") },
            ]}
          />
        </div>
      )}
      {shown.length ? (
        <AnimatedList className="notices-list">{rows}</AnimatedList>
      ) : (
        <div className="notices-empty">
          <EmptyState icon="bell" title={t("확인할 새 알림이 없어요.")} />
        </div>
      )}
    </div>
  );
}
