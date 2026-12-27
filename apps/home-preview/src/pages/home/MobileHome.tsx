import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { Icon } from "@/components/icons";
import { FileGlyph } from "@/components/FileGlyph";
import { recorderStateLabel } from "@/components/recording/MiniRecorder";
import {
  useOptionalRecorder,
  type RecorderValue,
} from "@/components/recording/RecordingProvider";
import { Button } from "@/components/ui/button";
import { ListRow, Meter, Section, TextAction } from "@/components/ui/patterns";
import { sinceLabel } from "@/lib/docs-labels";
import {
  formatDate,
  kstDateKey,
  meetingLabels,
  relativeDay,
  type Meeting,
  type Research,
  type WorkspaceData,
} from "@/lib/domain";
import {
  carryItems,
  daysUntil,
  sentReviews,
  type CarryItem,
} from "@/lib/home-brief";
import { seoulToday } from "@/lib/home-meeting";
import { t } from "@/lib/i18n";
import { notificationHref, type ReviewNotification } from "@/lib/notifications";
import { clockText } from "@/lib/recording-timeline";
import { canEditResearch } from "@/lib/review-permissions";
import { useWorkspace } from "@/lib/workspace";
import { HomeTasksCard, sentStatusLabel } from "./HomeCards";
import "./mobile-home.css";
import { part } from "@/parts/store";

/** 맨 위 카드에 보이는 가져갈 것 줄 수, 원고 줄 수(08 시연 ① M1) */
const CARRY_MAX = 3;
const DOCS_MAX = 2;

function when(meeting: Meeting) {
  return [formatDate(meeting.date), meeting.time?.slice(0, 5)]
    .filter(Boolean)
    .join(" ");
}

/**
 * 휴대폰 홈(D21 M1). 아래 탭 없이 ‘지금 할 일’ 하나만 둡니다.
 * 맨 위 카드만 상황(녹음 중 → 교수님 응답 → 다음 미팅 준비 → 첫 시작)에 따라 바뀌고,
 * 아래 ‘미팅과 검토 요청 / 남은 할 일 / 원고’ 순서는 늘 같습니다.
 */
export function MobileHome({
  research,
  next,
  meetings,
  updates,
}: {
  research: Research;
  next?: Meeting;
  meetings: Meeting[];
  updates: ReviewNotification[];
}) {
  const { data, user } = useWorkspace();
  const recorder = useOptionalRecorder();
  const id = research.id;
  const base = `/r/${id}`;
  const canEdit = canEditResearch(research, user.id, data);
  const compose = `${base}/meetings?new=review`;
  const sent = sentReviews(data, id, user.id, updates)[0];
  const reply = updates.find((event) => event.kind === "response");
  const live =
    recorder?.session?.researchId === id && recorder.state !== "idle"
      ? recorder
      : null;
  const recent =
    next ??
    [...meetings].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
  // 미팅도 보낸 검토도 없으면 맨 위 카드가 ‘검토 요청’을 주 버튼으로 보여 줘요(07 3-1의 2).
  const firstRun = !recent && !sent && canEdit;
  const docs = recentManuscripts(data, id);
  // 부분 시안 phone-news(맨 위 소식) · phone-list(미팅과 검토 요청)
  const newsLook = part("phone-news");
  const listLook = part("phone-list");

  let lead;
  if (live) {
    lead = (
      <RecordingLead
        recorder={live}
        meeting={meetings.find(
          (meeting) => meeting.id === live.session?.meetingId,
        )}
      />
    );
  } else if (reply && newsLook === 3) {
    lead = <NewsList updates={updates.slice(0, 3)} />;
  } else if (reply) {
    lead = <ReplyLead reply={reply} look={newsLook} />;
  } else if (next) {
    lead = (
      <MeetingLead
        meeting={next}
        base={base}
        canEdit={canEdit}
        carry={carryItems(
          next,
          data.tasks.filter((task) => task.researchId === id),
          data.questions,
        )}
      />
    );
  } else {
    lead = (
      <section className="mh-board mh-lead" aria-labelledby="mh-lead-title">
        <h2 id="mh-lead-title">
          {firstRun ? t("첫 원고가 준비됐나요?") : t("다음 미팅이 아직 없어요")}
        </h2>
        {firstRun && (
          <p className="mh-meta">{t("원고 파일을 첨부해 교수님께 검토를 요청하세요.")}</p>
        )}
        {canEdit && (
          <div className="mh-actions">
            {firstRun && (
              <Button asChild size="lg">
                <Link to={compose}>{t("검토 요청")}</Link>
              </Button>
            )}
            <Button
              asChild
              size="lg"
              variant={firstRun ? "secondary" : "default"}
            >
              <Link to={`${base}/meetings?new=1`}>{t("다음 미팅 잡기")}</Link>
            </Button>
          </div>
        )}
      </section>
    );
  }

  return (
    <div className="mh">
      <h1 className="sr-only">{t("지금 할 일")}</h1>
      {lead}

      {/* 막 만든 연구에는 빈 묶음을 늘어놓지 않아요. 맨 위 카드가 할 일을 이미 말해요. */}
      {!firstRun && (
      <Section
        className="mh-board"
        title={t("미팅과 검토 요청")}
        action={
          canEdit &&
          (listLook === 2 ? (
            <TextAction as={Link} to={compose}>
              {t("검토 요청")}
            </TextAction>
          ) : (
            <Button asChild size="sm" variant="soft">
              <Link to={compose}>{t("검토 요청")}</Link>
            </Button>
          ))
        }
      >
        {recent || sent ? (
          <ul className="ds-list" data-look={listLook || undefined}>
            {recent && (
              <li>
                <ListRow
                  as={Link}
                  to={`${base}/meetings/${recent.id}`}
                  lead={
                    listLook === 2 ? undefined : listLook === 1 && recent.date ? (
                      <DayColumn date={recent.date} />
                    ) : (
                      <Tile icon="calendar" />
                    )
                  }
                  title={recent.title}
                  meta={
                    listLook === 2
                      ? when(recent)
                      : `${when(recent)} · ${meetingLabels[recent.status]}`
                  }
                  trail={listLook === 2 ? <span className="mh-row-state">{meetingLabels[recent.status]}</span> : undefined}
                />
              </li>
            )}
            {sent && (
              <li>
                <ListRow
                  as={Link}
                  to={`/reviews/${sent.request.id}`}
                  lead={
                    listLook === 2 ? undefined : listLook === 1 ? (
                      <DayColumn date={kstDateKey(sent.sentAt)} />
                    ) : (
                      <Tile icon="file" />
                    )
                  }
                  title={sent.request.title}
                  meta={
                    listLook === 2
                      ? t("{number}차 검토", { number: sent.round })
                      : sent.request.status === "stopped"
                        ? t("공유 중지")
                        : sentStatusLabel(sent)
                  }
                  trail={
                    listLook === 2 ? (
                      <span className="mh-row-state">
                        {sent.request.status === "stopped" ? t("공유 중지") : sentStatusLabel(sent)}
                      </span>
                    ) : undefined
                  }
                />
              </li>
            )}
          </ul>
        ) : (
          <p className="mh-empty">{t("아직 미팅과 검토 요청이 없어요.")}</p>
        )}
        <TextAction as={Link} to={`${base}/meetings`} className="mh-all">
          {t("모두 보기")}
        </TextAction>
      </Section>
      )}

      {/* PC 홈은 가져갈 것에 든 할 일을 이 카드에서 빼지만, 휴대폰은 맨 위 카드가 응답·녹음으로
          바뀌면 가져갈 것이 안 보이므로 남은 할 일을 모두 보여 줘요(08 시연 ① M1).
          가져갈 일 수는 PC와 같이 셉니다. */}
      <HomeTasksCard
        mobile
        researchId={id}
        carryIds={next?.taskIds ?? []}
        archived={!!research.archivedAt}
      />

      {(docs.length > 0 || !firstRun) && (
      <Section
        className="mh-board"
        title={t("원고")}
        action={
          <TextAction as={Link} to={`${base}/docs?kind=writing`}>
            {t("모두 보기")}
          </TextAction>
        }
      >
        {docs.length ? (
          <ul className="ds-list">
            {docs.map((doc) => (
              <li key={doc.path}>
                <ListRow
                  as={Link}
                  to={`${base}/docs/${doc.path}`}
                  lead={doc.pdf ? <FileGlyph fileName="file.pdf" /> : <Tile icon="edit" />}
                  title={doc.title}
                  meta={sinceLabel(doc.at)}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mh-empty">{t("아직 원고가 없어요.")}</p>
        )}
      </Section>
      )}

      <nav className="mh-tools" aria-label={t("연구 도구")}>
        <TextAction as={Link} to="?panel=assistant" chevron={false}>
          {t("연구 도우미")}
        </TextAction>
        <TextAction as={Link} to={`${base}/flow`} chevron={false}>
          {t("연구 흐름")}
        </TextAction>
        <TextAction as={Link} to="?panel=materials" chevron={false}>
          {t("자료")}
        </TextAction>
      </nav>
    </div>
  );
}

/** 부분 시안 phone-list 1: 아이콘 타일 대신 날짜 열(21 · 월) */
function DayColumn({ date }: { date: string }) {
  return (
    <span className="mh-day" aria-hidden="true">
      <strong>{date.slice(8, 10).replace(/^0/, "")}</strong>
      <small>{formatDate(date, { weekday: "short" })}</small>
    </span>
  );
}

/** 부분 시안 phone-news 3: 맨 위 카드 대신 최근 소식 세 줄 */
function NewsList({ updates }: { updates: ReviewNotification[] }) {
  return (
    <section className="mh-board mh-lead mh-news" aria-labelledby="mh-lead-title">
      <h2 id="mh-lead-title">{t("최근 소식")}</h2>
      <ul className="ds-list">
        {updates.map((event) => (
          <li key={event.id}>
            <ListRow
              as={Link}
              to={notificationHref(event)}
              title={event.message}
              meta={[event.title, sinceLabel(event.createdAt)].join(" · ")}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Tile({ icon }: { icon: string }) {
  return (
    <span className="mh-tile">
      <Icon name={icon} size={20} />
    </span>
  );
}

/** 맨 위 카드: 녹음 중이거나 저장 전인 녹음(이 연구의 것만). */
function RecordingLead({
  recorder,
  meeting,
}: {
  recorder: RecorderValue;
  meeting?: Meeting;
}) {
  const ref = useRef<HTMLElement>(null);
  const { session, state, seconds, setPanelVisible } = recorder;
  // 이 카드가 화면에 보이는 동안은 아래 녹음 막대를 숨겨요(녹음 패널과 같은 방식).
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) =>
      setPanelVisible(entry.isIntersecting),
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      setPanelVisible(false);
    };
  }, [setPanelVisible]);
  const capturing =
    state === "recording" || state === "paused" || state === "starting";
  const href = session
    ? `/r/${session.researchId}/meetings/${session.meetingId}?tab=record#meeting-recording`
    : "";
  return (
    <section
      ref={ref}
      className="mh-board mh-lead"
      data-state={state}
      aria-labelledby="mh-lead-title"
    >
      <h2 className="mh-rec" id="mh-lead-title">
        <span className="mh-rec-dot" aria-hidden="true" />
        {recorderStateLabel(state)}
      </h2>
      <p className="mh-timer">{clockText(seconds * 1000)}</p>
      {meeting && <p className="mh-meta">{meeting.title}</p>}
      {capturing && (
        <div className="mh-actions">
          <Button
            variant="secondary"
            size="lg"
            disabled={state === "starting"}
            onClick={recorder.togglePause}
          >
            <Icon name={state === "paused" ? "play" : "pause"} size={18} />
            {state === "paused" ? t("계속 녹음") : t("일시정지")}
          </Button>
          <Button
            variant="secondary"
            size="lg"
            disabled={state === "starting"}
            onClick={recorder.stop}
          >
            <Icon name="stop" variant="fill" size={16} />
            {t("녹음 마치기")}
          </Button>
        </div>
      )}
      {state === "review" ? (
        <div className="mh-actions">
          <Button asChild size="lg">
            <Link to={href}>{t("저장하러 가기")}</Link>
          </Button>
        </div>
      ) : (
        <TextAction as={Link} to={href} className="mh-all">
          {t("기록으로 돌아가기")}
        </TextAction>
      )}
    </section>
  );
}

/**
 * 맨 위 카드: 아직 안 본 교수님 응답(가장 최근 것 하나).
 * 응답 결과(‘수정 의견 있음’ 등)는 제목 문장이 이미 말하므로 배지를 따로 달지 않아요.
 */
function ReplyLead({ reply, look = 0 }: { reply: ReviewNotification; look?: number }) {
  const meta = [
    reply.title,
    t("{number}차 검토", { number: reply.roundNumber }),
    sinceLabel(reply.createdAt),
  ].join(" · ");
  // 부분 시안 phone-news 1: 한 줄 알림과 화살표
  if (look === 1)
    return (
      <section className="mh-board mh-lead mh-news-line" aria-labelledby="mh-lead-title">
        <Link to={notificationHref(reply)}>
          <span className="mh-news-copy">
            <h2 id="mh-lead-title">{reply.message.replace(/\.$/, "")}</h2>
            <small>{meta}</small>
          </span>
          <Icon name="chevron-right" size={18} />
        </Link>
      </section>
    );
  return (
    <section className="mh-board mh-lead" aria-labelledby="mh-lead-title">
      <h2 id="mh-lead-title">{reply.message.replace(/\.$/, "")}</h2>
      <p className="mh-meta">{meta}</p>
      {reply.excerpt && (
        <blockquote className="mh-quote">{reply.excerpt}</blockquote>
      )}
      <div className="mh-actions">
        {look === 2 ? (
          <TextAction as={Link} to={notificationHref(reply)}>
            {t("의견 보기")}
          </TextAction>
        ) : (
          <Button asChild size="lg">
            <Link to={notificationHref(reply)}>
              {t("의견 보기")}
            </Link>
          </Button>
        )}
      </div>
    </section>
  );
}

/** 맨 위 카드: 다음 미팅과 가져갈 것. 미팅 당일에는 ‘녹음 시작’이 주 버튼이에요. */
function MeetingLead({
  meeting,
  base,
  canEdit,
  carry,
}: {
  meeting: Meeting;
  base: string;
  canEdit: boolean;
  carry: CarryItem[];
}) {
  const remaining = carry.filter((item) => !item.ready);
  const today = canEdit && daysUntil(meeting.date, seoulToday()) === 0;
  // 날짜가 없으면 준비보다 날짜가 먼저예요(PC 홈과 같은 순서).
  const undated = canEdit && !meeting.date;
  const prepare = `${base}/meetings/${meeting.id}?tab=prepare`;
  const meta = [when(meeting), relativeDay(meeting.date)]
    .filter(Boolean)
    .join(" · ");
  return (
    <section className="mh-board mh-lead" aria-labelledby="mh-lead-title">
      <h2 id="mh-lead-title">{meeting.title}</h2>
      <p className="mh-meta">{meta}</p>
      {meeting.goal?.trim() && (
        <p className="mh-goal">
          <span>{meeting.goal}</span>
        </p>
      )}
      {carry.length > 0 && (
        <div className="mh-carry">
          <div className="mh-carry-head">
            <h3>{t("가져갈 것")}</h3>
            <Meter value={carry.length - remaining.length} max={carry.length} />
          </div>
          {remaining.length ? (
            <ul className="ds-list">
              {remaining.slice(0, CARRY_MAX).map((item) => (
                <li key={item.kind + item.id}>
                  <ListRow as={Link} to={prepare} title={item.title} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mh-meta">{t("준비를 마쳤어요.")}</p>
          )}
        </div>
      )}
      <div className="mh-actions">
        {undated && (
          <Button asChild size="lg">
            <Link to={`${prepare}&edit=info`}>{t("날짜 정하기")}</Link>
          </Button>
        )}
        <Button asChild size="lg" variant={today || undated ? "soft" : "default"}>
          <Link to={prepare}>{t("준비 보기")}</Link>
        </Button>
        {canEdit && !undated && (
          <Button asChild size="lg" variant={today ? "default" : "soft"}>
            <Link
              to={`${base}/meetings/${meeting.id}?tab=record&start=1#meeting-recording`}
            >
              <Icon name="mic" size={18} />
              {t("녹음 시작")}
            </Link>
          </Button>
        )}
      </div>
    </section>
  );
}

/** 최근에 고친 원고 둘: 글(원고 편집기)과 원고 자료의 최신 PDF를 함께 최근 순으로. */
function recentManuscripts(data: WorkspaceData, researchId: string) {
  const drafts = new Set(
    data.materials
      .filter(
        (material) =>
          material.researchId === researchId &&
          !material.archivedAt &&
          material.type === "draft",
      )
      .map((material) => material.id),
  );
  const writing = data.documents
    .filter((doc) => doc.researchId === researchId && !doc.archivedAt)
    .map((doc) => ({
      title: doc.title || t("제목 없음"),
      at: doc.updatedAt,
      path: `w/${doc.id}`,
      pdf: false,
    }));
  // 자료마다 가장 높은 번호의 PDF 버전 하나만.
  const pdfs = data.versions
    .filter(
      (version) =>
        version.researchId === researchId &&
        !version.archivedAt &&
        version.mimeType === "application/pdf" &&
        drafts.has(version.materialId),
    )
    .sort((a, b) => b.number - a.number)
    .filter((version) => drafts.delete(version.materialId))
    .map((version) => ({
      title: version.fileName,
      at: version.createdAt,
      path: `m/${version.materialId}?version=${version.id}`,
      pdf: true,
    }));
  return [...writing, ...pdfs]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, DOCS_MAX);
}
