import { PanelClose, PanelModeActions } from "@/components/margin-panel/PanelModeActions";
import { PanelToolbar } from "@/components/margin-panel/PanelToolbar";
import { t } from "@/lib/i18n";
import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Press } from "@/components/ui/press";
import { CompactCombobox } from "@/components/ui/compact-select";
import { Icon } from "@/components/icons";
import { Tabs } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useWorkspace } from "@/lib/workspace";
import { friendlyError } from "@/lib/supabase";
import { decisionLog, REASON_MAX } from "@/lib/decisions";
import { selectNextMeeting } from "@/lib/home-meeting";
import {
  formatDate,
  kstDateKey,
  recordBase,
  type Decision,
  type Question,
} from "@/lib/domain";
import type { DetailHistoryState } from "@/lib/item-detail";
import { DateChip } from "./DateChip";
import "@/components/tasks/tasks.css";
import { part } from "@/parts/store";
import "./log.css";

const DETAIL_STATE: DetailHistoryState = { layer: "detail", depth: 1 };

function detailSearch(value: string): string {
  const params = new URLSearchParams(window.location.search);
  params.set("detail", value);
  return `?${params.toString()}`;
}

/**
 * 결정·질문 창(IA v2 P3, 06 §4). `결정 | 질문 n` 전환.
 * 줄을 누르면 항목 상세가 창 위에 덮입니다. 보관한 줄은 맨 아래에서 펼쳐 복원합니다.
 */
export function LogPanel({
  researchId,
  onClose,
}: {
  researchId: string;
  onClose(): void;
}) {
  const { data } = useWorkspace();
  const [view, setView] = useState<"decisions" | "questions">("decisions");
  // 추가는 머리 줄 + 하나로(토스증권 옆 창처럼 기능 버튼은 머리에). 보기를 바꾸면 쓰던 입력을 닫아요.
  const [adding, setAdding] = useState(false);
  const openQuestions = data.questions.filter(
    (item) =>
      item.researchId === researchId &&
      !item.archivedAt &&
      item.status === "open",
  ).length;
  return (
    <section className="tasks-panel" aria-labelledby="log-panel-heading">
      <PanelToolbar
        head={
          <header className="tasks-panel-head panel-head">
            <h2 id="log-panel-heading">{t("결정")}</h2>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={view === "decisions" ? t("결정 추가") : t("질문 추가")}
              aria-expanded={adding}
              onClick={() => setAdding(true)}
            >
              <Icon name="plus" size={18} />
            </Button>
            <PanelModeActions />
            <PanelClose label={t("결정 창 닫기")} onClose={onClose} />
          </header>
        }
        tabs={
          // 시안 A: 옆 창 세 곳(할 일·결정·질문·자료)이 같은 밑줄 탭을 씁니다. 말은 미팅 정리 탭과 같게.
          <div className="tasks-panel-tabs">
            <Tabs
              label={t("결정 보기")}
              value={view}
              onChange={(value) => {
                setView(value as typeof view);
                setAdding(false);
              }}
              options={[
                { value: "decisions", label: t("결정 사항") },
                { value: "questions", label: t("질문"), count: openQuestions },
              ]}
            />
          </div>
        }
      />
      {/* 할 일 옆 창과 같은 본문 칸: 머리와 탭은 남고 목록만 스크롤돼요. */}
      <div className="tasks-panel-body">
        {view === "decisions" ? (
          <Decisions researchId={researchId} adding={adding} setAdding={setAdding} />
        ) : (
          <Questions researchId={researchId} adding={adding} setAdding={setAdding} />
        )}
      </div>
    </section>
  );
}

function MeetingSelect({
  researchId,
  value,
  onChange,
  optional = false,
}: {
  researchId: string;
  value: string;
  onChange(value: string): void;
  optional?: boolean;
}) {
  const { data } = useWorkspace();
  const meetings = data.meetings
    .filter(
      (meeting) =>
        meeting.researchId === researchId &&
        !meeting.archivedAt &&
        meeting.status !== "cancelled",
    )
    .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
  const fieldLabel = optional ? t("나온 기록(선택)") : t("나온 기록");
  return (
    <label className="log-field">
      <span>{fieldLabel}</span>
      <CompactCombobox
        fullWidth
        label={fieldLabel}
        placeholder={optional ? t("고르지 않음") : t("기록 고르기")}
        value={value}
        onChange={onChange}
        options={[
          {
            value: "",
            label: optional ? t("고르지 않음") : t("기록 고르기"),
          },
          ...meetings.map((meeting) => ({
            value: meeting.id,
            label: `${meeting.title} · ${formatDate(meeting.date)}`,
          })),
        ]}
      />
    </label>
  );
}

function AddForm({
  children,
  onSubmit,
  onCancel,
  busy,
}: {
  children: ReactNode;
  onSubmit(): Promise<void>;
  onCancel(): void;
  busy: boolean;
}) {
  return (
    <form
      className="log-form"
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        void onSubmit();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          onCancel();
        }
      }}
    >
      {children}
      <div className="item-detail-actions">
        <Button type="submit" size="sm" disabled={busy}>
          {t("저장")}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          {t("취소")}
        </Button>
      </div>
    </form>
  );
}

/** 촘촘한 열에 쓰는 짧은 날짜(12.14). 해가 다르면 두 자리 해를 앞에 붙입니다. */
function shortDate(date: string): string {
  const [year, month, day] = date.split("-");
  const now = kstDateKey(new Date().toISOString()).slice(0, 4);
  return `${year === now ? "" : `${year.slice(2)}.`}${Number(month)}.${day}`;
}

function Decisions({
  researchId,
  adding,
  setAdding,
}: {
  researchId: string;
  adding: boolean;
  setAdding(value: boolean): void;
}) {
  const { data, save } = useWorkspace();
  const entries = decisionLog(
    data.decisions,
    data.meetings,
    researchId,
  );
  // 부분 시안 decision-row 2: 같은 미팅에서 나온 결정을 미팅 이름 아래로 묶습니다(최근 미팅부터, 순서는 그대로).
  const look = part("decision-row");
  const groups: { key: string; title: string; date: string; entries: typeof entries }[] = [];
  for (const entry of entries) {
    const date = entry.meeting?.date ?? kstDateKey(entry.decision.createdAt);
    const key = entry.meeting?.id ?? date;
    const last = groups.at(-1);
    if (last?.key === key) last.entries.push(entry);
    else groups.push({ key, title: entry.meeting?.title ?? "", date, entries: [entry] });
  }
  const archived = data.decisions.filter(
    (item) => item.researchId === researchId && !!item.archivedAt,
  );
  const [text, setText] = useState("");
  const [reason, setReason] = useState("");
  const [meetingId, setMeetingId] = useState("");
  const [replacesId, setReplacesId] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!text.trim()) return;
    if (!meetingId) {
      toast.error(t("나온 기록을 골라 주세요."));
      return;
    }
    setBusy(true);
    try {
      await save("decisions", {
        ...recordBase(researchId),
        origin: "manual",
        meetingId,
        text: text.trim(),
        reason: reason.trim() || undefined,
        replacesId: replacesId || undefined,
      } as Decision);
      setText("");
      setReason("");
      setReplacesId("");
      setAdding(false);
      toast.success(t("결정을 남겼어요."));
    } catch (error) {
      toast.error(friendlyError(error));
    } finally {
      setBusy(false);
    }
  }

  const list = (items: typeof entries, label: string) => (
    <ol className="log-list" aria-label={label}>
      {items.map(({ decision, meeting, replaces, replacedBy }) => (
        <li key={decision.id} className={replacedBy ? "is-replaced" : ""}>
          <Link
            className="log-row"
            to={{ search: detailSearch(`decision:${decision.id}`) }}
            state={DETAIL_STATE}
          >
            {look === 3 && (
              <time dateTime={meeting?.date ?? kstDateKey(decision.createdAt)}>
                {shortDate(meeting?.date ?? kstDateKey(decision.createdAt))}
              </time>
            )}
            <strong title={look === 3 ? decision.text : undefined}>
              {decision.text}
              {replacedBy && (
                <span className="sr-only"> ({t("이후 바뀐 결정")})</span>
              )}
            </strong>
            {decision.reason && (
              <small className="log-reason">
                {t("이유: {reason}", { reason: decision.reason })}
              </small>
            )}
            {/* 바뀐 결정은 앞뒤를 줄 안에서 화살표로 잇습니다. 말은 낭독에만 남깁니다. */}
            {replaces && (
              <small className="log-change" data-from="">
                <Icon name="undo" size={14} />
                <span className="sr-only">{t("이전 결정: {text}", { text: replaces.text })}</span>
                <s aria-hidden="true">{replaces.text}</s>
              </small>
            )}
            {replacedBy && (
              <small className="log-change">
                <Icon name="arrow-right" size={14} />
                <span className="sr-only">{t("이후 바뀜: {text}", { text: replacedBy.text })}</span>
                <span aria-hidden="true">{replacedBy.text}</span>
              </small>
            )}
            {look !== 2 && look !== 3 && (
              <small>
                {meeting
                  ? `${meeting.title} · ${formatDate(meeting.date)}`
                  : formatDate(kstDateKey(decision.createdAt))}
              </small>
            )}
          </Link>
        </li>
      ))}
    </ol>
  );

  return (
    <>
      {adding ? (
        <AddForm
          busy={busy}
          onSubmit={submit}
          onCancel={() => setAdding(false)}
        >
          <label className="log-field">
            <span>{t("결정 내용")}</span>
            <textarea
              autoFocus
              required
              rows={2}
              maxLength={2000}
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
          </label>
          <label className="log-field">
            <span>{t("이유(선택)")}</span>
            <textarea
              rows={2}
              maxLength={REASON_MAX}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </label>
          <MeetingSelect
            researchId={researchId}
            value={meetingId}
            onChange={setMeetingId}
          />
          {entries.length > 0 && (
            <label className="log-field">
              <span>{t("바꾸는 이전 결정(선택)")}</span>
              <CompactCombobox
                fullWidth
                label={t("바꾸는 이전 결정(선택)")}
                placeholder={t("고르지 않음")}
                value={replacesId}
                onChange={setReplacesId}
                options={[
                  { value: "", label: t("고르지 않음") },
                  ...entries
                    .filter((entry) => !entry.replacedBy)
                    .map(({ decision }) => ({
                      value: decision.id,
                      label: decision.text.slice(0, 60),
                    })),
                ]}
              />
            </label>
          )}
        </AddForm>
      ) : null}
      {entries.length ? (
        look === 2 ? (
          <div className="log-groups">
            {groups.map((group) => (
              <section key={group.key} className="log-group">
                <DateChip date={group.date} />
                <div className="log-group-body">
                  <h3>
                    {group.title || formatDate(group.date)}
                    {group.title && <span className="sr-only">, {formatDate(group.date)}</span>}
                  </h3>
                  {list(group.entries, group.title || formatDate(group.date))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          list(entries, t("결정 기록"))
        )
      ) : (
        <div className="panel-empty">
          <Icon name="decision" size={20} variant="fill" />
          <p>{t("아직 기록한 결정이 없어요.")}</p>
        </div>
      )}
      <ArchivedList
        label={t("보관한 결정 {count}개", { count: archived.length })}
        items={archived.map((item) => ({ id: item.id, text: item.text }))}
        onRestore={(id) => {
          const item = archived.find((decision) => decision.id === id);
          if (item)
            save("decisions", { ...item, archivedAt: undefined }).catch(
              (error) => toast.error(friendlyError(error)),
            );
        }}
      />
    </>
  );
}

function Questions({
  researchId,
  adding,
  setAdding,
}: {
  researchId: string;
  adding: boolean;
  setAdding(value: boolean): void;
}) {
  const { data, save } = useWorkspace();
  const all = data.questions.filter((item) => item.researchId === researchId);
  const open = all.filter((item) => !item.archivedAt && item.status === "open");
  const resolved = all.filter(
    (item) => !item.archivedAt && item.status === "resolved",
  );
  const archived = all.filter((item) => !!item.archivedAt);
  const research = data.researches.find((item) => item.id === researchId);
  const next = selectNextMeeting(
    data.meetings.filter((meeting) => meeting.researchId === researchId),
    research?.nextMeetingId,
  );
  const [showResolved, setShowResolved] = useState(false);
  const [text, setText] = useState("");
  const [meetingId, setMeetingId] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!text.trim()) return;
    setBusy(true);
    try {
      await save("questions", {
        ...recordBase(researchId),
        origin: "manual",
        meetingId: meetingId || undefined,
        text: text.trim(),
        status: "open",
      } as Question);
      setText("");
      setAdding(false);
      toast.success(t("질문을 남겼어요."));
    } catch (error) {
      toast.error(friendlyError(error));
    } finally {
      setBusy(false);
    }
  }

  async function toggle(question: Question) {
    try {
      await save("questions", {
        ...question,
        status: question.status === "resolved" ? "open" : "resolved",
      });
    } catch (error) {
      toast.error(friendlyError(error));
    }
  }

  async function bringToNext(question: Question) {
    if (!next) return;
    try {
      await save("meetings", {
        ...next,
        questionIds: [...new Set([...next.questionIds, question.id])],
      });
      toast.success(t("‘{title}’에 가져가요.", { title: next.title }));
    } catch (error) {
      toast.error(friendlyError(error));
    }
  }

  const row = (question: Question) => {
    const meeting = data.meetings.find(
      (item) => item.id === question.meetingId,
    );
    const resolvedNow = question.status === "resolved";
    const brought = !!next?.questionIds.includes(question.id);
    return (
      <li key={question.id} className="log-question">
        <button
          type="button"
          className="log-circle"
          aria-pressed={resolvedNow}
          aria-label={
            resolvedNow
              ? t("{text} 다시 열기", { text: question.text })
              : t("{text} 해결", { text: question.text })
          }
          onClick={() => void toggle(question)}
        >
          {resolvedNow && <Icon name="check" size={12} />}
        </button>
        <Link
          className="log-row"
          to={{ search: detailSearch(`question:${question.id}`) }}
          state={DETAIL_STATE}
        >
          <strong className={resolvedNow ? "is-done" : undefined}>
            {question.text}
          </strong>
          {meeting && <small>{meeting.title}</small>}
        </Link>
        <DropdownMenu>
          <DropdownMenuTrigger>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={t("{text} 메뉴", { text: question.text })}
            >
              <Icon name="more" size={16} />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              onSelect={() => {
                if (!next) {
                  toast.error(t("다음 미팅을 먼저 잡아 주세요."));
                  return;
                }
                if (!brought) void bringToNext(question);
              }}
            >
              <Icon name="calendar" size={16} />
              {brought ? t("다음 미팅에 가져가요") : t("다음 미팅에 가져가기")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </li>
    );
  };

  return (
    <>
      {adding ? (
        <AddForm
          busy={busy}
          onSubmit={submit}
          onCancel={() => setAdding(false)}
        >
          <label className="log-field">
            <span>{t("질문 내용")}</span>
            <textarea
              autoFocus
              required
              rows={2}
              maxLength={2000}
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
          </label>
          <MeetingSelect
            researchId={researchId}
            value={meetingId}
            onChange={setMeetingId}
            optional
          />
        </AddForm>
      ) : null}
      {open.length ? (
        <ul className="log-list" aria-label={t("열린 질문")}>
          {open.map(row)}
        </ul>
      ) : (
        <div className="panel-empty">
          <Icon name="help" size={20} variant="fill" />
          <p>{t("열린 질문이 없어요.")}</p>
        </div>
      )}
      {resolved.length > 0 && (
        <section>
          <Press
            className="tasks-panel-group tasks-panel-fold"
            aria-expanded={showResolved}
            onClick={() => setShowResolved(!showResolved)}
          >
            {t("해결한 질문 {count}개", { count: resolved.length })}
            <Icon name={showResolved ? "chevron-up" : "chevron-down"} size={16} />
          </Press>
          {showResolved && (
            <ul className="log-list" aria-label={t("해결한 질문")}>
              {resolved.map(row)}
            </ul>
          )}
        </section>
      )}
      <ArchivedList
        label={t("보관한 질문 {count}개", { count: archived.length })}
        items={archived.map((item) => ({ id: item.id, text: item.text }))}
        onRestore={(id) => {
          const item = archived.find((question) => question.id === id);
          if (item)
            save("questions", { ...item, archivedAt: undefined }).catch(
              (error) => toast.error(friendlyError(error)),
            );
        }}
      />
    </>
  );
}

function ArchivedList({
  label,
  items,
  onRestore,
}: {
  label: string;
  items: { id: string; text: string }[];
  onRestore(id: string): void;
}) {
  const [open, setOpen] = useState(false);
  if (!items.length) return null;
  return (
    <section>
      <Press
        className="tasks-panel-group tasks-panel-fold"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {label}
        <Icon name={open ? "chevron-up" : "chevron-down"} size={16} />
      </Press>
      {open && (
        <ul className="log-list">
          {items.map((item) => (
            <li key={item.id} className="log-archived">
              <span>{item.text}</span>
              <Button
                variant="outline"
                size="xs"
                onClick={() => onRestore(item.id)}
              >
                {t("복원")}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
