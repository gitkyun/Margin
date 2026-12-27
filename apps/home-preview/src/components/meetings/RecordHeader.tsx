import { t } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useConfirm } from "@/components/ConfirmDialog";
import { StatusBadge } from "@/components/common";
import { VisibilityField } from "@/components/experience";
import { useOptionalRecorder } from "@/components/recording/RecordingProvider";
import { undoToast } from "@/lib/undo-toast";
import { isCollaborative } from "@/lib/task-groups";
import { useWorkspace } from "@/lib/workspace";
import { friendlyError } from "@/lib/supabase";
import { formatDate, meetingLabels, type Meeting } from "@/lib/domain";
import { formatClock } from "@/lib/time-format";
import { canBeNextMeeting, seoulToday } from "@/lib/home-meeting";
import { daysUntil } from "@/lib/submission-countdown";
import { relativeDay } from "@/lib/domain";
import { useMediaQuery } from "@/lib/use-media-query";
import { queryDown } from "@/design/responsive";
import type { MeetingTab, RecordMode } from "@/lib/record-view";
import "./record-header.css";
import { part } from "@/parts/store";

const SOURCE_LABELS: Record<string, string> = {
  kakao: t("카톡"),
  email: t("메일"),
  doc_comment: t("문서 댓글"),
  note: t("메모"),
  file: t("파일"),
  other: t("기타"),
};

/** 이 기록이 보여 주는 쪽: 준비 내용 또는 기록 */
/** 지금 보고 있는 미팅 탭(D27) */
export type RecordView = MeetingTab;

/**
 * 기록 머리(IA v2 04 §3). 제목은 그 자리에서 고치고, 모드에 따라 버튼이 바뀝니다.
 * 파란 채움 버튼은 [녹음 시작] 하나뿐입니다. 준비 탭에서는 이 머리에, 기록 탭에서는 녹음 칸에 있어요.
 * [기록 완료로 바꾸기]는 메모를 적거나 녹음을 저장한 뒤에만 회색 단추로 나옵니다(REC-01).
 */
export function RecordHeader({
  paper,
  meeting,
  mode,
  view,
  onView,
  onEditInfo,
  onStartRecording,
}: {
  meeting: Meeting;
  mode: RecordMode;
  view: RecordView;
  paper?: boolean;
  onView(view: RecordView): void;
  onEditInfo(): void;
  onStartRecording(): void;
}) {
  const { data, save, saveResearch, remove } = useWorkspace();
  const [confirmDialog, confirm] = useConfirm();
  const [busy, setBusy] = useState(false);
  const recorder = useOptionalRecorder();
  const research = data.researches.find(
    (item) => item.id === meeting.researchId,
  );
  const collaborative = isCollaborative(data.members, meeting.researchId);
  const recorded = data.recordings.some(
    (item) => item.meetingId === meeting.id && !item.archivedAt,
  );
  const written = meeting.recordType === "written";

  async function update(patch: Partial<Meeting>, done?: string) {
    if (busy) return;
    setBusy(true);
    try {
      await save("meetings", { ...meeting, ...patch });
      if (done) toast.success(done);
    } catch (error) {
      toast.error(friendlyError(error));
    } finally {
      setBusy(false);
    }
  }
  async function archive() {
    if (busy) return;
    setBusy(true);
    try {
      undoToast(t("보관했어요."), await remove("meetings", meeting.id));
    } catch (error) {
      toast.error(friendlyError(error));
    } finally {
      setBusy(false);
    }
  }
  async function cancelMeeting() {
    if (busy) return;
    const ok = await confirm({
      title: t("미팅을 취소할까요?"),
      description: t("기록과 준비한 내용은 그대로 남아요."),
      confirmLabel: t("미팅 취소"),
      destructive: true,
    });
    if (ok) await update({ status: "cancelled" }, t("미팅을 취소했어요."));
  }

  const when =
    written && meeting.date
      ? t("{date} 받음", { date: formatDate(meeting.date) })
      : meeting.date
        ? `${formatDate(meeting.date)}${meeting.time ? ` ${formatClock(meeting.time)}` : ""}`
        : t("날짜 미정");
  // 녹음하는 동안에는 저장된 상태(준비 중)가 아니라 지금 하는 일을 보여 줘요(N125).
  const badge = written
    ? t("서면 피드백 · {source}", {
        source: SOURCE_LABELS[meeting.sourceLabel ?? "other"] ?? "",
      })
    : mode === "recording"
      ? recorder?.state === "review" || recorder?.state === "uploading"
        ? t("저장 전")
        : recorder?.state === "paused"
          ? t("일시정지")
          : t("녹음 중")
      : meetingLabels[meeting.status];
  // 준비 중인 다가오는 미팅에만 남은 날(‘3일 뒤’)을 붙여요(지난 날짜·서면·취소에는 없음). D-숫자는 투고일에만 써요.
  const days =
    !written && meeting.status === "preparing" && meeting.date
      ? daysUntil(seoulToday(), meeting.date)
      : null;
  const phone = useMediaQuery(queryDown("sm"));
  // 부분 시안 1: 날짜 칸·상태 표 없이 회색 한 줄(날짜 · n일 뒤 · 상태)
  const look = paper ? 1 : part("meeting-head");
  // PC는 주 행동 하나(녹음 시작)만 밖에 두고 '기록 남기기'는 ⋯ 메뉴로 옮겨요. 휴대폰 B안은 보조 단추로 보여요.
  const offerMemo =
    mode === "prepare" && view === "prepare" && meeting.status !== "cancelled";
  // 날짜 칸이 월과 일을 보여 주므로 옆 줄은 요일과 시각만 적어요(N174). 휴대폰과 다른 해에는 날짜 칸이 없거나 모자라 온전히 적습니다.
  const tileDate = written ? null : meeting.date;
  const shortWhen =
    tileDate && !phone && !paper && tileDate.slice(0, 4) === seoulToday().slice(0, 4)
      ? [
          formatDate(tileDate, { weekday: "long" }),
          meeting.time ? formatClock(meeting.time) : "",
        ]
          .filter(Boolean)
          .join(" ")
      : when;
  // 공개 범위는 이름·날짜와 다른 종류라 오른쪽 끝 ⋯ 옆에 둡니다(04 §3, L01). 휴대폰은 자리가 없어 날짜 줄에 남겨요.
  const visibility = collaborative && (
    <VisibilityField
      compact
      value={meeting.visibility ?? "private"}
      onChange={(next) => void update({ visibility: next })}
    />
  );

  return (
    <>
      {confirmDialog}
      <header
        className="record-head"
        data-look={look || undefined}
        data-menu-only={
          !offerMemo &&
          (mode !== "drafting" ||
           (view === "record" && !meeting.memo.trim() && !recorded))
            ? ""
            : undefined
        }
      >
        <Link
          className="record-head-back"
          to={`/r/${meeting.researchId}/meetings`}
        >
          <Icon name="arrow-left" size={16} />
          {t("미팅")}
        </Link>
        {tileDate && (
          <div className="record-date-tile" aria-hidden="true">
            <span>{formatDate(tileDate, { month: "short" })}</span>
            <strong>{Number(tileDate.slice(8, 10))}</strong>
          </div>
        )}
        {/* 날짜가 없어도 제목이 시작하는 자리는 그대로예요. */}
        {!written && !tileDate && (
          <div className="record-date-tile" data-empty="" aria-hidden="true">
            <Icon name="calendar" size={22} />
          </div>
        )}
        <div className="record-head-main">
          <div className="record-head-titleline">
            <TitleEditor
              value={meeting.title}
              onSave={(title) => void update({ title })}
            />
            {/* 상태는 제목 옆 중립 배지(D-DS-16: 파랑·초록은 행동이 필요한 표시에만). 행동이 필요한 상태는 아래 띠가 맡아요. */}
            <StatusBadge tone="neutral">{badge}</StatusBadge>
          </div>
          <div className="record-head-meta">
            <button
              type="button"
              className="record-head-when"
              data-empty={(!written && !meeting.date) || undefined}
              aria-label={t("미팅 일시 변경, 현재 {when}", { when })}
              onClick={onEditInfo}
            >
              {!written && !meeting.date ? t("날짜 정하기") : shortWhen}
            </button>
            {look === 1 ? (
              <>
                {days !== null && days >= 0 && (
                  <span className="record-head-rel">
                    {relativeDay(meeting.date)}
                  </span>
                )}
                <span className="record-head-state">{badge}</span>
              </>
            ) : (
              days !== null &&
              days >= 0 && (
                <span className="record-head-dday">
                  {relativeDay(meeting.date)}
                </span>
              )
            )}
            {phone && visibility}
          </div>
        </div>
        <div className="record-head-actions">
          {!phone && visibility}
          {offerMemo && (
            <>
              <Button onClick={onStartRecording}>
                <Icon name="mic" variant="fill" size={16} />
                {t("녹음 시작")}
              </Button>
              {phone && (
                <Button variant="outline" onClick={() => onView("record")}>
                  {t("기록 남기기")}
                </Button>
              )}
            </>
          )}
          {mode === "drafting" && (
            <>
              {/* 기록 탭의 녹음 동의와 시작은 RecordingPanel 한 곳에서 처리합니다. */}
              {view !== "record" && (
                <Button onClick={onStartRecording}>
                  <Icon name="mic" variant="fill" size={16} />
                  {t("녹음 시작")}
                </Button>
              )}
              {/* 남긴 것이 없는데 '기록 완료'로 바꾸지 않게 메모나 녹음이 있을 때만 보여요. */}
              {(!!meeting.memo.trim() || recorded) && (
                <Button
                  variant="outline"
                  onClick={() =>
                    void update(
                      { status: "recorded" },
                      t("기록 완료로 바꿨어요."),
                    )
                  }
                >
                  {t("기록 완료로 바꾸기")}
                </Button>
              )}
            </>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t("기록 메뉴")}
              >
                <Icon name="more" size={18} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {offerMemo && !phone && (
                <DropdownMenuItem onSelect={() => onView("record")}>
                  <Icon name="document" size={16} />
                  {t("기록 남기기")}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onSelect={onEditInfo}>
                <Icon name="edit" size={16} />
                {t("기록 정보 편집")}
              </DropdownMenuItem>
              {research &&
                research.nextMeetingId !== meeting.id &&
                canBeNextMeeting(meeting) && (
                  <DropdownMenuItem
                    onSelect={() =>
                      void saveResearch({
                        ...research,
                        nextMeetingId: meeting.id,
                      })
                        .then(() =>
                          toast.success(t("홈의 다음 미팅으로 지정했어요")),
                        )
                        .catch((error) => toast.error(friendlyError(error)))
                    }
                  >
                    <Icon name="home" size={16} />
                    {t("홈의 다음 미팅으로 지정")}
                  </DropdownMenuItem>
                )}
              {!written &&
                (meeting.status === "cancelled" ? (
                  <DropdownMenuItem
                    onSelect={() =>
                      void update(
                        { status: "preparing" },
                        t("취소를 되돌렸어요."),
                      )
                    }
                  >
                    <Icon name="undo" size={16} />
                    {t("취소 되돌리기")}
                  </DropdownMenuItem>
                ) : (
                  meeting.status === "preparing" && (
                    <DropdownMenuItem onSelect={() => void cancelMeeting()}>
                      <Icon name="close" size={16} />
                      {t("미팅 취소")}
                    </DropdownMenuItem>
                  )
                ))}
              <DropdownMenuItem onSelect={() => void archive()}>
                <Icon name="archive" size={16} />
                {t("보관")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>
      <RecordBanner
        meeting={meeting}
        mode={mode}
        view={view}
        onRecord={() => onView("record")}
        onUpdate={update}
      />
    </>
  );
}

/** 모드 띠(08 §4.3): 녹음이 끝나지 않은 기록, 취소한 미팅, 날짜가 지난 준비 중 미팅 */
function RecordBanner({
  meeting,
  mode,
  view,
  onRecord,
  onUpdate,
}: {
  meeting: Meeting;
  mode: RecordMode;
  view: RecordView;
  onRecord(): void;
  onUpdate(patch: Partial<Meeting>, done?: string): Promise<void>;
}) {
  if (mode === "unfinished")
    return (
      <div className="record-banner" role="status">
        <p>{t("녹음이 끝나지 않은 기록이에요.")}</p>
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            void onUpdate({ status: "recorded" }, t("기록 완료로 바꿨어요."))
          }
        >
          {t("기록 완료로 바꾸기")}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => void onUpdate({ status: "preparing" })}
        >
          {t("준비 중으로 되돌리기")}
        </Button>
      </div>
    );
  // 준비 탭에서도 보여야 취소한 것을 알고 바로 되돌릴 수 있어요.
  if (meeting.status === "cancelled")
    return (
      <div className="record-banner" role="status">
        <p>{t("취소한 미팅이에요.")}</p>
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            void onUpdate({ status: "preparing" }, t("취소를 되돌렸어요."))
          }
        >
          {t("취소 되돌리기")}
        </Button>
      </div>
    );
  if (
    mode === "prepare" &&
    view === "prepare" &&
    meeting.status === "preparing" &&
    !!meeting.date &&
    meeting.date < seoulToday()
  )
    return (
      <div className="record-banner" role="status">
        <p>{t("미팅 날짜가 지났어요.")}</p>
        <Button size="sm" variant="outline" onClick={onRecord}>
          {t("기록 남기기")}
        </Button>
      </div>
    );
  return null;
}

/** 제목을 그 자리에서 고칩니다. Enter 저장, Esc 취소, 200자(서버 한도). */
function TitleEditor({
  value,
  onSave,
}: {
  value: string;
  onSave(value: string): void;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  if (!editing)
    return (
      <h1 className="record-head-title">
        <button
          type="button"
          aria-label={t("{title}, 이름 편집", { title: value })}
          onClick={() => setEditing(true)}
        >
          {value}
        </button>
      </h1>
    );
  const commit = () => {
    setEditing(false);
    const next = text.trim();
    if (next && next !== value) onSave(next);
    else setText(value);
  };
  return (
    <input
      autoFocus
      className="record-head-title-input"
      aria-label={t("기록 이름")}
      value={text}
      maxLength={200}
      onChange={(event) => setText(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === "Enter") commit();
        if (event.key === "Escape") {
          event.stopPropagation();
          setText(value);
          setEditing(false);
        }
      }}
    />
  );
}
