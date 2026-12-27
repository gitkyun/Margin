import { Checkbox } from "@/components/ui/checkbox";
import { DrawnCheck } from "@/components/DrawnCheck";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Hint } from "@/components/ui/hint";
import { relinkMessage, type TaskPlace } from "@/lib/doc-margin";
import type { Feedback, Meeting, Task } from "@/lib/domain";
import { t } from "@/lib/i18n";
import { Baseline } from "./Paper";
import { StorySource } from "@/components/feedback/TaskNotes";
import { FeedbackStory, StoryTask } from "@/components/feedback/FeedbackStory";

export type WritingFeedback = {
  feedback: Feedback;
  number: number;
  meeting?: Meeting;
};

/** 문단은 할 일의 저장된 위치, 인용은 그 할 일에 실제로 딸린 피드백만 따릅니다. */
export function ManuscriptNote({
  task,
  relink,
  located,
  feedback,
  onToggle,
  onOpenTask,
  onOpenFeedback,
}: {
  task: Task;
  relink?: TaskPlace["relink"];
  located: boolean;
  feedback: WritingFeedback[];
  onToggle(task: Task): void;
  onOpenTask(id: string): void;
  onOpenFeedback(id: string): void;
}) {
  const done = task.status === "done";
  if (feedback.length) {
    return (
      <div className="manuscript-note manuscript-stories">
        {feedback.map((item, index) => {
          const { feedback: entry, meeting, number } = item;
          return (
            <FeedbackStory
              key={entry.id}
              feedback={entry}
              number={located && !relink ? number : undefined}
              source={<StorySource feedback={entry} meeting={meeting} />}
              onOpen={() => onOpenFeedback(entry.id)}
            >
              {index === 0 && (
                <StoryTask
                  task={task}
                  toggle={() => onToggle(task)}
                  open={() => onOpenTask(task.id)}
                  relink={relink ? relinkMessage(relink) : undefined}
                />
              )}
            </FeedbackStory>
          );
        })}
      </div>
    );
  }
  return (
    <div className="manuscript-note">
      <div className="manuscript-task" data-done={done || undefined}>
        <Checkbox
          size="small"
          checked={done}
          icon={<DrawnCheck />}
          aria-label={t("{title} 완료", { title: task.title })}
          onCheckedChange={() => onToggle(task)}
        />
        <Hint label={relink ? relinkMessage(relink) : task.title}>
          <Button
            variant="ghost"
            size="sm"
            aria-label={
              relink
                ? t("{title} 위치 다시 지정", { title: task.title })
                : t("{title} 열기", { title: task.title })
            }
            onClick={() => onOpenTask(task.id)}
          >
            <span className="manuscript-task-name">
              {!feedback.length && <Baseline />}
              {task.title}
            </span>
            {relink ? (
              <span className="manuscript-relink">
                <Icon name="warning" size={16} />
                {t("위치 다시 지정")}
              </span>
            ) : (
              <Icon name="chevron-right" size={14} />
            )}
          </Button>
        </Hint>
      </div>
    </div>
  );
}
