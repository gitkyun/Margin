import { t } from "@/lib/i18n";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  Fragment,
  type ReactElement,
  type ReactNode,
} from "react";
import { Link, useLocation } from "react-router-dom";
import { Checkbox } from "@montage-ui/core";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Press } from "@/components/ui/press";
import { CompactCombobox, CompactSelect } from "@/components/ui/compact-select";
import { DateField } from "@/components/ui/date-field";
import { DrawnCheck } from "@/components/DrawnCheck";
import { FileGlyph } from "@/components/FileGlyph";
import { DateChip } from "@/components/log/DateChip";
import { FeedbackStateIcon } from "@/components/tasks/FeedbackStateIcon";
import { Hint } from "@/components/ui/hint";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Icon } from "@/components/icons";
import { useWorkspace } from "@/lib/workspace";
import { useTaskCompletion } from "@/lib/use-task-completion";
import { taskRecordId } from "@/lib/task-groups";
import { friendlyError } from "@/lib/supabase";
import { createInstantSaver, type Patch } from "@/lib/instant-save";
import {
  feedbackLabels,
  formatDate,
  kstDateKey,
  priorityLabels,
  responseLabels,
  taskLabels,
  type Decision,
  type Feedback,
  type Meeting,
  type Question,
  type RevisionResult,
  type Task,
  type WorkspaceData,
} from "@/lib/domain";
import { feedbackProgress, type ProgressStep } from "@/lib/feedback-progress";
import { documentOutline, materialPageHref } from "@/lib/docs-list";
import {
  blockExcerpt,
  docBlocks,
  relinkMessage,
  taskPlace,
} from "@/lib/doc-margin";
import { selectNextMeeting } from "@/lib/home-meeting";
import {
  detailValue,
  useCloseDetail,
  useOpenDetail,
  type DetailKind,
  type DetailRef,
} from "@/lib/item-detail";
import { useNavigationGuard } from "@/lib/navigation-guard";
import { SourceAudioClip } from "@/components/recording/SourceAudioClip";
import { ResultEditorDialog } from "@/pages/student/ResultEditorDialog";
import { newResultDraft } from "@/pages/student/result-draft";
import { FeedbackPlans } from "./FeedbackPlans";
import {
  ResponseStatus,
  latestResponse,
  latestRound,
  timeText,
} from "@/pages/reviews/helpers";
import { inHiddenReview } from "@/lib/results-section";
import { commentDisplayText } from "@/lib/comment-display";
import { feedbackTask, reviewRefHref } from "@/lib/review-task";
import "./item-detail.css";

const KIND_LABEL: Record<DetailKind, string> = {
  task: t("할 일"),
  feedback: t("피드백"),
  decision: t("결정"),
  question: t("질문"),
  result: t("수정 결과"),
};

const COLLECTION = {
  task: "tasks",
  feedback: "feedback",
  decision: "decisions",
  question: "questions",
  result: "results",
} as const;

type AnyRecord = Task | Feedback | Decision | Question | RevisionResult;

/** 상세가 가리키는 기록. 이 연구의 것이 아니면 없음(볼 수 없는 것과 구분하지 않음, 06 §6.7). */
export function findDetailRecord(
  data: WorkspaceData,
  researchId: string,
  ref: DetailRef,
): AnyRecord | undefined {
  const list = data[COLLECTION[ref.kind]] as AnyRecord[];
  const record = list.find((item) => item.id === ref.id);
  return record &&
    record.researchId === researchId &&
    !("deletedAt" in record && record.deletedAt)
    ? record
    : undefined;
}

/**
 * 항목 상세(IA v2 06 §6, P5). 사이드 창 자리에 덮여 뜨고 폭은 사이드 창 그대로입니다.
 * 바로 바뀌는 값(제목·상태·체크·기한)은 그 자리에서 저장하고, 실패하면 되돌립니다.
 */
export function ItemDetail({
  researchId,
  detail,
  behind = false,
}: {
  researchId: string;
  detail: DetailRef;
  /** 뒤에 옆 창 목록이 열려 있는지. 있으면 ←(돌아가기), 없으면 ×(닫기) 하나만 둡니다. */
  behind?: boolean;
}) {
  const { data, loading, save, remove } = useWorkspace();
  const close = useCloseDetail();
  const { pathname, state } = useLocation();
  const openerId = useRef<string | undefined>(state?.openerId);
  const heading = useRef<HTMLHeadingElement>(null);
  const record = findDetailRecord(data, researchId, detail);
  const label = KIND_LABEL[detail.kind];

  useLayoutEffect(() => {
    const opener =
      (openerId.current && document.getElementById(openerId.current)) ||
      document.activeElement;
    if (
      !(opener instanceof HTMLElement) ||
      opener === document.body ||
      opener.closest(".item-detail")
    ) return;
    return () => {
      window.requestAnimationFrame(() => {
        if (
          window.location.pathname !== pathname ||
          new URLSearchParams(window.location.search).has("detail") ||
          !opener.isConnected
        ) return;
        opener.focus({ preventScroll: true });
        opener.scrollIntoView({ block: "nearest", inline: "nearest" });
      });
    };
  }, [pathname]);

  // 열면 머리 제목으로 초점을 옮깁니다(02 §4.3).
  useEffect(() => {
    heading.current?.focus();
  }, [detail.kind, detail.id]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (document.querySelector("[role='dialog'], [role='menu']")) return;
      event.preventDefault();
      close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  const kind = COLLECTION[detail.kind];
  async function archive() {
    if (!record) return;
    try {
      await remove(kind, record.id);
      toast.success(t("보관했어요."), {
        duration: 6000,
        action: { label: t("되돌리기"), onClick: () => void restore() },
      });
    } catch (error) {
      toast.error(friendlyError(error));
    }
  }
  async function restore() {
    const current = findDetailRecord(data, researchId, detail);
    if (!current) return;
    try {
      await save(kind, { ...current, archivedAt: undefined } as never);
    } catch (error) {
      toast.error(friendlyError(error));
    }
  }
  async function copyLink() {
    const url = new URL(window.location.href);
    url.searchParams.set("detail", detailValue(detail));
    try {
      await navigator.clipboard.writeText(url.toString());
      toast.success(t("링크를 복사했어요."));
    } catch {
      toast.error(t("링크를 복사하지 못했어요."));
    }
  }

  return (
    <section
      className="item-detail"
      data-kind={detail.kind}
      aria-labelledby="item-detail-heading"
    >
      <header className="item-detail-head" data-behind={behind || undefined}>
        {/* 닫는 길은 하나입니다. 목록 위에 열렸으면 왼쪽 ←, 바로 열렸으면 오른쪽 ×. 이름은 같습니다. */}
        {behind && (
          <Hint label={t("돌아가기")}>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t("{label} 닫기", { label })}
              onClick={close}
            >
              <Icon name="arrow-left" size={18} />
            </Button>
          </Hint>
        )}
        <h2 id="item-detail-heading" ref={heading} tabIndex={-1}>
          {label}
        </h2>
        {record && (
          <DropdownMenu>
            <DropdownMenuTrigger>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t("{label} 메뉴", { label })}
              >
                <Icon name="more" size={18} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => void copyLink()}>
                <Icon name="link" size={16} />
                {t("링크 복사")}
              </DropdownMenuItem>
              {!record.archivedAt && (
                <DropdownMenuItem onSelect={() => void archive()}>
                  <Icon name="trash" size={16} />
                  {t("보관")}
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        {!behind && (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("{label} 닫기", { label })}
            onClick={close}
          >
            <Icon name="close" size={18} />
          </Button>
        )}
      </header>
      <div className="item-detail-body">
        {!record ? (
          loading ? (
            <div className="item-detail-skeleton" aria-busy="true">
              <span />
              <span />
              <span />
            </div>
          ) : (
            <div className="item-detail-missing" role="status">
              <p>
                {t("이 항목을 열 수 없어요.")}
              </p>
              <Button variant="outline" size="sm" onClick={close}>
                {t("닫기")}
              </Button>
            </div>
          )
        ) : (
          <>
            {record.archivedAt && (
              <div className="item-detail-archived" role="status">
                <span>{t("보관한 항목이에요.")}</span>
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => void restore()}
                >
                  {t("복원")}
                </Button>
              </div>
            )}
            <DetailContent
              researchId={researchId}
              kind={detail.kind}
              record={record}
            />
          </>
        )}
      </div>
    </section>
  );
}

/** 바로 저장하고, 실패하면 되돌려 알립니다(06 §6.1). */
/**
 * 누르는 즉시 저장. 같은 기록의 저장을 차례로 잇고 최신 기록 위에 바꾼 칸만 얹어,
 * 빠르게 여러 번 바꿔도 "다른 창에서 바뀌었어요" 거짓 충돌이 나지 않게 합니다(QA-01, lib/instant-save).
 */
function useInstantSave() {
  const { save } = useWorkspace();
  const saveRef = useRef(save);
  saveRef.current = save;
  const savers = useRef(
    new Map<
      keyof typeof COLLECTION,
      ReturnType<typeof createInstantSaver<AnyRecord>>
    >(),
  );
  return function <K extends keyof typeof COLLECTION>(
    kind: K,
    record: AnyRecord,
    patch: Patch<AnyRecord>,
  ) {
    let saver = savers.current.get(kind);
    if (!saver) {
      saver = createInstantSaver<AnyRecord>(
        (value) =>
          saveRef.current(COLLECTION[kind], value as never) as Promise<AnyRecord>,
        (error) => toast.error(friendlyError(error)),
      );
      savers.current.set(kind, saver);
    }
    return saver(record, patch);
  };
}

function DetailContent({
  researchId,
  kind,
  record,
}: {
  researchId: string;
  kind: DetailKind;
  record: AnyRecord;
}) {
  switch (kind) {
    case "task":
      return <TaskBody researchId={researchId} task={record as Task} />;
    case "feedback":
      return (
        <FeedbackBody researchId={researchId} feedback={record as Feedback} />
      );
    case "decision":
      return (
        <DecisionBody researchId={researchId} decision={record as Decision} />
      );
    case "question":
      return (
        <QuestionBody researchId={researchId} question={record as Question} />
      );
    case "result":
      return (
        <ResultBody researchId={researchId} result={record as RevisionResult} />
      );
  }
}

/**
 * 구역 하나. 이름 오른쪽에 그 구역의 행동 하나가 섭니다.
 * 내용이 없으면(`empty`) '없어요' 문장을 쓰지 않고 그림 · 이름 · 행동만 남은 한 줄이 됩니다.
 */
export function Section({
  title,
  icon,
  action,
  empty = false,
  children,
  className,
}: {
  title: string;
  /** 비어 있을 때 이름 앞에 서는 그림 */
  icon: string;
  action?: ReactNode;
  empty?: boolean;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={className ? `item-detail-section ${className}` : "item-detail-section"}
      data-empty={empty || undefined}
    >
      <div className="item-detail-section-head">
        {empty && <Icon name={icon} size={20} />}
        <h3>{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

/** 내용이 있는 구역을 먼저 두고, 빈 구역은 한 줄로 줄여 아래에 모읍니다. 순서는 그 안에서 그대로입니다. */
function arrange(sections: (readonly [empty: boolean, node: ReactElement] | null | false)[]) {
  const shown = sections.filter((item) => !!item);
  return [...shown.filter(([empty]) => !empty), ...shown.filter(([empty]) => empty)].map(
    ([, node]) => node,
  );
}

/** 고르는 값 한 줄: 그림 · 이름 · 값. 그림은 체크 칸과, 이름은 제목 글자와 같은 선에 섭니다. */
function Field({
  icon,
  label,
  className,
  children,
}: {
  /** 아이콘 이름, 또는 지금 값을 그리는 그림(상태) */
  icon: string | ReactElement;
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={className ? `item-detail-field ${className}` : "item-detail-field"}>
      {typeof icon === "string" ? <Icon name={icon} size={20} /> : icon}
      <span>{label}</span>
      {children}
    </label>
  );
}

/** 구역 이름 오른쪽의 행동. 글자는 짧게 두고 낭독 이름에 무엇을 하는지 모두 적습니다. */
export function SectionAction({
  icon = "plus",
  label,
  name,
  disabled,
  expanded,
  describedBy,
  onClick,
}: {
  icon?: string;
  label: string;
  name?: string;
  disabled?: boolean;
  expanded?: boolean;
  describedBy?: string;
  onClick(): void;
}) {
  return (
    <Button
      variant="ghost"
      size="sm"
      className="item-detail-section-action"
      aria-label={name ?? label}
      aria-expanded={expanded}
      aria-describedby={describedBy}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon name={icon} size={16} />
      {label}
    </Button>
  );
}

/**
 * 긴 글 칸(06 §6.1): [편집]을 누르면 글 칸과 [취소] [저장]. 저장하지 않은 글이 있으면 화면을 옮기기 전에 묻습니다.
 */
function LongTextSection({
  title,
  icon,
  value,
  note,
  onSave,
  maxLength = 20000,
  lead = false,
}: {
  title: string;
  icon: string;
  value: string;
  /** 쓰는 동안 칸 아래에 보일 한 줄(예: 나만 보는 메모) */
  note?: string;
  /** 이 글이 상세의 제목인 때(질문). 이름은 낭독에만 남기고 글을 제목 크기로 둡니다. */
  lead?: boolean;
  onSave(value: string): Promise<void>;
  maxLength?: number;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(value);
  const [saving, setSaving] = useState(false);
  const dirty = editing && text !== value;
  useNavigationGuard({
    dirty,
    busy: saving,
    label: title,
    exportDraft: () => ({ title, text }),
  });
  const empty = !value && !editing;
  return (
    <Section
      title={title}
      icon={icon}
      empty={empty}
      className={lead ? "is-lead" : undefined}
      action={
        !editing && (
          <SectionAction
            icon="edit"
            label={empty ? t("쓰기") : t("편집")}
            name={empty ? t("{label} 쓰기", { label: title }) : t("{label} 편집", { label: title })}
            onClick={() => {
              setText(value);
              setEditing(true);
            }}
          />
        )
      }
    >
      {editing ? (
        <form
          className="item-detail-edit"
          onSubmit={async (event) => {
            event.preventDefault();
            setSaving(true);
            try {
              await onSave(text.trim());
              setEditing(false);
            } catch (error) {
              toast.error(friendlyError(error));
            } finally {
              setSaving(false);
            }
          }}
        >
          <textarea
            aria-label={title}
            value={text}
            maxLength={maxLength}
            rows={5}
            autoFocus
            onChange={(event) => setText(event.target.value)}
          />
          {note && <p className="item-detail-note">{note}</p>}
          <div className="item-detail-actions is-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={saving}
              onClick={() => setEditing(false)}
            >
              {t("취소")}
            </Button>
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? t("저장 중") : t("저장")}
            </Button>
          </div>
        </form>
      ) : (
        value && <p className={lead ? "item-detail-lead" : "item-detail-text"}>{value}</p>
      )}
    </Section>
  );
}

/** 미팅 한 줄: 날짜 칸 · 이름 · 이 항목과의 사이. 누르면 그 기록으로 갑니다. */
function MeetingRow({
  researchId,
  meeting,
  role,
  tab,
}: {
  researchId: string;
  meeting: Meeting;
  role?: string;
  tab?: "record";
}) {
  return (
    <Link
      className="item-detail-row"
      to={`/r/${researchId}/meetings/${meeting.id}${tab ? `?tab=${tab}` : ""}`}
    >
      {meeting.date ? <DateChip date={meeting.date} /> : <Icon name="calendar" size={20} />}
      <span>
        {meeting.title}
        {meeting.date && <span className="sr-only"> {formatDate(meeting.date)}</span>}
        {role && <small>{role}</small>}
      </span>
      <Icon name="chevron-right" size={16} />
    </Link>
  );
}

/** 이 항목과 이어진 미팅을 한 구역에 모읍니다: 나온 기록 먼저, 가져간 미팅 다음. 같은 미팅이면 한 줄입니다. */
function MeetingsSection({
  researchId,
  sourceId,
  brought = [],
  onBring,
}: {
  researchId: string;
  sourceId?: string;
  brought?: Meeting[];
  /** 다음 미팅에 아직 넣지 않았을 때만 */
  onBring?: () => void;
}) {
  const { data } = useWorkspace();
  const found = data.meetings.find(
    (item) => item.id === sourceId && item.researchId === researchId,
  );
  const source = found?.archivedAt ? undefined : found;
  const empty = !sourceId && !brought.length;
  return (
    <Section
      title={empty ? t("다음 미팅") : t("미팅")}
      icon="calendar"
      empty={empty}
      action={
        onBring && (
          <SectionAction
            label={empty ? t("가져가기") : t("다음 미팅에 가져가기")}
            name={t("다음 미팅에 가져가기")}
            onClick={onBring}
          />
        )
      }
    >
      {sourceId && !source && (
        <p className="item-detail-empty">
          {found
            ? t("보관한 원문이에요. 미팅을 복원하면 다시 열 수 있어요.")
            : t("기록을 열 수 없어요.")}
        </p>
      )}
      {source && (
        <MeetingRow
          researchId={researchId}
          meeting={source}
          role={
            brought.some((item) => item.id === source.id)
              ? t("나온 기록 · 가져간 미팅")
              : t("나온 기록")
          }
        />
      )}
      {brought
        .filter((item) => item.id !== source?.id)
        .map((item) => (
          <MeetingRow
            key={item.id}
            researchId={researchId}
            meeting={item}
            role={t("가져간 미팅")}
          />
        ))}
    </Section>
  );
}

function TitleField({
  value,
  onSave,
  label,
}: {
  value: string;
  onSave(value: string): void;
  label: string;
}) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  // 긴 제목도 끝까지 읽을 수 있게 줄 수에 맞춰 높이를 늘립니다(글 제목 칸과 같은 방식).
  const field = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const element = field.current;
    if (!element) return;
    const fit = () => {
      element.style.height = "auto";
      element.style.height = `${element.scrollHeight}px`;
    };
    fit();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(fit);
    observer.observe(element.parentElement ?? element);
    return () => observer.disconnect();
  }, [text]);
  const commit = () => {
    const next = text.trim();
    if (!next) setText(value);
    else if (next !== value) onSave(next);
  };
  return (
    <textarea
      ref={field}
      rows={1}
      className="item-detail-title"
      aria-label={label}
      value={text}
      maxLength={200}
      onChange={(event) =>
        setText(event.target.value.replace(/\r\n|\r|\n/g, " "))
      }
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === "Enter") {
          event.preventDefault();
          event.currentTarget.blur();
        }
        if (event.key === "Escape") {
          event.stopPropagation();
          setText(value);
        }
      }}
    />
  );
}

function Quote({
  text,
  meetingId,
  researchId,
  audio,
}: {
  text?: string;
  meetingId?: string;
  researchId: string;
  /** 전사문에서 고른 구간으로 만든 기록이면 그 구간 녹음 듣기 */
  audio?: { source: NonNullable<Feedback["audioSource"]>; label: string };
}) {
  const { data } = useWorkspace();
  if (!text && !audio) return null;
  const source = data.meetings.find(
    (item) => item.id === meetingId && item.researchId === researchId && !item.archivedAt,
  );
  if (meetingId && !source)
    return (
      <Section title={t("원문")} icon="quote">
        <p className="item-detail-empty">{t("기록을 열 수 없어요.")}</p>
      </Section>
    );
  return (
    <Section title={t("원문")} icon="quote">
      {text && <blockquote className="item-detail-quote">{text}</blockquote>}
      {audio && <SourceAudioClip source={audio.source} label={audio.label} />}
      {source && <MeetingRow researchId={researchId} meeting={source} tab="record" />}
    </Section>
  );
}

/** 휴대폰에서 PDF를 읽다 남긴 메모가 가리키는 파일. 누르면 그 버전의 그 쪽이 열립니다(D22). */
function SourcePdf({ researchId, task }: { researchId: string; task: Task }) {
  const { data } = useWorkspace();
  const reference = task.pdfRef;
  if (!reference) return null;
  const version = data.versions.find(
    (item) => item.id === reference.versionId && !item.archivedAt,
  );
  const material = version
    ? data.materials.find(
        (item) =>
          item.id === version.materialId &&
          item.researchId === researchId &&
          !item.archivedAt,
      )
    : undefined;
  if (!version || !material)
    return (
      <Section title={t("나온 PDF")} icon="file">
        <p className="item-detail-empty">{t("PDF를 열 수 없어요.")}</p>
      </Section>
    );
  return (
    <Section title={t("나온 PDF")} icon="file">
      <Link
        className="item-detail-row"
        to={materialPageHref(researchId, material.id, version.id, reference.page)}
      >
        <FileGlyph fileName={version.fileName} />
        <span>
          {material.title}
          <small>
            {reference.page
              ? t("v{number} · {page}쪽", {
                  number: version.number,
                  page: reference.page,
                })
              : `v${version.number}`}
          </small>
        </span>
        <Icon name="chevron-right" size={16} />
      </Link>
    </Section>
  );
}

/** 교수님 의견에서 옮긴 할 일이 나온 검토. 누르면 그 검토의 그 쪽이 열립니다(07 3-1의 10). */
function SourceReview({ task }: { task: Task }) {
  const { data } = useWorkspace();
  const reference = task.reviewRef;
  if (!reference) return null;
  const round = data.rounds.find(
    (item) =>
      item.id === reference.roundId && item.requestId === reference.requestId,
  );
  if (!round)
    return (
      <Section title={t("나온 검토")} icon="message">
        <p className="item-detail-empty">{t("검토를 열 수 없어요.")}</p>
      </Section>
    );
  return (
    <Section title={t("나온 검토")} icon="message">
      <Link className="item-detail-row" to={reviewRefHref(reference)}>
        <Icon name="message" size={20} />
        <span>
          {round.title}
          <small>
            {reference.page
              ? t("{number}차 검토 · {page}쪽", {
                  number: round.number,
                  page: reference.page,
                })
              : t("{number}차 검토", { number: round.number })}
          </small>
        </span>
        <Icon name="chevron-right" size={16} />
      </Link>
    </Section>
  );
}

/** 상세 안에서 다른 항목을 여는 줄. 주소를 쌓아 뒤로 가기로 앞 항목에 돌아갑니다. */
function DetailRow({
  target,
  children,
}: {
  target: DetailRef;
  children: ReactNode;
}) {
  const open = useOpenDetail();
  return (
    <button
      type="button"
      className="item-detail-row"
      onClick={() => open(target)}
    >
      {children}
    </button>
  );
}

function TaskCheckRow({ task }: { task: Task }) {
  const { save } = useWorkspace();
  const completion = useTaskCompletion(save);
  const done = task.status === "done";
  return (
    <div className="item-detail-task">
      <Checkbox
        size="small"
        checked={done}
        icon={<DrawnCheck />}
        aria-label={t("{title} 완료", { title: task.title })}
        disabled={!!task.archivedAt || completion.busy.has(task.id)}
        onCheckedChange={() => void completion.toggle(task)}
      />
      <DetailRow target={{ kind: "task", id: task.id }}>
        <span>
          <span className={done ? "is-done" : undefined}>{task.title}</span>
          {task.dueDate && <small>{formatDate(task.dueDate)}</small>}
        </span>
      </DetailRow>
    </div>
  );
}

function AddTaskButton({
  researchId,
  title,
  feedbackIds = [],
  documentId,
  inHead = false,
}: {
  researchId: string;
  title: string;
  feedbackIds?: string[];
  documentId?: string;
  /** 구역 이름 오른쪽에 둘 때. 구역 이름이 이미 '할 일'이라 글자는 '추가'만 둡니다. */
  inHead?: boolean;
}) {
  const { data, save, remove } = useWorkspace();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant={inHead ? "ghost" : "outline"}
      size="sm"
      className={inHead ? "item-detail-section-action" : undefined}
      aria-label={inHead ? t("할 일 추가") : undefined}
      disabled={busy || !title.trim()}
      onClick={async () => {
        setBusy(true);
        try {
          // 볼 수 있는 피드백만 잇습니다. 남의 비공개 피드백이 섞이면 서버가 저장을 거부해요.
          const visible = new Set(data.feedback.map((entry) => entry.id));
          const task = await save(
            "tasks",
            feedbackTask(researchId, {
              title,
              feedbackIds: feedbackIds?.filter((id) => visible.has(id)),
              documentId,
            }),
          );
          toast.success(t("할 일을 추가했어요."), {
            duration: 6000,
            action: {
              label: t("되돌리기"),
              onClick: () => void remove("tasks", task.id),
            },
          });
        } catch (error) {
          toast.error(friendlyError(error));
        } finally {
          setBusy(false);
        }
      }}
    >
      <Icon name="plus" size={16} />
      {inHead ? t("추가") : t("할 일 추가")}
    </Button>
  );
}

function TaskBody({ researchId, task }: { researchId: string; task: Task }) {
  const { data, save } = useWorkspace();
  const completion = useTaskCompletion(save);
  const instant = useInstantSave();
  const [resultDraft, setResultDraft] = useState<RevisionResult | null>(null);
  // 기한 칸은 타이핑하는 동안 화면에만 두고, 입력을 마치면 저장합니다(QA-01).
  const [dueDraft, setDueDraft] = useState(task.dueDate ?? "");
  useEffect(() => setDueDraft(task.dueDate ?? ""), [task.dueDate]);
  const feedback = data.feedback.filter(
    (item) => task.feedbackIds.includes(item.id) && !item.archivedAt,
  );
  const otherFeedback = data.feedback.filter(
    (item) =>
      item.researchId === researchId &&
      !item.archivedAt &&
      !task.feedbackIds.includes(item.id),
  );
  const plan = task.planId
    ? data.plans.find((item) => item.id === task.planId)
    : undefined;
  const meetings = data.meetings.filter(
    (meeting) => meeting.taskIds.includes(task.id) && !meeting.archivedAt,
  );
  const research = data.researches.find((item) => item.id === researchId);
  const next = selectNextMeeting(
    data.meetings.filter((meeting) => meeting.researchId === researchId),
    research?.nextMeetingId,
  );
  const results = data.results.filter(
    (result) => result.taskIds.includes(task.id) && !result.archivedAt,
  );
  const done = task.status === "done";
  const sourceRecordId = taskRecordId(
    task,
    data.feedback.filter((item) => item.researchId === researchId && !item.archivedAt),
    data.meetings.filter((item) => item.researchId === researchId),
  );

  async function bringToNext() {
    if (!next) return;
    try {
      await save("meetings", {
        ...next,
        taskIds: [...new Set([...next.taskIds, task.id])],
      });
      toast.success(t("‘{title}’에 가져가요.", { title: next.title }));
    } catch (error) {
      toast.error(friendlyError(error));
    }
  }

  const late = !done && !!task.dueDate && task.dueDate < kstDateKey(new Date().toISOString());
  const hasSource = !!task.sourceQuote || !!task.reviewRef || !!task.pdfRef;
  // 원문 구역이 나온 기록까지 보여 주므로, 원문이 없을 때만 미팅 구역에 나온 기록을 넣습니다.
  const sourceId = task.sourceQuote ? undefined : sourceRecordId;
  return (
    <>
      <div className="item-detail-headline">
        <Checkbox
          size="small"
          checked={done}
          icon={<DrawnCheck />}
          aria-label={t("완료")}
          disabled={!!task.archivedAt || completion.busy.has(task.id)}
          onCheckedChange={() => void completion.toggle(task)}
        />
        <TitleField
          label={t("할 일 제목")}
          value={task.title}
          onSave={(title) => void instant("task", task, { title })}
        />
      </div>
      <div className="item-detail-fields">
        <Field
          icon={
            <FeedbackStateIcon
              status={done ? "recorded" : task.status === "doing" ? "in_progress" : "unprocessed"}
            />
          }
          label={t("상태")}
        >
          <CompactSelect
            label={t("상태")}
            value={task.status}
            onChange={(value) =>
              void completion.toggle(task, value as Task["status"])
            }
            options={(Object.keys(taskLabels) as Task["status"][]).map(
              (key) => ({
                value: key,
                label: taskLabels[key],
              }),
            )}
          />
        </Field>
        <Field icon="flag" label={t("우선순위")}>
          <CompactSelect
            label={t("우선순위")}
            value={task.priority}
            onChange={(value) =>
              void instant("task", task, {
                priority: value as Task["priority"],
              })
            }
            options={(Object.keys(priorityLabels) as Task["priority"][]).map(
              (key) => ({
                value: key,
                label: priorityLabels[key],
              }),
            )}
          />
        </Field>
        <Field
          icon="calendar"
          label={t("기한")}
          className={late ? "item-detail-date is-late" : "item-detail-date"}
        >
          <DateField
            size="medium"
            aria-label={t("기한")}
            value={dueDraft}
            onChange={setDueDraft}
            onCommit={(value, savable) => {
              // 입력을 마쳤을 때만 저장합니다(QA-01). 덜 쓴 날짜면 저장된 값으로 되돌려요.
              if (!savable) {
                setDueDraft(task.dueDate ?? "");
                return;
              }
              if ((value || null) === (task.dueDate ?? null)) return;
              void instant("task", task, { dueDate: value || null });
            }}
          />
        </Field>
      </div>
      {arrange([
        [
          !task.description,
          <LongTextSection
            key="description"
            title={t("설명")}
            icon="list"
            value={task.description}
            onSave={async (description) => {
              await save("tasks", { ...task, description });
            }}
          />,
        ],
        hasSource && [
          false,
          <Fragment key="source">
            <Quote
              text={task.sourceQuote}
              meetingId={sourceRecordId}
              researchId={researchId}
            />
            <SourceReview task={task} />
            <SourcePdf researchId={researchId} task={task} />
          </Fragment>,
        ],
        (!!task.documentId ||
          data.documents.some((doc) => doc.researchId === researchId && !doc.archivedAt)) && [
          !task.documentId,
          <DocTarget key="doc" researchId={researchId} task={task} />,
        ],
        (feedback.length > 0 || otherFeedback.length > 0) && [
          !feedback.length,
          <Section
            key="feedback"
            title={feedback.length ? t("연결된 피드백") : t("피드백")}
            icon="feedback"
            empty={!feedback.length}
            action={
              otherFeedback.length > 0 && (
                <CompactCombobox
                  className="item-detail-section-pick"
                  label={t("피드백 잇기")}
                  placeholder={t("잇기")}
                  value=""
                  onChange={(id) => {
                    if (id)
                      void instant("task", task, (latest) => ({
                        feedbackIds: [...(latest as Task).feedbackIds, id],
                      }));
                  }}
                  options={otherFeedback.map((item) => ({
                    value: item.id,
                    label: item.title,
                  }))}
                />
              )
            }
          >
        {feedback.map((item) => (
          <div key={item.id} className="item-detail-task">
            <DetailRow target={{ kind: "feedback", id: item.id }}>
              <FeedbackStateIcon status={item.status} />
              <span title={item.title}>
                {item.title}
                <small>{feedbackLabels[item.status]}</small>
              </span>
            </DetailRow>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={t("‘{title}’ 연결 빼기", { title: item.title })}
              onClick={() =>
                void instant("task", task, (latest) => ({
                  feedbackIds: (latest as Task).feedbackIds.filter(
                    (id) => id !== item.id,
                  ),
                }))
              }
            >
              <Icon name="close" size={14} />
            </Button>
          </div>
        ))}
          </Section>,
        ],
        !!plan && [
          false,
          <Section key="plan" title={t("수정 방법")} icon="edit">
            <p className="item-detail-text">
              {plan.title || t("제목 없는 수정 방법")}
              {plan.status === "cancelled" && (
                <small className="item-detail-muted">
                  {" · "}
                  {t("선택 취소됨")}
                </small>
              )}
            </p>
          </Section>,
        ],
        // 다음 미팅이 없고 가져간 적도 없으면 할 수 있는 일이 없는 줄이라 두지 않습니다.
        (!!sourceId || meetings.length > 0 || !!next) && [
          !sourceId && !meetings.length,
          <MeetingsSection
            key="meetings"
            researchId={researchId}
            sourceId={sourceId}
            brought={meetings}
            onBring={
              next && !next.taskIds.includes(task.id) ? () => void bringToNext() : undefined
            }
          />,
        ],
        [
          !results.length,
          <ResultsSection
            key="results"
            results={results}
            onAdd={() => setResultDraft(newResultDraft(researchId, { task }))}
          />,
        ],
      ])}
      <ResultEditorDialog
        researchId={researchId}
        draft={resultDraft}
        setDraft={setResultDraft}
      />
    </>
  );
}

/** 이 항목의 수정 결과 줄. 연결한 파일이 있으면 그 파일 그림을 앞에 둡니다. */
function ResultsSection({
  results,
  onAdd,
}: {
  results: RevisionResult[];
  onAdd(): void;
}) {
  const { data } = useWorkspace();
  return (
    <Section
      title={t("수정 결과")}
      icon="result"
      empty={!results.length}
      action={<SectionAction label={t("추가")} name={t("수정 결과 추가")} onClick={onAdd} />}
    >
      {results.map((result) => {
        const version = data.versions.find((item) => item.id === result.versionId);
        return (
          <DetailRow key={result.id} target={{ kind: "result", id: result.id }}>
            {version ? <FileGlyph fileName={version.fileName} /> : <FileGlyph kind="writing" />}
            <span>
              {result.title}
              {version && result.location && <small>{result.location}</small>}
            </span>
            <Icon name="chevron-right" size={16} />
          </DetailRow>
        );
      })}
    </Section>
  );
}

/**
 * 고칠 글(IA v2 06 항목 상세): 글을 고르고 그 글의 제목에서 위치를 고릅니다.
 * 위치를 고르지 않으면 글 맨 위 여백에 보입니다(05 §3.5).
 */
function DocTarget({ researchId, task }: { researchId: string; task: Task }) {
  const { data } = useWorkspace();
  const instant = useInstantSave();
  const [editing, setEditing] = useState(false);
  const docs = data.documents
    .filter((d) => d.researchId === researchId && !d.archivedAt)
    .sort((a, b) => a.title.localeCompare(b.title, "ko"));
  const doc = docs.find((d) => d.id === task.documentId);
  const headings = doc ? [...new Set(documentOutline(doc.content, 200))] : [];
  const anchor = task.sectionAnchor ?? "";
  // 고른 제목 아래 문단(04 결정안 3절). 여백은 고른 문단 높이에만 보이고, 잃으면 다시 지정을 권해요.
  const blocks = doc ? docBlocks(doc.content) : [];
  const place = taskPlace(task, blocks);
  const section =
    place.block !== null && blocks[place.block]
      ? blocks[place.block].section
      : anchor
        ? blocks.findIndex(
            (block) => block.kind === "heading" && block.text === anchor,
          )
        : -1;
  const paragraphs = [
    ...new Set(
      blocks
        .filter(
          (block) =>
            block.kind === "text" && block.section === section && block.text,
        )
        .map((block) => blockExcerpt(block.text)),
    ),
  ];
  const excerpt = task.sectionExcerpt ?? "";
  const shorten = (text: string) =>
    text.length > 40 ? `${text.slice(0, 40)}…` : text;
  const pick = (
    <CompactCombobox
      className={task.documentId ? undefined : "item-detail-section-pick"}
      label={t("글")}
      placeholder={t("고르기")}
      value={task.documentId ?? ""}
      onChange={(value) =>
        void instant("task", task, {
          documentId: value || undefined,
          sectionAnchor: undefined,
          sectionExcerpt: undefined,
        })
      }
      options={[
        ...(task.documentId ? [{ value: "", label: t("고르지 않음") }] : []),
        ...(task.documentId && !doc
          ? [{ value: task.documentId, label: t("찾을 수 없는 글") }]
          : []),
        ...docs.map((d) => ({ value: d.id, label: d.title })),
      ]}
    />
  );
  if (!task.documentId)
    return <Section title={t("고칠 글")} icon="edit" empty action={docs.length > 0 && pick} />;
  // 글을 찾을 수 없거나 고친 자리를 잃었으면 다시 고르는 칸을 바로 보입니다.
  const picking = editing || !doc || !!place.relink;
  return (
    <Section
      title={t("고칠 글")}
      icon="edit"
      action={
        doc &&
        !place.relink && (
          <SectionAction
            icon={editing ? "check" : "edit"}
            label={editing ? t("완료") : t("편집")}
            name={editing ? t("완료") : t("{label} 편집", { label: t("고칠 글") })}
            onClick={() => setEditing(!editing)}
          />
        )
      }
    >
      {doc && !editing && (
        <Link
          className="item-detail-row"
          to={`/r/${researchId}/docs/w/${doc.id}${
            anchor ? `?at=${encodeURIComponent(anchor)}` : ""
          }`}
        >
          <FileGlyph kind="writing" />
          <span>
            {doc.title}
            {anchor && <small>{anchor}</small>}
          </span>
          <Icon name="chevron-right" size={16} />
        </Link>
      )}
      {picking && (
      <div className="item-detail-fields">
        <Field icon="file" label={t("글")}>
          {pick}
        </Field>
        {doc && (
          <Field icon="pin" label={t("위치")}>
            <CompactCombobox
              label={t("위치")}
              placeholder={t("글 맨 위")}
              value={anchor}
              onChange={(value) =>
                void instant("task", task, {
                  sectionAnchor: value || undefined,
                  sectionExcerpt: undefined,
                })
              }
              options={[
                { value: "", label: t("글 맨 위") },
                ...(anchor && !headings.includes(anchor)
                  ? [
                      {
                        value: anchor,
                        label: t("찾을 수 없는 제목 · {title}", {
                          title: anchor,
                        }),
                      },
                    ]
                  : []),
                ...headings.map((heading) => ({
                  value: heading,
                  label: heading,
                })),
              ]}
            />
          </Field>
        )}
        {doc && (paragraphs.length > 0 || excerpt) && (
          <Field icon="list" label={t("문단")}>
            <CompactCombobox
              label={t("문단")}
              placeholder={anchor ? t("제목 바로 아래") : t("글 맨 위")}
              value={excerpt}
              onChange={(value) =>
                void instant("task", task, {
                  sectionExcerpt: value || undefined,
                })
              }
              options={[
                {
                  value: "",
                  label: anchor ? t("제목 바로 아래") : t("글 맨 위"),
                },
                ...(excerpt && !paragraphs.includes(excerpt)
                  ? [
                      {
                        value: excerpt,
                        label: t("찾을 수 없는 문단 · {text}", {
                          text: shorten(excerpt),
                        }),
                      },
                    ]
                  : []),
                ...paragraphs.map((text) => ({
                  value: text,
                  label: shorten(text),
                })),
              ]}
            />
          </Field>
        )}
      </div>
      )}
      {doc && place.relink && (
        <p className="item-detail-relink" role="status">
          <Icon name="warning" size={14} />
          {relinkMessage(place.relink)}
        </p>
      )}
    </Section>
  );
}

/** 이 수정 결과가 담긴 검토 요청의 최신 차수와 교수 응답 */
function latestReview(data: WorkspaceData, resultIds: string[]) {
  const items = data.reviewItems.filter((item) =>
    item.resultId !== null && resultIds.includes(item.resultId),
  );
  const rounds = data.rounds
    .filter((round) => items.some((item) => item.id === round.itemId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const round = rounds[0];
  if (!round) return null;
  const response = data.responses
    .filter((item) => item.roundId === round.id)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
  return {
    round,
    response,
    href: `/reviews/${round.requestId}?item=${round.itemId}&round=${round.id}`,
  };
}

function ReviewSection({
  researchId,
  resultIds,
  feedbackIds,
}: {
  researchId: string;
  resultIds: string[];
  feedbackIds: string[];
}) {
  const { data } = useWorkspace();
  const review = latestReview(data, resultIds);
  if (review)
    return (
      <Section
        title={t("교수님 의견")}
        icon="message"
        action={
          <Link className="item-detail-section-link" to={review.href}>
            {t("검토 열기")}
            <Icon name="chevron-right" size={16} />
          </Link>
        }
      >
        <p className="item-detail-badge" data-result={review.response?.result}>
          {review.response ? responseLabels[review.response.result] : t("검토 전")}
        </p>
        {review.response?.comment && (
          <>
            <blockquote className="item-detail-quote">
              {review.response.comment.slice(0, 160)}
            </blockquote>
            <div className="item-detail-actions">
              <AddTaskButton
                researchId={researchId}
                title={review.response.comment}
                feedbackIds={feedbackIds}
              />
            </div>
          </>
        )}
      </Section>
    );
  if (inHiddenReview(data.hiddenReviewResults, resultIds))
    // 공유가 중지돼 볼 수 없는 요청에 담겨 있어요. '요청 전'으로 보이지 않게 해요(QA-32).
    return (
      <Section title={t("교수님 의견")} icon="message">
        <p className="item-detail-empty">
          {t(
            "공유가 중지된 검토 요청에 담긴 수정 결과예요. 지금은 이 계정에서 검토 내용을 볼 수 없어요.",
          )}
        </p>
      </Section>
    );
  return (
    <Section
      title={t("교수님 의견")}
      icon="message"
      empty
      action={
        resultIds.length ? (
          <Link className="item-detail-section-link" to={`?new=review&result=${resultIds[0]}`}>
            {t("검토 요청 만들기")}
            <Icon name="chevron-right" size={16} />
          </Link>
        ) : (
          // 지금은 누를 것이 없으니 꺼진 단추 대신 순서만 알려 줍니다.
          <span className="item-detail-muted">{t("수정 결과가 먼저예요")}</span>
        )
      }
    />
  );
}

/** 피드백 하나가 지나는 다섯 단계의 그림. 단계마다 자기 상태만 그리고 합치지 않습니다(DR-STATE-05). */
const STEP_NAME: Record<ProgressStep["key"], string> = {
  feedback: t("피드백"),
  plans: t("수정 방법"),
  tasks: t("할 일"),
  results: t("수정 결과"),
  review: t("교수 확인"),
};
function ProgressLine({ steps, tasks }: { steps: ProgressStep[]; tasks: Task[] }) {
  const done = tasks.filter((task) => task.status === "done").length;
  return (
    <ol className="item-detail-progress" aria-label={t("진행")}>
      {steps.map((step) => {
        const revise = step.key === "review" && step.value === t("추가 수정 필요");
        const part = step.key === "tasks" && step.filled && done < tasks.length;
        return (
          <li
            key={step.key}
            data-filled={step.filled || undefined}
            data-revise={revise || undefined}
            aria-label={`${step.label}: ${step.value}`}
          >
            <FeedbackStateIcon
              status={
                !step.filled ? "unprocessed" : revise ? "revise" : part ? "in_progress" : "recorded"
              }
              done={part ? done : 1}
              total={part ? tasks.length : 1}
            />
            <span aria-hidden="true">{STEP_NAME[step.key]}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** 다음에 할 일 한 줄. 지금 할 수 있는 일이 하나로 정해질 때만 보입니다. */
function NextStep({
  researchId,
  resultIds,
  allDone,
  onAddResult,
}: {
  researchId: string;
  resultIds: string[];
  allDone: boolean;
  onAddResult(): void;
}) {
  const { data } = useWorkspace();
  const review = latestReview(data, resultIds);
  if (review) {
    const revise = review.response?.result === "changes_requested";
    if (review.response && !revise) return null;
    return (
      <Link className="item-detail-next" to={review.href}>
        <Icon name={revise ? "message" : "clock"} size={20} />
        <span>{revise ? t("교수님이 더 고쳐 달라고 했어요") : t("교수님 답을 기다리고 있어요")}</span>
        <Icon name="chevron-right" size={16} />
      </Link>
    );
  }
  if (resultIds.length && !inHiddenReview(data.hiddenReviewResults, resultIds))
    return (
      <Link className="item-detail-next" to={`?new=review&result=${resultIds[0]}`}>
        <Icon name="send" size={20} />
        <span>{t("이제 교수님께 검토를 요청해요")}</span>
        <Icon name="chevron-right" size={16} />
      </Link>
    );
  if (!resultIds.length && allDone)
    return (
      <Press className="item-detail-next" onClick={onAddResult}>
        <Icon name="edit" size={20} />
        <span>{t("이제 고친 내용을 남겨요")}</span>
        <Icon name="chevron-right" size={16} />
      </Press>
    );
  return null;
}

function FeedbackBody({
  researchId,
  feedback,
}: {
  researchId: string;
  feedback: Feedback;
}) {
  const { data, save } = useWorkspace();
  const { pathname } = useLocation();
  const activeDocumentId = pathname.match(/\/docs\/w\/([^/]+)\/?$/)?.[1];
  const instant = useInstantSave();
  const [resultDraft, setResultDraft] = useState<RevisionResult | null>(null);
  const plans = data.plans.filter(
    (plan) => plan.feedbackId === feedback.id && !plan.archivedAt,
  );
  const tasks = data.tasks.filter(
    (task) => task.feedbackIds.includes(feedback.id) && !task.archivedAt,
  );
  const results = data.results.filter(
    (result) => result.feedbackIds.includes(feedback.id) && !result.archivedAt,
  );
  const progress = feedbackProgress({
    feedback,
    plans,
    tasks,
    results,
    reviewItems: data.reviewItems,
    rounds: data.rounds,
    responses: data.responses,
  });
  const allDone =
    tasks.length > 0 && tasks.every((task) => task.status === "done");
  const linkedDocuments = tasks.flatMap((task) => {
    const doc = data.documents.find((item) => item.id === task.documentId && item.researchId === researchId && !item.archivedAt);
    return doc ? [{ task, doc }] : [];
  });
  const resultIds = results.map((result) => result.id);
  // 원문 구역이 나온 기록까지 보여 주므로, 원문이 없을 때만 나온 기록을 따로 둡니다.
  const quoted = !!feedback.sourceQuote || !!feedback.audioSource;
  return (
    <>
      <TitleField
        label={t("피드백 제목")}
        value={feedback.title}
        onSave={(title) => void instant("feedback", feedback, { title })}
      />
      <ProgressLine steps={progress} tasks={tasks} />
      <NextStep
        researchId={researchId}
        resultIds={resultIds}
        allDone={allDone}
        onAddResult={() => setResultDraft(newResultDraft(researchId, { feedback }))}
      />
      <div className="item-detail-fields">
        <Field
          icon={
            <FeedbackStateIcon
              status={feedback.status}
              done={tasks.filter((task) => task.status === "done").length}
              total={tasks.length}
            />
          }
          label={t("상태")}
        >
          <CompactSelect
            label={t("상태")}
            value={feedback.status}
            onChange={(value) =>
              void instant("feedback", feedback, {
                status: value as Feedback["status"],
              })
            }
            options={(Object.keys(feedbackLabels) as Feedback["status"][]).map(
              (key) => ({
                value: key,
                label: feedbackLabels[key],
              }),
            )}
          />
        </Field>
      </div>
      <Quote
        text={feedback.sourceQuote}
        meetingId={feedback.meetingId}
        researchId={researchId}
        audio={
          feedback.audioSource
            ? { source: feedback.audioSource, label: feedback.title }
            : undefined
        }
      />
      {arrange([
        [
          !feedback.body,
          <LongTextSection
            key="body"
            title={t("내용")}
            icon="list"
            value={feedback.body}
            onSave={async (body) => {
              if (!body) throw new Error(t("피드백 내용을 입력해 주세요."));
              await save("feedback", { ...feedback, body });
            }}
          />,
        ],
        !quoted && !!feedback.meetingId && [
          false,
          <MeetingsSection key="source" sourceId={feedback.meetingId} researchId={researchId} />,
        ],
        linkedDocuments.length > 0 && [
          false,
          <Section key="docs" title={t("고칠 글")} icon="edit">
            {linkedDocuments.map(({ task, doc }) => {
              const anchor = task.sectionAnchor;
              const place = taskPlace(task, docBlocks(doc.content));
              const hasAnchor = !!anchor && place.block !== null;
              return (
                <Link
                  key={task.id}
                  className="item-detail-row"
                  to={`/r/${researchId}/docs/w/${doc.id}${hasAnchor ? `?at=${encodeURIComponent(anchor)}` : ""}`}
                >
                  <FileGlyph kind="writing" />
                  <span>
                    {doc.title}
                    {hasAnchor && <small>{anchor}</small>}
                    {place.relink && <small>{relinkMessage(place.relink)}</small>}
                  </span>
                  <Icon name="chevron-right" size={16} />
                </Link>
              );
            })}
          </Section>,
        ],
        [
          !plans.length,
          <FeedbackPlans
            key="plans"
            researchId={researchId}
            feedback={feedback}
            plans={plans}
          />,
        ],
        [
          !tasks.length,
          <Section
            key="tasks"
            title={t("할 일")}
            icon="tasks"
            empty={!tasks.length}
            action={
              <AddTaskButton
                inHead
                researchId={researchId}
                title={feedback.title}
                feedbackIds={[feedback.id]}
                documentId={
                  data.documents.find(
                    (d) =>
                      d.id === activeDocumentId && d.researchId === researchId && !d.archivedAt,
                  )?.id
                }
              />
            }
          >
            {tasks.map((task) => (
              <TaskCheckRow key={task.id} task={task} />
            ))}
          </Section>,
        ],
        [
          !results.length,
          <ResultsSection
            key="results"
            results={results}
            onAdd={() => setResultDraft(newResultDraft(researchId, { feedback }))}
          />,
        ],
        [
          !results.length ||
            (!latestReview(data, resultIds) && !inHiddenReview(data.hiddenReviewResults, resultIds)),
          <ReviewSection
            key="review"
            researchId={researchId}
            resultIds={resultIds}
            feedbackIds={[feedback.id]}
          />,
        ],
        [
          !feedback.notes,
          <LongTextSection
            key="notes"
            title={t("개인 메모")}
            icon="lock"
            value={feedback.notes ?? ""}
            note={t("나만 볼 수 있는 메모예요. 교수님과 공동연구자에게는 보이지 않아요.")}
            onSave={async (notes) => {
              await save("feedback", { ...feedback, notes });
            }}
          />,
        ],
      ])}
      {/* 상세 위에서 바로 엽니다(지금 수정 결과 대화상자). */}
      <ResultEditorDialog
        researchId={researchId}
        draft={resultDraft}
        setDraft={setResultDraft}
      />
    </>
  );
}

function DecisionBody({
  researchId,
  decision,
}: {
  researchId: string;
  decision: Decision;
}) {
  const { data } = useWorkspace();
  const replaced = data.decisions.find(
    (item) => item.id === decision.replacesId,
  );
  return (
    <>
      <p className="item-detail-lead is-title">{decision.text}</p>
      {decision.reason && (
        <Section title={t("이유")} icon="info">
          <p className="item-detail-text">{decision.reason}</p>
        </Section>
      )}
      {replaced && (
        <Section title={t("바꾼 이전 결정")} icon="undo">
          <DetailRow target={{ kind: "decision", id: replaced.id }}>
            <Icon name="undo" size={20} />
            <span>{replaced.text}</span>
            <Icon name="chevron-right" size={16} />
          </DetailRow>
        </Section>
      )}
      {decision.meetingId && (
        <MeetingsSection sourceId={decision.meetingId} researchId={researchId} />
      )}
      <Section
        title={t("할 일")}
        icon="tasks"
        empty
        action={<AddTaskButton inHead researchId={researchId} title={decision.text} />}
      />
    </>
  );
}

function QuestionBody({
  researchId,
  question,
}: {
  researchId: string;
  question: Question;
}) {
  const { data, save, user } = useWorkspace();
  const instant = useInstantSave();
  const meetings = data.meetings.filter(
    (meeting) =>
      meeting.questionIds.includes(question.id) && !meeting.archivedAt,
  );
  const resolved = question.status === "resolved";
  const research = data.researches.find((r) => r.id === researchId);
  const editable = !!research && !research.archivedAt && (
    research.ownerId === user.id ||
    data.members.some((m) => m.researchId === researchId && m.userId === user.id && m.status === "active")
  );
  return (
    <>
      <div className="item-detail-headline">
        <Hint label={resolved ? t("다시 열기") : t("해결했어요")}>
          <Press
            className="log-circle"
            aria-pressed={resolved}
            aria-label={t("해결했어요")}
            disabled={!editable}
            onClick={() =>
              void instant("question", question, {
                status: resolved ? "open" : "resolved",
              })
            }
          >
            {resolved && <Icon name="check" size={12} />}
          </Press>
        </Hint>
      {editable ? (
        <LongTextSection lead title={t("질문")} icon="help" value={question.text} maxLength={10000}
          onSave={async (text) => {
            if (!text) throw new Error(t("질문을 적어 주세요."));
            if (text === question.text) return;
            const saved = await save("questions", { ...question, text });
            toast.success(t("질문을 고쳤어요."), {
              duration: 6000,
              action: {
                label: t("되돌리기"),
                onClick: () => void save("questions", { ...saved, text: question.text })
                  .catch((error) => toast.error(friendlyError(error))),
              },
            });
          }}
        />
      ) : <p className="item-detail-lead">{question.text}</p>}
      </div>
      {(!!question.meetingId || meetings.length > 0) && (
        <MeetingsSection
          researchId={researchId}
          sourceId={question.meetingId ?? undefined}
          brought={meetings}
        />
      )}
    </>
  );
}

function ResultBody({
  researchId,
  result,
}: {
  researchId: string;
  result: RevisionResult;
}) {
  const { data } = useWorkspace();
  const instant = useInstantSave();
  // [편집]은 지금의 수정 결과 대화상자를 상세 위에서 엽니다(06 §6.6).
  const [draft, setDraft] = useState<RevisionResult | null>(null);
  const feedback = data.feedback.filter((item) =>
    result.feedbackIds.includes(item.id),
  );
  const tasks = data.tasks.filter((item) => result.taskIds.includes(item.id));
  const version = data.versions.find((item) => item.id === result.versionId && !item.archivedAt);
  const items = data.reviewItems.filter((item) => item.resultId === result.id);
  const needsFile =
    result.kind === "document" && (!result.versionId || !result.location);
  return (
    <>
      <TitleField
        label={t("수정 결과 제목")}
        value={result.title}
        onSave={(title) => void instant("result", result, { title })}
      />
      <Section
        title={t("수정한 내용")}
        icon="edit"
        empty={!result.description}
        action={
          <SectionAction icon="edit" label={t("편집")} onClick={() => setDraft({ ...result })} />
        }
      >
        {result.description && <p className="item-detail-text">{result.description}</p>}
      </Section>
      <Section title={t("교수님이 볼 파일")} icon="file">
        {version ? (
          <Link
            className="item-detail-row"
            to={`/r/${researchId}/docs/m/${version.materialId}?version=${version.id}`}
          >
            <FileGlyph fileName={version.fileName} />
            <span>
              {version.fileName}
              <small>
                {t("파일 버전 v{number}", { number: version.number })} ·{" "}
                {result.location || t("볼 위치 없음")}
              </small>
            </span>
            <Icon name="chevron-right" size={16} />
          </Link>
        ) : (
          <p className="item-detail-empty">
            {result.versionId
              ? t("연결한 파일 버전을 열 수 없어요.")
              : result.kind === "document"
              ? t("아직 파일을 연결하지 않았어요.")
              : t("문서 외 수정이라 파일 없이 위에 적은 설명만 보여요.")}
          </p>
        )}
        {needsFile && (
          <p className="item-detail-note">
            {t(
              "문서 수정에는 파일과 볼 위치가 필요해요. 편집에서 추가해 주세요.",
            )}
          </p>
        )}
      </Section>
      {feedback.length + tasks.length > 0 && (
        <Section title={t("연결된 피드백과 할 일")} icon="link">
          {feedback.map((item) => (
            <DetailRow key={item.id} target={{ kind: "feedback", id: item.id }}>
              <FeedbackStateIcon status={item.status} />
              <span>
                {item.title}
                <small>{feedbackLabels[item.status]}</small>
              </span>
              <Icon name="chevron-right" size={16} />
            </DetailRow>
          ))}
          {tasks.map((task) => (
            <TaskCheckRow key={task.id} task={task} />
          ))}
        </Section>
      )}
      {items.length ? (
        <Section title={t("교수님 의견")} icon="message">
          {items.map((item) => {
            const request = data.reviews.find(
              (review) => review.id === item.requestId,
            );
            const round = latestRound(data, item.id);
            const response = latestResponse(data, round?.id);
            const comments = data.comments.filter(
              (comment) => comment.roundId === round?.id,
            );
            return (
              <article key={item.id} className="item-detail-review">
                <div className="item-detail-review-head">
                  <strong>{request?.title ?? item.title}</strong>
                  <ResponseStatus response={response} />
                </div>
                <small className="item-detail-note">
                  {round
                    ? t("{number}차", { number: round.number })
                    : t("차수 없음")}
                  {response ? ` · ${timeText(response.createdAt)}` : ""}
                </small>
                {response?.comment && (
                  <blockquote className="item-detail-quote">
                    {response.comment}
                  </blockquote>
                )}
                {comments.length > 0 && (
                  <ul className="item-detail-comments">
                    {comments.map((comment) => (
                      <li key={comment.id}>
                        <small>
                          {comment.authorName}
                          {comment.resolved ? ` · ${t("해결됨")}` : ""}
                        </small>
                        {commentDisplayText(comment.body)}
                      </li>
                    ))}
                  </ul>
                )}
                <div className="item-detail-actions">
                  {request && data.rounds.filter((value) => value.itemId === item.id)
                    .sort((a, b) => b.number - a.number).map((value) => (
                      <Button key={value.id} variant="outline" size="sm" asChild>
                        <Link to={`/reviews/${request.id}?item=${item.id}&round=${value.id}`}>
                          {t("{number}차에 보낸 내용", { number: value.number })}
                        </Link>
                      </Button>
                    ))}
                  {response?.comment && (
                    <AddTaskButton
                      researchId={researchId}
                      title={response.comment}
                      feedbackIds={result.feedbackIds}
                    />
                  )}
                </div>
              </article>
            );
          })}
        </Section>
      ) : (
        <ReviewSection
          researchId={researchId}
          resultIds={needsFile ? [] : [result.id]}
          feedbackIds={result.feedbackIds}
        />
      )}
      <ResultEditorDialog
        researchId={researchId}
        draft={draft}
        setDraft={setDraft}
      />
    </>
  );
}
