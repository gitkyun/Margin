import { SearchField } from "@/components/ui/input";
import { usePaper } from "@/components/margin/Paper";
import { t } from "@/lib/i18n";
import {
  RowContextMenu,
  RowMoreMenu,
  rowMenuLabel,
  type RowAction,
} from "@/components/row-actions/RowActions";
import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { undoToast } from "@/lib/undo-toast";
import { useWorkspace } from "@/lib/workspace";
import { toast } from "sonner";
import { friendlyError } from "@/lib/supabase";
import { useOptionalRecorder } from "@/components/recording/RecordingProvider";
import { seoulToday, selectNextMeeting } from "@/lib/home-meeting";
import { koreanScore } from "@/lib/hangul-search";
import { formatClock } from "@/lib/time-format";
import { formatDate, kstDateKey, meetingLabels, type Meeting } from "@/lib/domain";
import { unreadReviewNotifications } from "@/lib/notifications";
import {
  recordGroups,
  type RecordFilter,
  type RecordGroup,
  type RecordRow,
} from "@/lib/record-view";
import { useNavigate } from "react-router-dom";
import { Segments } from "@/components/experience";
import { parseReviewShare, reviewMatchesShare } from "@/lib/results-section";
import { ResultsSection } from "./ResultsSection";
import { reviewListProgress } from "@/lib/review-progress";
import { canEditResearch } from "@/lib/review-permissions";
import { HiddenFileInput } from "@/components/ui/file-upload";
import "./record-list.css";
import { handleListKeys } from "@/lib/list-keys";
import { part } from "@/parts/store";

const FILTERS: RecordFilter[] = ["all", "open", "written", "review", "poll"];

const SOURCE_LABELS: Record<string, string> = {
  kakao: t("카톡"),
  email: t("메일"),
  doc_comment: t("문서 댓글"),
  note: t("메모"),
  file: t("파일"),
  other: t("기타"),
};

function filterLabel(filter: RecordFilter): string {
  return {
    all: t("전체"),
    open: t("할 일이 남은 기록"),
    written: t("서면 피드백"),
    review: t("검토 요청"),
    poll: t("시간 조율"),
  }[filter];
}

function groupLabel(group: RecordGroup, today: string): string {
  switch (group.label.kind) {
    case "now":
      return t("지금");
    case "upcoming":
      return t("예정");
    case "polls-past":
      return t("지난 조율");
    case "month": {
      const [year, month] = (group.label.month ?? "").split("-").map(Number);
      return year && year !== Number(today.slice(0, 4))
        ? t("{year}년 {month}월", { year, month })
        : t("{month}월", { month });
    }
  }
}

/**
 * 미팅 화면의 기록 목록(IA v2 04 §2). 미팅·서면 피드백·검토 요청·시간 조율이 한 목록에 모입니다.
 * 묶음과 순서는 `lib/record-view.ts`(08 §4.2).
 */
export function RecordList({
  onImport,
  collapsible = false,
}: {
  collapsible?: boolean;
  /** 파일에서 가져오기(04 §7.3). 고른 파일을 미팅 화면에 넘깁니다. */
  onImport?(file: File): void;
} = {}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const searchBox = useRef<HTMLDivElement>(null);
  const { researchId = "", meetingId } = useParams();
  const paper = usePaper();
  const [compact, setCompact] = useState<boolean>();
  // 부분 시안: 목록 머리(1 찾기를 돋보기로 접음 · 2 글자 단추) · 묶음 머리(2 개수 · 3 접기)
  const headLook = part("meeting-list-head");
  const groupLook = part("meeting-group");
  const [searchOpen, setSearchOpen] = useState(false);
  const [closedGroups, setClosedGroups] = useState<ReadonlySet<string>>(new Set());
  const { data, user, save, remove } = useWorkspace();
  const recorder = useOptionalRecorder();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const today = seoulToday();
  const raw = params.get("type") as RecordFilter | null;
  // 보관함은 종류·취소 보기와 함께 쓰지 않아요. 주소에 함께 있어도 보관함만 보여 칩과 목록이 어긋나지 않게 합니다.
  const showArchived = params.get("archived") === "1";
  const filter: RecordFilter = !showArchived && raw && FILTERS.includes(raw) ? raw : "all";
  const query = params.get("q") ?? "";
  const showCancelled = !showArchived && params.get("cancelled") === "1";
  const archived = data.meetings
    .filter((item) => item.researchId === researchId && item.archivedAt)
    .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
  // 보관함에서도 찾기 칸은 보관한 기록 안에서 찾아요.
  const archivedShown = query
    ? archived.filter((item) => koreanScore(item.title, query) > 0)
    : archived;
  const base = `/r/${researchId}`;
  const research = data.researches.find((item) => item.id === researchId);
  const next = selectNextMeeting(
    data.meetings.filter((item) => item.researchId === researchId),
    research?.nextMeetingId,
  );
  const unread = new Set(
    unreadReviewNotifications(data, user, researchId).map(
      (event) => event.requestId,
    ),
  );
  const recordingId =
    // 녹음을 마치고 아직 저장하지 않은 기록도 '저장 전'으로 보여야 다시 찾아갈 수 있어요.
    recorder?.session?.researchId === researchId && recorder.state !== "idle"
      ? recorder.session.meetingId
      : null;
  // 검토 보기의 검토 요청 줄 보조 필터(04 §2.4): 전체 | 공유 중 | 공유 중지
  const share = parseReviewShare(params.get("share"));
  const allGroups = recordGroups({
    researchId,
    today,
    meetings: data.meetings,
    reviews: data.reviews,
    polls: data.polls,
    feedback: data.feedback,
    decisions: data.decisions,
    questions: data.questions,
    tasks: data.tasks,
    recordingId,
    filter,
    query,
    showCancelled,
    matches: (text, q) => koreanScore(text, q) > 0,
  });
  // 검토 요청만 볼 때는 같은 달 안에서 고칠 요청을 먼저 둡니다.
  const progressById = new Map<string, ReturnType<typeof reviewListProgress>>();
  const groups = filter === "review"
    ? allGroups
        .map((group) => {
          const changes: RecordRow[] = [];
          const rest: RecordRow[] = [];
          for (const row of group.rows) {
            if (row.kind !== "review" || !reviewMatchesShare(row.review, share)) continue;
            const progress = reviewListProgress(data, row.id);
            progressById.set(row.id, progress);
            if (row.review.status === "shared" && progress.state === "changes") {
              changes.push(row);
            } else {
              rest.push(row);
            }
          }
          return { ...group, rows: [...changes, ...rest] };
        })
        .filter((group) => group.rows.length > 0)
    : allGroups;

  // 기록이 하나도 없는 연구. 오른쪽 칸이 첫 할 일을 안내하므로 목록은 같은 말과 거르기를 되풀이하지 않아요.
  const blank =
    !groups.length && !query && filter === "all" && !showCancelled &&
    !showArchived && !archived.length;
  // 같은 필터 결과의 회차만 날짜로 줄여 표시합니다. 검색·검토·보관 중에는 원래 목록을 유지합니다.
  const canFold = collapsible && !!meetingId && !showArchived && !query &&
    filter === "all" && groups.some((group) =>
      group.rows.some((row) => row.kind === "meeting" && row.id === meetingId),
    );
  const folded = canFold && (compact ?? paper !== "off");
  // 1번 머리: 찾기 칸은 돋보기를 누르거나 찾는 말·보기 조건이 있을 때만 펼쳐요.
  const nothingYet = !allGroups.length && !query && filter === "all" && !showCancelled;
  const searchShown =
    headLook !== 1 || searchOpen || !!query || filter !== "all" || showCancelled;
  function openSearch() {
    if (searchShown && headLook === 1 && !query) {
      setSearchOpen(false);
      return;
    }
    setSearchOpen(true);
  }
  // 돋보기로 펼치면 칸이 보인 뒤 글자 커서를 옮겨요.
  useEffect(() => {
    if (searchOpen)
      searchBox.current
        ?.querySelector<HTMLInputElement>(".record-list-search input")
        ?.focus();
  }, [searchOpen]);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function archive(meeting: Meeting) {
    if (busyId === meeting.id) return;
    setBusyId(meeting.id);
    try {
      const undo = await remove("meetings", meeting.id);
      if (meeting.id === meetingId) navigate(`${base}/meetings`);
      undoToast(t("보관했어요."), undo, t("복원했어요."));
    } catch (error) {
      toast.error(friendlyError(error));
    } finally {
      setBusyId((current) => (current === meeting.id ? null : current));
    }
  }
  async function restore(meeting: Meeting) {
    if (busyId === meeting.id) return;
    setBusyId(meeting.id);
    try {
      const current =
        data.meetings.find((item) => item.id === meeting.id) ?? meeting;
      await save("meetings", { ...current, archivedAt: undefined });
      toast.success(t("복원했어요."));
    } catch (error) {
      toast.error(friendlyError(error));
    } finally {
      setBusyId((current) => (current === meeting.id ? null : current));
    }
  }

  function set(key: string, value: string | null) {
    const rest = new URLSearchParams(params);
    if (value) rest.set(key, value);
    else rest.delete(key);
    // 보관한 기록은 따로 보는 목록이에요. 들어가면 종류·취소 보기를 비우고,
    // 보관함에서 다른 보기를 고르면 보관함에서 나와 그 보기를 보여 줘요(칩·주소·목록이 늘 같게).
    if (key === "archived" && value) {
      rest.delete("type");
      rest.delete("cancelled");
      rest.delete("share");
    } else if ((key === "type" || key === "cancelled") && rest.has("archived")) {
      // 보관함에서 나올 때는 보관함에서 보이지 않던 보기 값을 남기지 않아요(고른 보기 하나만 켜져요).
      rest.delete("archived");
      rest.delete(key === "type" ? "cancelled" : "type");
      rest.delete("share");
    }
    setParams(rest, { replace: true });
  }

  return (
    <nav
      className="record-list"
      data-compact={folded || undefined}
      data-filter={filter}
      aria-label={t("기록 목록")}
      onKeyDown={handleListKeys}
    >
      {/* 시안 A: "미팅" 제목과 아이콘 단추 셋(기록 추가 · 보기 고르기 · 목록 접기). */}
      <div className="record-index-head">
        {collapsible && !meetingId && (
          <h1 className="meetings-page-head page-title">{t("미팅")}</h1>
        )}
        <h2>{t("미팅")}</h2>
        <div className="record-index-tools">
          {!folded && (
            <>
              {headLook === 1 && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="record-list-search-toggle"
                  aria-label={searchShown && !query ? t("찾기 닫기") : t("기록에서 찾기")}
                  aria-expanded={searchShown}
                  onClick={openSearch}
                >
                  <Icon name="search" size={18} />
                </Button>
              )}
              <DropdownMenu>
                <DropdownMenuTrigger>
                  {headLook === 2 ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      className="record-list-add"
                      aria-label={t("기록 추가")}
                    >
                      <Icon name="plus" size={16} />
                      {t("추가")}
                    </Button>
                  ) : (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="record-list-add"
                      aria-label={t("기록 추가")}
                      title={t("기록 추가")}
                    >
                      <Icon name="plus" size={18} />
                    </Button>
                  )}
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" label={t("기록 추가")}>
                  <DropdownMenuItem
                    onSelect={() => navigate(`${base}/meetings?new=1&intent=record`)}
                  >
                    <Icon name="mic" size={16} />
                    {t("녹음 시작")}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() => navigate(`${base}/meetings?new=written`)}
                  >
                    <Icon name="file" size={16} />
                    {t("서면 피드백 붙여넣기")}
                  </DropdownMenuItem>
                  {onImport && (
                    <DropdownMenuItem onSelect={() => fileInput.current?.click()}>
                      <Icon name="upload" size={16} />
                      {t("파일에서 가져오기")}
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem
                    onSelect={() => navigate(`${base}/meetings?new=1`)}
                  >
                    <Icon name="calendar" size={16} />
                    {t("다음 미팅 잡기")}
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => navigate("?type=poll&new=poll")}>
                    <Icon name="clock" size={16} />
                    {t("시간 조율")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              {/* 종류 거르기·취소한 미팅·보관함·달력은 보기 메뉴 하나에 모아요. */}
              {!blank && (
              <DropdownMenu value={showArchived ? undefined : filter}>
                <DropdownMenuTrigger>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="record-list-view"
                    aria-label={t("기록 보기 방식")}
                    title={t("기록 보기 방식")}
                    data-active={filter !== "all" || showCancelled || showArchived || undefined}
                  >
                    <Icon name="filter" size={18} />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" label={t("기록 보기")}>
                  {FILTERS.map((value) => (
                    <DropdownMenuItem
                      key={value}
                      value={value}
                      onSelect={() => set("type", value === "all" ? null : value)}
                    >
                      {value === "review" && unread.size > 0
                        ? `${filterLabel(value)} •`
                        : filterLabel(value)}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={() => set("cancelled", showCancelled ? null : "1")}
                  >
                    {showCancelled ? t("취소한 미팅 숨기기") : t("취소한 미팅 보기")}
                  </DropdownMenuItem>
                  {!showArchived && archived.length > 0 && (
                    <DropdownMenuItem onSelect={() => set("archived", "1")}>
                      {t("보관한 기록 {count}개", { count: archived.length })}
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem
                    onSelect={() => navigate(`${base}/flow?tab=calendar`)}
                  >
                    {t("연구 달력 보기")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              )}
            </>
          )}
          {canFold && (
            <Button
              variant="ghost"
              size="icon-sm"
              className="record-list-fold"
              aria-expanded={!folded}
              aria-label={folded ? t("회차 목록 펼치기") : t("회차 목록 접기")}
              title={folded ? t("회차 목록 펼치기") : t("회차 목록 접기")}
              onClick={() => setCompact(!folded)}
            >
              <Icon name={folded ? "chevrons-right" : "chevrons-left"} size={18} />
            </Button>
          )}
        </div>
      </div>
      {folded && (
        <div className="record-date-index">
          {groups.flatMap((group) => group.rows.map((row) => {
            if (row.kind === "review" && paper !== "off") {
              const date = kstDateKey(row.review.createdAt);
              const label = [formatDate(date), t("검토 요청"), row.review.title].join(" · ");
              return (
                <Link key={row.id} className="record-line record-review-date"
                  to={`/reviews/${row.id}`} title={label} aria-label={label}>
                  <small>{formatDate(date, { month: "short" })}</small>
                  <strong>{Number(date.slice(8, 10))}</strong>
                  <small>{t("검토")}</small>
                </Link>
              );
            }
            if (row.kind === "review")
              return (
                <Link key={row.id} className="record-line" to={`/reviews/${row.id}`}
                  title={t("검토 요청 · {title}", { title: row.review.title })}
                  aria-label={t("검토 요청 · {title}", { title: row.review.title })}>
                  <Icon name="send" size={18} />
                </Link>
              );
            if (row.kind !== "meeting") return null;
            const { id, date, title, time } = row.meeting;
            const label = [date ? formatDate(date) : t("날짜 미정"), date && time ? formatClock(time) : null, title].filter(Boolean).join(" · ");
            return (
              <Link key={id} className="record-line" to={base + "/meetings/" + id}
                aria-current={id === meetingId ? "page" : undefined}
                title={label} aria-label={label}>
                {date ? (
                  <>
                    <small>{formatDate(date, { month: "short" })}</small>
                    <strong>{Number(date.slice(8, 10))}</strong>
                  </>
                ) : <Icon name="calendar" size={16} />}
              </Link>
            );
          }))}
        </div>
      )}
      <div
        className="record-list-top"
        ref={searchBox}
        // 찾을 기록이 하나도 없으면 찾기 칸도 두지 않아요(LST-04).
        hidden={folded || !searchShown || nothingYet}
        onKeyDown={(event) => {
          if (headLook === 1 && event.key === "Escape" && !query) {
            setSearchOpen(false);
            // 닫힌 칸에 초점이 남지 않게 돋보기 단추로 돌려요.
            event.currentTarget
              .closest(".record-list")
              ?.querySelector<HTMLElement>(".record-list-search-toggle")
              ?.focus();
          }
        }}
      >
        <HiddenFileInput
          ref={fileInput}
          accept=".txt,.md,text/plain,text/markdown"
          onFiles={(files) => onImport?.(files[0])}
        />
        <SearchField
          className="record-list-search"
          width="100%"
          value={query}
          aria-label={t("기록에서 찾기")}
          placeholder={t("기록에서 찾기")}
          onChange={(event) => set("q", event.target.value || null)}
        />
        {(filter !== "all" || showCancelled) && (
          <div className="record-list-filter" aria-label={t("지금 보기")} role="group">
            {filter !== "all" && (
              <span className="record-list-chip">
                {filterLabel(filter)}
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={t("보기 끄기")}
                  onClick={() => set("type", null)}
                >
                  <Icon name="close" size={14} />
                </Button>
              </span>
            )}
            {showCancelled && (
              <span className="record-list-chip">
                {t("취소한 미팅 포함")}
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={t("취소한 미팅 숨기기")}
                  onClick={() => set("cancelled", null)}
                >
                  <Icon name="close" size={14} />
                </Button>
              </span>
            )}
          </div>
        )}
      </div>
      {showArchived ? (
        <div className="record-list-groups" hidden={folded}>
          <section aria-label={t("보관한 기록")}>
            <div className="record-list-archived-head">
              <h3>{t("보관한 기록")}</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => set("archived", null)}
              >
                {t("목록으로")}
              </Button>
            </div>
            <ul>
              {archivedShown.map((meeting) => (
                <li key={meeting.id} className="record-line-row">
                  <span className="record-line">
                    <Icon
                      name={
                        meeting.recordType === "written" ? "file" : "calendar"
                      }
                      size={16}
                    />
                    <span className="record-line-copy">
                      <strong>{meeting.title}</strong>
                      <small>{formatDate(meeting.date)}</small>
                    </span>
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={busyId === meeting.id}
                    onClick={() => void restore(meeting)}
                  >
                    {t("복원")}
                  </Button>
                </li>
              ))}
            </ul>
            {!archivedShown.length && (
              <p className="record-list-empty">
                {archived.length ? t("조건에 맞는 기록이 없어요.") : t("보관한 기록이 없어요.")}
              </p>
            )}
          </section>
        </div>
      ) : (
        <div className="record-list-groups" hidden={folded}>
          {filter === "poll" && (
            // 시간 조율 보기(예전 연구 흐름의 시간 조율 탭, 07 §4)에서 바로 새 조율을 엽니다.
            <div className="record-results-actions">
              <Button variant="outline" size="sm" asChild>
                <Link to="?type=poll&new=poll">
                  <Icon name="clock" variant="fill" size={15} />
                  {t("시간 조율 시작")}
                </Link>
              </Button>
            </div>
          )}
          {filter === "review" && (
            <>
              {/* 요청이 하나도 없으면 본문 카드의 큰 단추가 그 일을 해요. */}
              {!!groups.length && canEditResearch(research, user.id, data) && (
                <div className="record-results-actions">
                  <Button variant="outline" size="sm" asChild>
                    <Link to="?type=review&new=review">
                      <Icon name="plus" size={15} />
                      {t("검토 요청")}
                    </Link>
                  </Button>
                </div>
              )}
              {/* 중지한 요청이 있을 때만 나눠 볼 것이 생겨요. */}
              {(share !== "all" ||
                data.reviews.some(
                  (review) =>
                    review.researchId === researchId &&
                    review.status === "stopped",
                )) && (
                <Segments
                  value={share}
                  onChange={(value) =>
                    set("share", value === "all" ? null : value)
                  }
                  label={t("검토 요청 보기")}
                  size="small"
                  fill
                  options={[
                    { value: "all", label: t("전체") },
                    { value: "shared", label: t("공유 중") },
                    { value: "stopped", label: t("공유 중지") },
                  ]}
                />
              )}
            </>
          )}
          {groups.map((group) => {
            const closed = groupLook === 3 && closedGroups.has(group.key);
            return (
            <section key={group.key} aria-label={groupLabel(group, today)}>
              {groupLook === 3 ? (
                <h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="record-group-toggle"
                    aria-expanded={!closed}
                    onClick={() =>
                      setClosedGroups((current) => {
                        const next = new Set(current);
                        if (next.has(group.key)) next.delete(group.key);
                        else next.add(group.key);
                        return next;
                      })
                    }
                  >
                    <Icon name="chevron-down" size={14} />
                    {groupLabel(group, today)}
                    <span className="record-group-count">{group.rows.length}</span>
                  </Button>
                </h3>
              ) : (
                <h3>
                  {groupLabel(group, today)}
                  {groupLook === 2 && (
                    <span className="record-group-count">{group.rows.length}</span>
                  )}
                </h3>
              )}
              <ul hidden={closed}>
                {group.rows.map((row) => {
                  const actions =
                    row.kind === "meeting"
                      ? meetingRowActions({
                          href: `${base}/meetings/${row.meeting.id}`,
                          onOpen: () =>
                            navigate(`${base}/meetings/${row.meeting.id}`),
                          onEdit: () =>
                            navigate(
                              `${base}/meetings/${row.meeting.id}?edit=info`,
                            ),
                          onArchive: () => void archive(row.meeting),
                          onPrepare: () =>
                            navigate(
                              `${base}/meetings/${row.meeting.id}?tab=prepare`,
                            ),
                        })
                      : [];
                  return (
                    <RowContextMenu
                      key={`${row.kind}:${row.id}`}
                      actions={actions}
                    >
                      <li className="record-line-row">
                        <RecordLine
                          row={row}
                          base={base}
                          selected={
                            row.kind === "meeting" && row.id === meetingId
                          }
                          isNext={row.kind === "meeting" && row.id === next?.id}
                          unread={row.kind === "review" && unread.has(row.id)}
                          reviewProgress={progressById.get(row.id)}
                          data={data}
                        />
                        {row.kind === "meeting" && (
                          <span className="record-line-menu">
                            <RowMoreMenu
                              label={rowMenuLabel(row.meeting.title)}
                              actions={actions}
                            />
                          </span>
                        )}
                      </li>
                    </RowContextMenu>
                  );
                })}
              </ul>
            </section>
            );
          })}
          {!groups.length && (filter !== "review" || !!query || share !== "all") && (
            <div className="record-list-empty-box" data-blank={blank || undefined}>
              <p className="record-list-empty">
                {query || filter !== "all"
                  ? t("조건에 맞는 기록이 없어요.")
                  : t("아직 기록이 없어요.")}
              </p>
              {!query && filter === "all" && (
                <span className="record-list-empty-add">
                  <Button variant="outline" size="sm" asChild>
                    <Link to={`${base}/meetings?new=1`}>
                      <Icon name="plus" size={15} />
                      {t("미팅 만들기")}
                    </Link>
                  </Button>
                </span>
              )}
            </div>
          )}
          {filter === "review" && <ResultsSection researchId={researchId} />}
        </div>
      )}
      {/* 시안 A: 목록 맨 아래 구분선 뒤 검토 요청 입구. 보관한 연구·편집 권한이 없으면 두지 않아요. */}
      {filter !== "review" && canEditResearch(research, user.id, data) && (
        <div className="record-list-foot" hidden={folded}>
          <Button
            variant="ghost"
            size="sm"
            className="record-list-review"
            onClick={() => navigate("?type=review&new=review")}
          >
            <Icon name="send" size={16} />
            {t("검토 요청")}
          </Button>
        </div>
      )}
    </nav>
  );
}

function RecordLine({
  row,
  base,
  selected,
  isNext,
  unread,
  reviewProgress,
  data,
}: {
  row: RecordRow;
  base: string;
  selected: boolean;
  isNext: boolean;
  unread: boolean;
  reviewProgress?: ReturnType<typeof reviewListProgress>;
  data: ReturnType<typeof useWorkspace>["data"];
}) {
  const captureState = useOptionalRecorder()?.state;
  // 녹음은 마쳤지만 아직 저장하지 않았으면 '녹음 중'이 아니에요.
  const unsaved = captureState === "review" || captureState === "uploading";
  const paused = captureState === "paused" || unsaved;
  if (row.kind === "review") {
    // 항목마다 최근 차수의 응답만 셉니다(QA-42).
    const progress = reviewProgress ?? reviewListProgress(data, row.review.id);
    // 첫 원고의 1차 응답만 결과 이름(원고 확인 / 수정 의견 있음)으로 보여요. 2차부터는 수정본 말을 써요.
    const round = Math.max(
      1,
      ...data.rounds
        .filter((item) => item.requestId === row.review.id)
        .map((item) => item.number),
    );
    const manuscript = !!row.review.firstManuscript && round === 1;
    // 좁은 줄이라 결과를 먼저, 보낸 날을 뒤에 적어요. '공유 중'은 늘 그런 상태라 적지 않아요.
    const state =
      row.review.status === "stopped"
        ? t("공유 중지")
        : row.review.status === "draft"
          ? t("초안")
          : progress.state === "changes"
            ? manuscript
              ? t("수정 의견 있음")
              : t("추가 수정 필요")
            : progress.state === "confirmed"
              ? manuscript
                ? t("원고 확인")
                : t("수정 내용 확인")
              : progress.state === "partial"
                ? t("검토 {answered}/{total}", {
                    answered: progress.answered,
                    total: progress.total,
                  })
                : t("검토 전");
    return (
      <Link
        className="record-line record-review"
        data-state={row.review.status === "shared" ? progress.state : undefined}
        to={`/reviews/${row.review.id}`}
      >
        {/* 미팅과 섞인 목록에서만 종류를 알리는 그림(보내기)을 둡니다. */}
        {!reviewProgress && <Icon name="send" size={16} />}
        <span className="record-line-copy">
          <strong>{row.review.title}</strong>
          <small>
            <span>{state}</span> ·{" "}
            {formatDate(kstDateKey(row.review.createdAt), {
              month: "long",
              day: "numeric",
            })}
          </small>
        </span>
        {unread && (
          <span
            className="record-line-dot"
            role="img"
            aria-label={t("안 읽은 의견")}
          />
        )}
      </Link>
    );
  }
  if (row.kind === "poll") {
    const answered = row.poll.participants.filter(
      (person) => person.available.length > 0,
    ).length;
    return (
      <Link className="record-line" to={`/schedule/${row.poll.id}`}>
        <Icon name="clock" size={16} />
        <span className="record-line-copy">
          <strong>{row.poll.title}</strong>
          <small>
            {row.poll.status === "open"
              ? t("조율 중 · {total}명 중 {answered}명 응답", {
                  total: row.poll.participants.length,
                  answered,
                })
              : row.poll.status === "confirmed"
                ? t("확정")
                : t("취소")}
          </small>
        </span>
      </Link>
    );
  }
  const { meeting, state, remaining } = row;
  // 잠시 멈춘 녹음은 빨간 점과 '녹음 중' 대신 회색 점과 '일시정지'로 보여 줘요(N126).
  const liveLabel = unsaved
    ? t("저장 전")
    : paused
      ? t("일시정지")
      : t("녹음 중");
  const written = meeting.recordType === "written";
  const hasRecording = data.recordings.some(
    (recording) => recording.meetingId === meeting.id && !recording.archivedAt,
  );
  // 녹음도 메모도 없이 끝난 기록을 '메모'라고 적지 않아요.
  const kept = hasRecording
    ? t("녹음")
    : meeting.memo.trim()
      ? t("메모")
      : meetingLabels.recorded;
  const date = formatDate(meeting.date);
  const sub =
    state === "recording"
      ? liveLabel
      : state === "cancelled"
        ? t("{date} · 취소", { date })
        : state === "unrecorded"
          ? t("{date} · 기록 없음", { date })
          : state === "preparing"
            ? meeting.date
              ? t("{date} · 준비 중", {
                  date: `${date}${meeting.time ? ` ${formatClock(meeting.time)}` : ""}`,
                })
              : t("날짜 미정 · 준비 중")
            : written
              ? `${date} · ${SOURCE_LABELS[meeting.sourceLabel ?? "other"] ?? t("서면 피드백")}`
              : `${date} · ${kept}`;
  const icon =
    state === "recording"
      ? null
      : written
        ? "file"
        : state === "recorded"
          ? hasRecording
            ? "mic"
            : "edit"
          : "calendar";
  // 부분 시안 1·3: 아이콘 대신 날짜 열, 아래 줄은 날짜를 뺀 짧은 상태(시각 · 준비 중 등).
  const look = part("meeting-row");
  const dated = look === 1 || look === 3;
  const brief =
    look === 3 && state === "preparing"
      ? // 촘촘한 줄은 ‘예정’ 묶음이 준비 중임을 알려 주므로 시각만 둡니다.
        meeting.date && meeting.time
        ? formatClock(meeting.time)
        : ""
      : state === "recording"
      ? liveLabel
      : state === "cancelled"
        ? t("취소")
        : state === "unrecorded"
          ? t("기록 없음")
          : state === "preparing"
            ? meeting.date && meeting.time
              ? `${formatClock(meeting.time)} · ${t("준비 중")}`
              : t("준비 중")
            : written
              ? (SOURCE_LABELS[meeting.sourceLabel ?? "other"] ?? t("서면 피드백"))
              : kept;
  const leading = !icon ? (
    <span
      className="record-line-live"
      data-paused={paused || undefined}
      aria-hidden="true"
    />
  ) : dated ? (
    <span
      className="record-line-date"
      data-empty={meeting.date ? undefined : ""}
      aria-hidden="true"
    >
      {!meeting.date ? (
        <small>{t("미정")}</small>
      ) : look === 1 ? (
        <>
          <strong>{Number(meeting.date.slice(8, 10))}</strong>
          <small>{formatDate(meeting.date, { weekday: "short" })}</small>
        </>
      ) : (
        formatDate(meeting.date, { month: "numeric", day: "numeric" })
          .replace(/\.\s*/g, ".")
          .replace(/\.$/, "")
      )}
    </span>
  ) : (
    <Icon name={icon} size={16} />
  );
  return (
    <Link
      className={`record-line ${state === "cancelled" ? "is-cancelled" : ""}`}
      to={`${base}/meetings/${meeting.id}`}
      aria-current={selected ? "page" : undefined}
      data-look={look || undefined}
    >
      {leading}
      <span className="record-line-copy">
        {/* 표시(다음·할 일 n)는 제목 줄 끝에 두어 날짜 줄이 행 폭을 다 쓰게 합니다(시안 A). */}
        <span className="record-line-title">
          <strong>{meeting.title}</strong>
          {isNext && <span className="record-line-tag">{t("다음")}</span>}
          {remaining > 0 && state === "recorded" && (
            // 숫자만 두면 무엇을 세는지 알 수 없어 '할 일 n'으로 적습니다.
            <span
              className="record-line-count"
              aria-label={t("남은 할 일 {count}개", { count: remaining })}
            >
              {t("할 일 {count}", { count: remaining })}
            </span>
          )}
        </span>
        {dated ? (
          <small>
            <span className="sr-only">
              {meeting.date ? date : ""}
              {meeting.date && brief ? " · " : ""}
            </span>
            {brief}
          </small>
        ) : (
          <small>{sub}</small>
        )}
      </span>
    </Link>
  );
}

/** 줄 메뉴(04 §2.2): 열기 / 새 탭에서 열기 / 기록 정보 편집 / 보관 */
function meetingRowActions({
  href,
  onOpen,
  onEdit,
  onArchive,
  onPrepare,
}: {
  href: string;
  onPrepare(): void;
  onOpen(): void;
  onEdit(): void;
  onArchive(): void;
}): RowAction[] {
  return [
    { id: "open", label: t("열기"), icon: "calendar", onSelect: onOpen },
    {
      id: "open-tab",
      label: t("새 탭에서 열기"),
      icon: "external",
      onSelect: () => window.open(href, "_blank", "noopener"),
    },
    {
      id: "prepare",
      label: t("미팅 준비하기"),
      icon: "check",
      onSelect: onPrepare,
    },
    {
      id: "edit",
      label: t("편집"),
      icon: "edit",
      separated: true,
      onSelect: onEdit,
    },
    {
      id: "archive",
      label: t("보관"),
      icon: "trash",
      separated: true,
      onSelect: onArchive,
    },
  ];
}
