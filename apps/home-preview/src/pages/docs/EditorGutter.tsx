import { t } from "@/lib/i18n";
import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Popover } from "radix-ui";
import { Checkbox } from "@montage-ui/core";
import { DrawnCheck } from "@/components/DrawnCheck";
import { Hint } from "@/components/ui/hint";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ManuscriptNote, type WritingFeedback } from "@/components/margin/ManuscriptNote";
import { textBaseline } from "@/components/margin/textBaseline";
import { AINote } from "@/components/margin/AINote";
import type { useEditSuggestions } from "./EditSuggestions";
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
  // 편집기가 미리 보여 주는 대체어는 저장된 문단의 일부가 아닙니다.
  function matches(child: HTMLElement) {
    if (!child.querySelector(".suggest-ins")) return squash(child.textContent) === text;
    const copy = child.cloneNode(true) as HTMLElement;
    copy.querySelectorAll(".suggest-ins").forEach((el) => el.remove());
    return squash(copy.textContent) === text;
  }
  if (children[index] && matches(children[index])) return children[index];
  const order = blocks
    .slice(0, index)
    .filter((block) => block.text === text).length;
  return (
    children.filter(matches)[order] ??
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
  header,
  notes,
  suggestions,
  tasks,
  blocks,
  numbers,
  sourceOf,
  onToggle,
  onOpenTask,
  onOpenFeedback,
}: {
  paper: RefObject<HTMLElement | null>;
  /** 넓은 여백 맨 위에 둘 피드백 요약 */
  header?: ReactNode;
  notes?: WritingFeedback[];
  suggestions?: ReturnType<typeof useEditSuggestions>;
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
  const edits = suggestions?.live ?? [];
  const nodes = useRef<(HTMLDivElement | null)[]>([]);
  const [tops, setTops] = useState<number[]>([]);
  const margin = useRef<HTMLElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const sources = useRef(new Map<HTMLElement, HTMLElement>());
  // 본문이 바뀌거나 폭이 바뀔 때마다 덩어리 높이를 다시 잽니다(같으면 그리지 않음).
  const measure = useRef(() => {});
  measure.current = () => {
    const root = paper.current;
    if (!root) return;
    const base = root.getBoundingClientRect().top;
    sources.current.clear();
    const children = [
      ...(root.querySelector(".rms-document-editor")?.children ?? []),
    ] as HTMLElement[];
    const headEnd = head.current ? head.current.offsetTop + head.current.offsetHeight + 16 : 0;
    const start = Math.max(notes ? parseFloat(getComputedStyle(root).paddingTop) : 0, headEnd);
    const next = new Array<number>(groups.length + edits.length).fill(-1);
    type Placed =
      | { kind: "group"; index: number; raw: number; node: HTMLDivElement | null; el: HTMLElement | null; underline: HTMLElement | null; block: number | null }
      | { kind: "edit"; index: number; raw: number; node: HTMLDivElement };
    const placed: Placed[] = [];
    groups.forEach((group, index) => {
      const el =
        group.block === null
          ? null
          : blockElement(children, blocks, group.block);
      let raw = el ? el.getBoundingClientRect().top - base : 0;
      const note = nodes.current[index];
      const first = notes && note?.querySelector(".paper-baseline");
      const underline = note?.querySelector<HTMLElement>(".manuscript-underline") ?? null;
      if (underline) underline.hidden = true;
      if (first && note && el) {
        const baseline = textBaseline(el);
        if (baseline !== null) {
          raw = baseline - base - (first.getBoundingClientRect().top - note.getBoundingClientRect().top);
        }
      }
      placed.push({ kind: "group", index, raw, node: note, el, underline, block: group.block });
    });
    // AI 제안과 교수님 말씀을 본문 순서대로 함께 배치해 위아래 순서가 뒤집히거나 겹치지 않게 합니다.
    if (edits.length) {
      const marks = new Map<string, HTMLElement>();
      root.querySelectorAll<HTMLElement>(".suggest-del[data-suggest]").forEach((el) => {
        const id = el.dataset.suggest;
        if (id && !marks.has(id)) marks.set(id, el);
      });
      edits.forEach((edit, i) => {
        const index = groups.length + i;
        const node = nodes.current[index];
        const label = node?.querySelector(".paper-baseline");
        const mark = marks.get(edit.id);
        const at = mark && textBaseline(mark);
        if (!node || !label || at == null) return;
        const offset = label.getBoundingClientRect().top - node.getBoundingClientRect().top;
        placed.push({ kind: "edit", index, raw: at - base - offset, node });
      });
    }
    placed.sort((a, b) => a.raw - b.raw || a.index - b.index);
    let floor = start;
    for (const item of placed) {
      const top = Math.max(item.raw, floor);
      next[item.index] = notes ? top : Math.round(top);
      const gap = notes ? 16 : GAP;
      floor = top + (item.node?.offsetHeight ?? 0) + gap;
      // 실제 연결된 제목·문단의 첫 줄만 글자 높이에 맞춰 표시합니다. 편집기 안에는 표시를 쓰지 않습니다.
      if (item.kind === "group" && item.underline && item.el && item.node && item.block !== null) {
        const range = document.createRange();
        range.selectNodeContents(item.el);
        const line = Array.from(range.getClientRects()).find((rect) => rect.width && rect.height);
        if (line) {
          const rect = item.node.getBoundingClientRect();
          const pad = 2;
          item.underline.style.left = `${line.left - rect.left - pad}px`;
          item.underline.style.top = `${line.top - base - top - pad}px`;
          item.underline.style.width = `${line.width + pad * 2}px`;
          item.underline.style.height = `${line.height + pad * 2}px`;
          item.underline.hidden = false;
          sources.current.set(item.underline, item.el);
        }
      }
    }
    if (margin.current) margin.current.style.minHeight = notes ? `${floor}px` : "";
    setTops((prev) =>
      prev.length === next.length && prev.every((v, i) => v === next[i])
        ? prev
        : next,
    );
  };
  useLayoutEffect(() => measure.current());
  useLayoutEffect(() => {
    const editor = paper.current;
    const rail = margin.current;
    if (!editor || !rail || !notes) return;
    function point(event?: PointerEvent) {
      sources.current.forEach((source, line) => {
        const hit = event && source.contains(event.target as Node);
        line.parentElement?.toggleAttribute("data-pointed", !!hit);
      });
    }
    const clear = () => point();
    editor.addEventListener("pointermove", point);
    editor.addEventListener("pointerleave", clear);
    return () => {
      editor.removeEventListener("pointermove", point);
      editor.removeEventListener("pointerleave", clear);
    };
  }, [paper, !!notes, groups.length]);
  useLayoutEffect(() => {
    const root = paper.current;
    if (!root) return;
    const observer = new ResizeObserver(() => measure.current());
    observer.observe(root);
    nodes.current.forEach((node) => { if (node) observer.observe(node); });
    const ready = () => measure.current();
    const decorations = new MutationObserver(ready);
    if (edits.length) decorations.observe(root, { childList: true, subtree: true, characterData: true });
    document.fonts?.addEventListener("loadingdone", ready);
    return () => {
      observer.disconnect();
      decorations.disconnect();
      document.fonts?.removeEventListener("loadingdone", ready);
    };
  }, [paper, groups.length, !!notes, edits.length]);

  if (!groups.length && !edits.length && !header) return <div className="editor-gutter" aria-hidden />;
  return (
    <aside ref={margin} className="editor-gutter" aria-label={t("이 글을 고칠 할 일")}>
      {header && <div ref={head} className="editor-gutter-head">{header}</div>}
      {groups.map((group, index) => (
        <div
          key={group.block ?? "top"}
          ref={(node) => {
            nodes.current[index] = node;
          }}
          className="editor-gutter-group"
          data-story={notes ? "" : undefined}
          style={{ top: tops[index] ?? 0 }}
        >
          {notes && group.tasks.some(({ task, relink }) =>
            !relink && task.feedbackIds.some((id) => numbers.has(id)),
          ) && <span aria-hidden="true" className="manuscript-underline"
            data-index={notes.find((entry) => group.tasks.some(({ task, relink }) =>
              !relink && task.feedbackIds.includes(entry.feedback.id)))?.number} />}
          {group.tasks.map(({ task, relink }) => {
            if (notes) {
              return (
                <ManuscriptNote
                  key={task.id}
                  task={task}
                  relink={relink}
                  located={group.block !== null}
                  feedback={notes.filter((entry) => task.feedbackIds.includes(entry.feedback.id))}
                  onToggle={onToggle}
                  onOpenTask={onOpenTask}
                  onOpenFeedback={onOpenFeedback}
                />
              );
            }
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
      {edits.map((edit, i) => {
        const index = groups.length + i;
        const top = tops[index] ?? -1;
        const { candidate } = edit.record;
        return (
          <div
            key={edit.id}
            ref={(node) => { nodes.current[index] = node; }}
            className="editor-gutter-group writing-ai"
            style={{ top, visibility: top < 0 ? "hidden" : undefined }}
            onMouseDown={(event) => event.preventDefault()}
          >
            <AINote
              kind={candidate.title}
              active={edit.id === suggestions?.active?.id}
              actions={
                <>
                  <Button size="sm" variant="outline" onClick={() => suggestions?.apply(edit)}>{t("적용")}</Button>
                  <Button size="sm" variant="ghost" onClick={() => suggestions?.dismiss(edit)}>{t("적용 안 함")}</Button>
                </>
              }
            >
              <p className="writing-change">
                <del>{candidate.sourceQuote}</del>
                {candidate.body && <ins>{candidate.body}</ins>}
              </p>
            </AINote>
          </div>
        );
      })}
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
