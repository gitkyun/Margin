import { t } from "@/lib/i18n";
import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { Popover } from "radix-ui";
import { Checkbox } from "@montage-ui/core";
import { DrawnCheck } from "@/components/DrawnCheck";
import { Hint } from "@/components/ui/hint";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ProgressCircle } from "@/components/ui/progress-circle";
import { feedbackLabels, type Feedback, type Task } from "@/lib/domain";
import {
  isHandled,
  marginGroups,
  relinkMessage,
  type DocBlock,
} from "@/lib/doc-margin";

/** 무리 사이 최소 간격(px). 같은 높이에 몰리면 아래로 밀어 겹치지 않게 합니다. */
const GAP = 8;

const squash = (text: string | null) =>
  (text ?? "").replace(/\s+/g, " ").trim();

/**
 * 덩어리 자리에 맞는 편집기 요소. 보통 본문의 n번째 요소이고, 글자가 다르면(편집기가 끼운 요소 등)
 * 같은 글자의 덩어리를 앞에서부터 세어 찾습니다.
 */
function blockElement(
  children: HTMLElement[],
  blocks: readonly DocBlock[],
  index: number,
): HTMLElement | null {
  const text = blocks[index]?.text;
  if (text === undefined) return null;
  if (squash(children[index]?.textContent) === text) return children[index];
  const order = blocks
    .slice(0, index)
    .filter((block) => block.text === text).length;
  return (
    children.filter((child) => squash(child.textContent) === text)[order] ??
    null
  );
}

/**
 * 글 여백(IA v2 05 §3.5, 04 결정안 3절): 이 글을 고칠 할 일이 고른 문단(없으면 제목) 높이에
 * 체크 상자로, 딸린 피드백이 번호 동그라미로 보입니다. 위치를 잃은 할 일은 맨 위나 제목 옆에
 * 경고 단추로 남아 '위치 다시 지정'으로 이어집니다.
 */
export function EditorGutter({
  paper,
  tasks,
  blocks,
  numbers,
  sourceOf,
  onToggle,
  onOpenTask,
  onOpenFeedback,
}: {
  paper: RefObject<HTMLElement | null>;
  tasks: Task[];
  blocks: DocBlock[];
  numbers: Map<string, number>;
  /** 할 일이 나온 곳(예: '5차 미팅'). 있으면 이름표 앞에 붙입니다. */
  sourceOf?: (task: Task) => string | undefined;
  onToggle: (task: Task) => void;
  onOpenTask: (id: string) => void;
  onOpenFeedback: (id: string) => void;
}) {
  const groups = marginGroups(tasks, blocks);
  const nodes = useRef<(HTMLDivElement | null)[]>([]);
  const [tops, setTops] = useState<number[]>([]);
  // 본문이 바뀌거나 폭이 바뀔 때마다 덩어리 높이를 다시 잽니다(같으면 그리지 않음).
  const measure = useRef(() => {});
  measure.current = () => {
    const root = paper.current;
    if (!root) return;
    const base = root.getBoundingClientRect().top;
    const children = [
      ...(root.querySelector(".rms-document-editor")?.children ?? []),
    ] as HTMLElement[];
    let floor = 0;
    const next = groups.map((group, index) => {
      const el =
        group.block === null
          ? null
          : blockElement(children, blocks, group.block);
      const raw = el ? el.getBoundingClientRect().top - base : 0;
      const top = Math.max(raw, floor);
      floor = top + (nodes.current[index]?.offsetHeight ?? 0) + GAP;
      return Math.round(top);
    });
    setTops((prev) =>
      prev.length === next.length && prev.every((v, i) => v === next[i])
        ? prev
        : next,
    );
  };
  useLayoutEffect(() => measure.current());
  useLayoutEffect(() => {
    const root = paper.current;
    if (!root) return;
    const observer = new ResizeObserver(() => measure.current());
    observer.observe(root);
    return () => observer.disconnect();
  }, [paper]);

  if (!groups.length) return <div className="editor-gutter" aria-hidden />;
  return (
    <aside className="editor-gutter" aria-label={t("이 글을 고칠 할 일")}>
      {groups.map((group, index) => (
        <div
          key={group.block ?? "top"}
          ref={(node) => {
            nodes.current[index] = node;
          }}
          className="editor-gutter-group"
          style={{ top: tops[index] ?? 0 }}
        >
          {group.tasks.map(({ task, relink }) => {
            const done = task.status === "done";
            const source = sourceOf?.(task);
            const name = source
              ? t("{source} · {title}", { source, title: task.title })
              : task.title;
            const taskLabel = relink
              ? t("{title} · {problem}", {
                  title: name,
                  problem: relinkMessage(relink),
                })
              : name;
            return (
              <div key={task.id} className="editor-gutter-task">
                <span className="editor-gutter-row">
                  <Hint label={taskLabel}>
                    <Checkbox
                      size="small"
                      checked={done}
                      icon={<DrawnCheck />}
                      aria-label={t("{title} 완료", { title: task.title })}
                      onCheckedChange={() => onToggle(task)}
                    />
                  </Hint>
                  <Hint label={taskLabel}>
                    <button
                      type="button"
                      className="editor-gutter-open"
                      data-relink={relink}
                      aria-label={
                        relink
                          ? t("{title} 위치 다시 지정", { title: task.title })
                          : t("{title} 열기", { title: task.title })
                      }
                      onClick={() => onOpenTask(task.id)}
                    >
                      <Icon
                        name={relink ? "warning" : "chevron-right"}
                        size={14}
                      />
                    </button>
                  </Hint>
                </span>
                {task.feedbackIds.map((id) => {
                  const number = numbers.get(id);
                  if (!number) return null;
                  return (
                    <button
                      key={id}
                      type="button"
                      className="editor-gutter-num"
                      aria-label={t("피드백 {number} 열기", { number })}
                      onClick={() => onOpenFeedback(id)}
                    >
                      {number}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      ))}
    </aside>
  );
}

/**
 * 도구 줄 2의 '피드백 n/m 다룸'(05 §3.5). 이 글의 할 일에 딸린 피드백 가운데
 * 학생이 수정 결과 있음·보류·고치지 않음으로 둔 수입니다. 연결된 피드백이 없으면 그리지 않습니다.
 */
export function FeedbackHandled({
  items,
  onOpen,
}: {
  items: { feedback: Feedback; number: number }[];
  onOpen: (id: string) => void;
}) {
  if (!items.length) return null;
  const handled = items.filter((item) =>
    isHandled(item.feedback.status),
  ).length;
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <Button variant="ghost" size="sm">
          <span className="editor-feedback-ring" aria-hidden="true">
            <ProgressCircle
              size={16}
              label=""
              value={(handled / items.length) * 100}
            />
          </span>
          {t("피드백 {handled}/{total} 다룸", {
            handled,
            total: items.length,
          })}
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className="editor-feedback-popover"
          align="start"
          sideOffset={6}
          collisionPadding={16}
        >
          <ul>
            {items.map(({ feedback, number }) => (
              <li key={feedback.id}>
                <Popover.Close asChild>
                  <button type="button" onClick={() => onOpen(feedback.id)}>
                    <span className="editor-gutter-num" aria-hidden>
                      {number}
                    </span>
                    <span className="editor-feedback-title">
                      {feedback.title}
                    </span>
                    <small
                      data-handled={isHandled(feedback.status) || undefined}
                    >
                      {feedbackLabels[feedback.status]}
                    </small>
                  </button>
                </Popover.Close>
              </li>
            ))}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
