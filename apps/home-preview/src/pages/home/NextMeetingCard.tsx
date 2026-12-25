import { useMemo, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { t } from "@/lib/i18n";
import {
  formatDate,
  feedbackLabels,
  responseLabels,
  type Meeting,
} from "@/lib/domain";
import { feedbackNeedingRevision } from "@/lib/feedback-progress";
import {
  carryItems,
  lastSaid,
  meetingOrdinal,
  previousMeeting,
  topRows,
  type CarryItem,
  type SaidItem,
} from "@/lib/home-brief";
import type { HomeAction } from "@/lib/home-action";
import { seoulToday } from "@/lib/home-meeting";
import { taskDueView } from "@/lib/task-groups";
import { usePreparedToggle } from "@/lib/use-prepared-toggle";
import { useWorkspace } from "@/lib/workspace";
import { part } from "@/parts/store";
import { Icon } from "@/components/icons";
import { StartArt, type StartKind } from "@/components/home/StartArt";
import { FeedbackStateIcon } from "@/components/tasks/FeedbackStateIcon";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

/** 가져갈 것·지난 미팅 피드백에 보이는 줄 수. 넘으면 한 줄을 ‘외 n개’에 내줍니다. */
const BRIEF_MAX = 6;

/** 카드 버튼은 이 미팅에 바로 이어지는 행동만 받습니다. 그 밖에는 '미팅 준비하기'. */
const CARD_ACTIONS = new Set<HomeAction["kind"]>([
  "return_to_recording",
  "record_meeting",
  "prepare_meeting",
]);

/** 다음 미팅 한 장(피그마 프레임 993:384). 가져갈 것과 지난 미팅 피드백을 같은 줄 높이로 나란히 둡니다. */
export function NextMeetingCard({
  base,
  next,
  meetings,
  action,
  disabled,
}: {
  base: string;
  next?: Meeting;
  meetings: Meeting[];
  action: HomeAction;
  disabled: boolean;
}) {
  const { data } = useWorkspace();
  const toggle = usePreparedToggle(next);
  const researchId = base.slice(3);
  const previous = previousMeeting(meetings, next);
  if (!next)
    return (
      <NoMeetingCard
        base={base}
        meetings={meetings}
        previous={previous}
        disabled={disabled}
      />
    );
  // 날짜가 없으면 준비보다 날짜가 먼저예요. 준비 화면은 미팅 이름으로 열어요.
  const lead = !next.date
    ? {
        kind: "set_date",
        label: t("날짜 정하기"),
        href: `${base}/meetings/${next.id}?tab=prepare&edit=info`,
      }
    : CARD_ACTIONS.has(action.kind)
      ? action
      : {
          kind: "prepare_meeting",
          label: t("미팅 준비하기"),
          href: `${base}/meetings/${next.id}?tab=prepare`,
        };
  const carry = carryItems(
    next,
    data.tasks.filter((task) => task.researchId === researchId),
    data.questions,
  );
  const ready = carry.filter((item) => item.ready).length;
  const goal = next.goal?.trim();

  return (
    <section
      className="hm-card workspace-paper hm-meeting"
      aria-labelledby="hm-next-heading"
    >
      <div className="hm-meeting-top">
        <DateTile date={next.date} />
        <div className="hm-meeting-copy">
          <h2 id="hm-next-heading" className="hm-meeting-title">
            <Link
              to={`${base}/meetings/${next.id}?tab=prepare`}
              title={next.title}
            >
              {next.title}
            </Link>
          </h2>
          <p className={goal ? "hm-meeting-goal" : "hm-meeting-goal hm-muted"}>
            {goal || t("미팅 목표를 아직 정하지 않았어요.")}
          </p>
        </div>
        <LeadButton
          label={lead.label}
          href={lead.href}
          icon={"icon" in lead && lead.icon === "mic" ? "mic" : undefined}
          kind={lead.kind}
          disabled={disabled}
        />
      </div>
      <div className="hm-meeting-cols">
        <section className="hm-col" aria-labelledby="hm-carry-heading">
          <div className="hm-col-head">
            <h3 id="hm-carry-heading">{t("가져갈 것")}</h3>
            {carry.length > 0 && (
              <span className="hm-progress">
                <span
                  className="hm-progress-bar"
                  role="progressbar"
                  aria-label={t("준비한 것")}
                  aria-valuemin={0}
                  aria-valuemax={carry.length}
                  aria-valuenow={ready}
                >
                  <span style={{ width: `${(ready / carry.length) * 100}%` }} />
                </span>
                {t("{done} / {total} 준비함", {
                  done: ready,
                  total: carry.length,
                })}
              </span>
            )}
          </div>
          {carry.length ? (
            <CarryList
              items={carry}
              moreHref={`${base}/meetings/${next.id}?tab=prepare`}
              disabled={disabled}
              onToggle={toggle}
            />
          ) : (
            <Blank icon="plus" to={`${base}/meetings/${next.id}?tab=prepare`}>
              {t("할 일이나 질문 추가")}
            </Blank>
          )}
        </section>
        <SaidColumn base={base} previous={previous} meetings={meetings} />
      </div>
    </section>
  );
}

/**
 * 다음 미팅이 없을 때. 채워진 카드와 같은 틀(날짜 칸 · 글 · 파란 단추, 아래 칸)을 그대로 씁니다.
 * 첫 연구면 시작하는 길 셋, 지난 기록이 있으면 길 둘과 지난 미팅 피드백을 둡니다.
 */
function NoMeetingCard({
  base,
  meetings,
  previous,
  disabled,
}: {
  base: string;
  meetings: Meeting[];
  previous?: Meeting;
  disabled: boolean;
}) {
  const first = meetings.length === 0;
  const ways: {
    kind: StartKind;
    to: string;
    icon: string;
    title: string;
    note: string;
  }[] = [
    {
      kind: "record",
      to: `${base}/meetings?new=1&intent=record`,
      icon: "mic",
      title: t("녹음 시작"),
      note: t("녹음하면 글로 옮겨 적어요"),
    },
    {
      kind: "written",
      to: `${base}/meetings?new=1&intent=written`,
      icon: "file",
      title: t("서면 피드백 붙여넣기"),
      note: t("메일이나 카톡으로 받은 의견을 붙여 넣어요"),
    },
    ...(first
      ? [
          {
            kind: "review" as const,
            to: `${base}/meetings?new=review`,
            icon: "send",
            title: t("첫 원고 검토 요청하기"),
            note: t("쓴 글을 교수님께 보내요"),
          },
        ]
      : []),
  ];
  return (
    <section
      className="hm-card workspace-paper hm-meeting"
      aria-labelledby="hm-next-heading"
    >
      <div className="hm-meeting-top">
        <DateTile date={null} />
        <div className="hm-meeting-copy">
          <h2 id="hm-next-heading" className="hm-meeting-title">
            {t("미팅을 잡으면 준비할 것을 모아 드려요")}
          </h2>
          <p className="hm-meeting-goal">{t("날짜와 목표만 적으면 돼요.")}</p>
        </div>
        <LeadButton
          label={t("다음 미팅 잡기")}
          href={`${base}/meetings?new=1`}
          kind="create_meeting"
          disabled={disabled}
        />
      </div>
      <div className="hm-meeting-cols" data-first={first || undefined}>
        {!disabled && (
          <section className="hm-col" aria-labelledby="hm-ways-heading">
            <div className={first ? "sr-only" : "hm-col-head"}>
              <h3 id="hm-ways-heading">{t("기록 남기기")}</h3>
            </div>
            <ul className="hm-ways">
              {ways.map((way) => (
                <li key={way.to}>
                  <Link to={way.to}>
                    {first ? (
                      <StartArt kind={way.kind} />
                    ) : (
                      <span className="hm-way-icon" aria-hidden="true">
                        <Icon name={way.icon} variant="fill" size={20} />
                      </span>
                    )}
                    <span className="hm-way-text">
                      <strong>{way.title}</strong>
                      <small>{way.note}</small>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {!first && (
          <SaidColumn base={base} previous={previous} meetings={meetings} />
        )}
      </div>
    </section>
  );
}

function CarryList({
  items,
  moreHref,
  disabled,
  onToggle,
}: {
  items: CarryItem[];
  moreHref: string;
  disabled: boolean;
  onToggle(id: string): void;
}) {
  const today = seoulToday();
  const { rows, rest } = useBriefRows(
    items,
    (item) => item.id,
    (item) => !item.ready,
  );
  return (
    <ul className="hm-carry">
      {rows.map((item) => (
        <li
          key={`${item.kind}:${item.id}`}
          className="hm-row"
          data-done={item.ready || undefined}
        >
          <Checkbox
            checked={item.ready}
            disabled={disabled}
            aria-label={t("{title} 준비함", { title: item.title })}
            onCheckedChange={() => onToggle(item.id)}
          />
          <Link
            className="hm-row-title"
            to={`?detail=${item.kind}:${item.id}`}
            title={item.title}
          >
            {item.title}
          </Link>
          <CarryEnd item={item} today={today} />
        </li>
      ))}
      {rest > 0 && (
        <li>
          <Link className="hm-rest" to={moreHref}>
            {t("외 {count}개", { count: rest })}
          </Link>
        </li>
      )}
    </ul>
  );
}

/** 줄 오른쪽 끝: 할 일은 남은 날, 질문은 질문이라는 표시 */
function CarryEnd({ item, today }: { item: CarryItem; today: string }) {
  if (item.kind === "question")
    return <span className="hm-row-end">{t("질문")}</span>;
  if (item.task.status === "done")
    return <span className="hm-row-end">{t("완료")}</span>;
  const due = taskDueView(item.task.dueDate, today, part("due"));
  return due ? (
    <span className="hm-row-end" data-tone={due.overdue ? "late" : undefined}>
      {due.text}
    </span>
  ) : null;
}

function SaidColumn({
  base,
  previous,
  meetings,
}: {
  base: string;
  previous?: Meeting;
  meetings: Meeting[];
}) {
  const { data } = useWorkspace();
  const written = previous?.recordType === "written";
  const said = lastSaid(previous, data.feedback, meetings);
  const again = feedbackNeedingRevision(
    said.map((item) => item.feedback),
    data,
  );
  const { rows, rest } = useBriefRows(
    said,
    (item) => item.feedback.id,
    (item) => item.state === "left" || again.has(item.feedback.id),
  );
  return (
    <section className="hm-col" aria-labelledby="hm-said-heading">
      <div className="hm-col-head">
        <h3 id="hm-said-heading">
          {written ? t("받은 서면 피드백") : t("지난 미팅 피드백")}
        </h3>
        {previous && (
          <Link
            className="hm-more"
            to={`${base}/meetings/${previous.id}`}
            title={previous.title}
          >
            {written
              ? formatDate(previous.date, { month: "long", day: "numeric" })
              : t("제{ordinal}차", {
                  ordinal: meetingOrdinal(previous, meetings),
                })}
          </Link>
        )}
      </div>
      {rows.length ? (
        <ol className="hm-said">
          {rows.map((item) => (
            <SaidRow
              key={item.feedback.id}
              item={item}
              again={again.has(item.feedback.id)}
            />
          ))}
          {rest > 0 && previous && (
            <li>
              <Link
                className="hm-rest"
                to={`${base}/meetings/${previous.id}?tab=organize`}
              >
                {t("외 {count}개", { count: rest })}
              </Link>
            </li>
          )}
        </ol>
      ) : (
        <Blank icon="feedback">
          {previous
            ? t("지난 미팅에서 나온 피드백이 없어요.")
            : t("첫 미팅이 끝나면 여기에 모여요.")}
        </Blank>
      )}
    </section>
  );
}

function SaidRow({ item, again }: { item: SaidItem; again: boolean }) {
  const { data } = useWorkspace();
  const { feedback } = item;
  const tasks = data.tasks.filter(
    (task) => task.feedbackIds.includes(feedback.id) && !task.archivedAt,
  );
  return (
    <li data-state={item.state}>
      <Link
        className="hm-row hm-said-row"
        // 항목 상세는 지금 화면(홈) 위에 덮어 엽니다(02 §4.3).
        to={`?detail=feedback:${feedback.id}`}
        title={feedback.title}
      >
        <FeedbackStateIcon
          status={feedback.status}
          done={tasks.filter((task) => task.status === "done").length}
          total={tasks.length}
        />
        <span className="hm-row-title hm-said-text">{feedback.title}</span>
        <span className="hm-row-end" data-tone={again ? "again" : undefined}>
          {again
            ? responseLabels.changes_requested
            : feedbackLabels[feedback.status]}
        </span>
      </Link>
    </li>
  );
}

/**
 * 보일 줄을 고릅니다. 여섯 줄까지는 모두 보이고, 넘으면 남은 것을 먼저 다섯 줄 두고 나머지는 수로 적어요.
 * 고른 줄은 목록이 바뀔 때만 다시 골라서, 체크해도 그 줄이 사라지거나 자리를 옮기지 않습니다.
 */
function useBriefRows<T>(
  items: T[],
  id: (item: T) => string,
  isOpen: (item: T) => boolean,
): { rows: T[]; rest: number } {
  const key = items.map(id).join("|");
  const picked = useMemo(
    () =>
      new Set(
        (items.length > BRIEF_MAX
          ? topRows(items, BRIEF_MAX - 1, isOpen)
          : items
        ).map(id),
      ),
    // 목록이 같으면(체크만 바뀌면) 고른 줄을 그대로 둡니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );
  const rows = items.filter((item) => picked.has(id(item)));
  return { rows, rest: items.length - rows.length };
}

/** 비어 있는 칸: 그림과 짧은 말. `to`가 있으면 그 자리에서 채울 수 있다는 뜻으로 점선 칸이 됩니다. */
export function Blank({
  icon,
  to,
  children,
}: {
  icon: string;
  to?: string;
  children: ReactNode;
}) {
  const body = (
    <>
      <Icon name={icon} size={20} />
      <span>{children}</span>
    </>
  );
  return to ? (
    <Link className="hm-blank" to={to}>
      {body}
    </Link>
  ) : (
    <p className="hm-blank">{body}</p>
  );
}

/** 주 행동 버튼. 화면의 유일한 파란 채움 버튼입니다(03 §3). */
function LeadButton({
  label,
  href,
  icon,
  kind,
  disabled,
}: {
  label: string;
  href: string;
  icon?: string;
  kind?: string;
  disabled: boolean;
}) {
  if (disabled)
    return (
      <Button
        className="rh-lead-action"
        disabled
        title={t("보관한 연구예요. 복원하면 고칠 수 있어요.")}
      >
        {label}
      </Button>
    );
  return (
    <Button className="rh-lead-action" fullWidth="mobile" asChild>
      <Link to={href} data-action={kind}>
        {icon && <Icon name={icon} variant="fill" size={18} />}
        {label}
      </Link>
    </Button>
  );
}

/** 날짜 칸: 월 띠와 날짜(시안 A). 날짜가 없으면 같은 크기의 점선 자리에 달력 그림을 둡니다. */
function DateTile({ date }: { date: string | null }) {
  if (!date)
    return (
      <div className="hm-date-tile" data-empty aria-hidden="true">
        <Icon name="calendar" variant="fill" size={24} />
      </div>
    );
  return (
    <div className="hm-date-tile" aria-hidden="true">
      <span className="hm-date-month">
        {formatDate(date, { month: "short" })}
      </span>
      <strong>{Number(date.slice(8, 10))}</strong>
    </div>
  );
}
