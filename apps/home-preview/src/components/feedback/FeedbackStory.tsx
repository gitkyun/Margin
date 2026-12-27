import type { ReactNode } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { FileGlyph } from "@/components/FileGlyph";
import { Icon } from "@/components/icons";
import { DrawnCheck } from "@/components/DrawnCheck";
import { Baseline } from "@/components/margin/Paper";
import { formatDate, kstDateKey, type Feedback, type Task } from "@/lib/domain";
import { t } from "@/lib/i18n";
import { useWorkspace } from "@/lib/workspace";
import { taskDueView } from "@/lib/task-groups";
import { seoulToday } from "@/lib/home-meeting";
import { part } from "@/parts/store";
import { feedbackHistory } from "./history";
import "./feedback-story.css";

export function StoryTask({
  task,
  toggle,
  open,
  busy,
  relink,
}: {
  task: Task;
  toggle(): void;
  open(): void;
  busy?: boolean;
  relink?: string;
}) {
  const done = task.status === "done";
  const due = !done && taskDueView(task.dueDate, seoulToday(), part("due"));
  return (
    <div className="story-task" data-done={done || undefined}>
      <Checkbox
        size="small"
        checked={done}
        icon={<DrawnCheck />}
        disabled={busy}
        aria-label={t("{title} 완료", { title: task.title })}
        onCheckedChange={toggle}
      />
      <Button
        size="sm"
        variant="ghost"
        title={relink || task.title}
        onClick={open}
        aria-label={
          relink
            ? t("{title} 위치 다시 지정", { title: task.title })
            : t("{title} 열기", { title: task.title })
        }
      >
        <span className="story-task-label">{task.title}</span>
      </Button>
      {relink ? (
        <span>{t("위치 다시 지정")}</span>
      ) : (
        due && <span>{due.text}</span>
      )}
    </div>
  );
}

export function FeedbackStory({
  feedback,
  number,
  source,
  quoted,
  onOpen,
  onAdd,
  children,
}: {
  feedback: Feedback;
  number?: number;
  source?: ReactNode;
  /** 의견이 나온 문장을 형광펜째 맨 위에 옮겨 적습니다. */
  quoted?: boolean;
  onOpen(): void;
  onAdd?(): void;
  children?: ReactNode;
}) {
  const { data } = useWorkspace();
  const { state, label, response, author, fileName, resultTitle, location } =
    feedbackHistory(data, feedback);
  const quoting = quoted || !!source;
  const quiet = !quoting && !number && !resultTitle && !response && !children;
  const professor = t("교수님");
  const date =
    response &&
    formatDate(kstDateKey(response.updatedAt), {
      month: "long",
      day: "numeric",
    });
  const quote = feedback.sourceQuote?.trim() || feedback.title;
  const name = author || professor;
  const message = response?.comment?.trim();
  const said = message || (quoting ? "" : feedback.title);
  const replied = !!(response || said || resultTitle);
  return (
    <div
      className="story"
      data-state={state}
      data-quiet={quiet || undefined}
      data-settled={(state === "confirmed" && !children) || undefined}
    >
      {number && !source && (
        <span className="note-index" aria-hidden>
          {number}
        </span>
      )}
      <div className="story-main">
        <Button
          className="story-open"
          variant="ghost"
          size="sm"
          title={feedback.title}
          aria-label={t("{title} 열기", { title: feedback.title })}
          onClick={onOpen}
        >
          <span className="sr-only">{feedback.title}</span>
        </Button>
        {quiet && (
          <span className="note-line">
            <span>{feedback.title}</span>
            <span className="note-state">{label}</span>
          </span>
        )}
        {quoting && (
          <span className="note-origin">
            {(source || !replied) && (
              <span className="note-who">
                <span className="note-origin-name">{source || feedback.title}</span>
                {!replied && <span className="note-state">{label}</span>}
              </span>
            )}
            <span className="note-quote">
              <Baseline />
              <mark>{quote}</mark>
            </span>
          </span>
        )}
        {!quiet && replied && (
          <span className="note-reply">
            {response && <Avatar name={name} size={32} />}
            <span className="note-body">
              <span className="note-who">
                {!source && !!number && <Baseline />}
                {response && <b>{name}</b>}
                {date && <span className="note-date">{date}</span>}
                <span className="note-state">{label}</span>
              </span>
              {said && <span className="note-said">{said}</span>}
              {resultTitle && (
                <span className="note-file">
                  {fileName ? (
                    <FileGlyph fileName={fileName} size="sm" />
                  ) : (
                    <Icon name="file" size={20} />
                  )}
                  <span>{resultTitle}</span>
                  {location && <small>{location}</small>}
                </span>
              )}
            </span>
          </span>
        )}
      </div>
      {children}
      {onAdd && (
        <Button
          size="xs"
          variant="ghost"
          className="story-add"
          onClick={onAdd}
          aria-label={t("{title}에 할 일 추가", { title: feedback.title })}
        >
          {t("할 일 추가")}
        </Button>
      )}
    </div>
  );
}
