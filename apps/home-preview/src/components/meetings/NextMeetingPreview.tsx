import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { t } from "@/lib/i18n";
import { formatDate, relativeDay, type Meeting } from "@/lib/domain";
import { formatClock } from "@/lib/time-format";
import { selectNextMeeting, seoulToday } from "@/lib/home-meeting";
import { useWorkspace } from "@/lib/workspace";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icons";
import { part } from "@/parts/store";

function when(meeting: Meeting): ReactNode {
  if (!meeting.date) return t("날짜 미정");
  const time = meeting.time ? formatClock(meeting.time) : "";
  if (meeting.date === seoulToday())
    return time ? t("오늘 {time}", { time }) : t("오늘");
  const day = formatDate(meeting.date);
  const left = relativeDay(meeting.date);
  // 다음 미팅까지 남은 날은 홈 머리·미팅 머리와 같은 파란 글자예요.
  return (
    <>
      {time ? `${day} ${time}` : day}
      {left && (
        <>
          {" · "}
          <span className="meetings-next-left">{left}</span>
        </>
      )}
    </>
  );
}

function goalFirstLine(goal: string | undefined): string {
  const first = (goal ?? "").trim().split(/\r?\n/)[0]?.trim() ?? "";
  return first;
}

/**
 * 미팅 화면에서 아무 기록도 고르지 않았을 때 보여 주는 다음 미팅 카드(MTG-04, MTG-13).
 * 홈의 다음 미팅 카드와 목표 첫 줄·준비물 숫자·선정 규칙을 공유합니다.
 * 다음 미팅이 없거나 첫 연구일 때는 미팅 만들기와 시간 조율 진입을 제공합니다.
 */
export function NextMeetingPreview({ researchId }: { researchId: string }) {
  const { data } = useWorkspace();
  const research = data.researches.find((r) => r.id === researchId);
  const allMeetings = data.meetings.filter(
    (m) => m.researchId === researchId && !m.archivedAt,
  );
  const meetings = allMeetings.filter((m) => m.status !== "cancelled");
  const next = selectNextMeeting(meetings, research?.nextMeetingId);
  const openPolls = data.polls.filter(
    (poll) => poll.researchId === researchId && poll.status === "open",
  );
  const activePoll = openPolls[0];
  const base = `/r/${researchId}`;

  if (!next) {
    const hasRecords = allMeetings.length > 0;
    // 큰 단추는 하나, 나머지 길은 무엇을 하는 곳인지 한 줄씩 적은 목록으로 둬요(LST-04).
    const ways: { to: string; icon: string; title: string; note: string }[] = [
      {
        to: `${base}/meetings?new=1&intent=record`,
        icon: "mic",
        title: t("녹음 시작"),
        note: t("녹음하면 글로 옮겨 적어요."),
      },
      {
        to: `${base}/meetings?new=written`,
        icon: "file",
        title: t("서면 피드백 붙여넣기"),
        note: t("메일이나 카톡으로 받은 의견을 붙여 넣어요."),
      },
      {
        to: `${base}/meetings?type=poll&new=poll`,
        icon: "clock",
        title: t("시간 조율"),
        note: t("가능한 시간을 보내고 함께 정해요."),
      },
    ];
    return (
      <section
        className="meetings-next"
        aria-labelledby="meetings-next-heading"
        data-look="start"
      >
        <h2 id="meetings-next-heading" className="sr-only">
          {t("다음 미팅")}
        </h2>
        <span className="meetings-next-mark" aria-hidden>
          <Icon name="calendar" variant="fill" size={26} />
        </span>
        <p className="meetings-next-title">
          {hasRecords
            ? t("다음 미팅이 아직 없어요")
            : t("아직 미팅 기록이 없어요")}
        </p>
        <p className="meetings-next-summary">
          {hasRecords
            ? t("새 미팅을 잡거나 지난 기록을 열어 보세요.")
            : t("날짜와 목표를 적어 두면 미팅 전에 준비할 것을 모아 드려요.")}
        </p>
        <div className="meetings-next-actions">
          <Button asChild>
            <Link to={`${base}/meetings?new=1`}>{t("미팅 만들기")}</Link>
          </Button>
        </div>
        <ul className="meetings-next-ways">
          {ways.map((way) => (
            <li key={way.to}>
              <Link to={way.to}>
                <span className="meetings-next-way-icon" aria-hidden>
                  <Icon name={way.icon} variant="fill" size={20} />
                </span>
                <span className="meetings-next-way-text">
                  <strong>{way.title}</strong>
                  <small>{way.note}</small>
                </span>
                <Icon name="chevron-right" size={16} />
              </Link>
            </li>
          ))}
        </ul>
        {activePoll && (
          <div className="meetings-next-poll">
            <Icon name="clock" size={15} />
            <span>
              {t("진행 중인 시간 조율: {title}", { title: activePoll.title })}
            </span>
            <Link to={`/schedule/${activePoll.id}`}>{t("응답 보기")}</Link>
          </div>
        )}
      </section>
    );
  }

  const tasks = data.tasks.filter(
    (task) =>
      task.researchId === researchId &&
      next.taskIds.includes(task.id) &&
      !task.archivedAt,
  );
  const done = tasks.filter((task) => task.status === "done").length;
  const versions = data.versions.filter(
    (version) =>
      version.researchId === researchId &&
      next.versionIds.includes(version.id) &&
      !version.archivedAt,
  ).length;
  const questions = data.questions.filter(
    (q) => next.questionIds.includes(q.id) && !q.archivedAt,
  ).length;
  const goalLine = goalFirstLine(next.goal);
  // 준비할 것 세 가지를 늘 같은 자리에 적어, 비어 있는 칸도 한눈에 보여요(LST-03).
  const prep: { icon: string; label: string; value: string }[] = [
    {
      icon: "tasks",
      label: t("가져갈 할 일"),
      value: tasks.length
        ? t("{done}/{total} 끝냄", { done, total: tasks.length })
        : t("없음"),
    },
    {
      icon: "file",
      label: t("보여 줄 글과 자료"),
      value: versions ? t("{count}개", { count: versions }) : t("없음"),
    },
    {
      icon: "help",
      label: t("물어볼 질문"),
      value: questions ? t("{count}개", { count: questions }) : t("없음"),
    },
  ];
  const summary = [
    tasks.length
      ? t("가져갈 할 일 {done}/{total} 끝냄", { done, total: tasks.length })
      : "",
    versions ? t("보여 줄 글과 자료 {count}개", { count: versions }) : "",
    questions ? t("질문 {count}개", { count: questions }) : "",
  ].filter(Boolean);

  const look = part("meeting-start");
  const emptyLine = goalLine
    ? t("가져갈 준비물이 없어요.")
    : t("아직 준비한 내용이 없어요.");
  return (
    <section
      className="meetings-next"
      aria-labelledby="meetings-next-heading"
      data-look={look || undefined}
    >
      <h2 id="meetings-next-heading">{t("다음 미팅")}</h2>
      {look === 3 ? (
        // 3번: 제목 아래 일시·목표·준비를 두 열 표로 맞춰요.
        <>
          <p className="meetings-next-title">{next.title}</p>
          <dl className="meetings-next-facts">
            <div>
              <dt>{t("일시")}</dt>
              <dd>{when(next)}</dd>
            </div>
            {goalLine && (
              <div>
                <dt>{t("목표")}</dt>
                <dd>{goalLine}</dd>
              </div>
            )}
            <div>
              <dt>{t("준비")}</dt>
              <dd>{summary.length ? summary.join(" · ") : emptyLine}</dd>
            </div>
          </dl>
        </>
      ) : (
        <>
          <p className="meetings-next-when">{when(next)}</p>
          <p className="meetings-next-title">{next.title}</p>
          {goalLine && (
            <p className="meetings-next-goal">
              <strong>{t("미팅 목표")}</strong> {goalLine}
            </p>
          )}
          {look === 2 && (tasks.length > 0 || versions > 0 || questions > 0) ? (
            // 2번: 준비물을 굵은 숫자 세 칸으로(토스증권 요약 숫자).
            <dl className="meetings-next-stats">
              <div>
                <dt>{t("할 일")}</dt>
                <dd>
                  {done}
                  <small>/{tasks.length}</small>
                </dd>
              </div>
              <div>
                <dt>{t("자료")}</dt>
                <dd>{versions}</dd>
              </div>
              <div>
                <dt>{t("질문")}</dt>
                <dd>{questions}</dd>
              </div>
            </dl>
          ) : look === 1 && summary.length > 0 ? (
            <ul className="meetings-next-prep">
              {prep.map((row) => (
                <li key={row.label}>
                  <Icon name={row.icon} variant="fill" size={18} />
                  <span>{row.label}</span>
                  <strong>{row.value}</strong>
                </li>
              ))}
            </ul>
          ) : (
            <p className="meetings-next-summary">
              {summary.length ? summary.join(" · ") : emptyLine}
            </p>
          )}
        </>
      )}
      <div className="meetings-next-actions">
        <Button asChild>
          <Link to={`${base}/meetings/${next.id}?tab=prepare`}>
            {t("미팅 준비하기")}
          </Link>
        </Button>
      </div>
      {activePoll && (
        <div className="meetings-next-poll">
          <Icon name="clock" size={15} />
          <span>
            {t("진행 중인 시간 조율: {title}", { title: activePoll.title })}
          </span>
          <Link to={`/schedule/${activePoll.id}`}>{t("응답 보기")}</Link>
        </div>
      )}
    </section>
  );
}
