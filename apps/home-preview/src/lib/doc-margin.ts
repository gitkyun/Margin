import type { Feedback, Task } from "@/lib/domain";
import { t } from "@/lib/i18n";

/** 이 글을 '고칠 글'로 가진 할 일(보관한 것은 뺌). 만든 순서대로. */
export function documentTasks(
  tasks: readonly Task[],
  documentId: string,
): Task[] {
  return tasks
    .filter((task) => task.documentId === documentId && !task.archivedAt)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/** 글의 맨 위 덩어리 하나(제목·문단·목록·표 등). 편집기 본문의 바로 아래 요소와 하나씩 맞습니다. */
export interface DocBlock {
  kind: "heading" | "text";
  /** 덩어리의 글자. 띄어쓰기는 하나로 줄입니다. */
  text: string;
  /** 이 덩어리가 속한 제목 덩어리의 자리(제목이면 자기 자리, 첫 제목 앞이면 -1) */
  section: number;
}

const squash = (text: string) => text.replace(/\s+/g, " ").trim();

function nodeText(node: unknown): string {
  if (!node || typeof node !== "object") return "";
  const n = node as { text?: string; content?: unknown[] };
  return (n.text ?? "") + (n.content ?? []).map(nodeText).join("");
}

/** 편집기 문서(JSON)의 맨 위 덩어리들. */
export function docBlocks(content: unknown): DocBlock[] {
  const nodes =
    content && typeof content === "object"
      ? ((content as { content?: unknown[] }).content ?? [])
      : [];
  let section = -1;
  return nodes.map((node, index) => {
    const heading = (node as { type?: string }).type === "heading";
    if (heading) section = index;
    return {
      kind: heading ? "heading" : "text",
      text: squash(nodeText(node)),
      section,
    };
  });
}

/** 문단을 가리키는 짧은 발췌(앞 60자). 할 일의 `sectionExcerpt`로 저장합니다. */
export function blockExcerpt(text: string): string {
  return squash(text).slice(0, 60);
}

/**
 * 고른 덩어리를 할 일 위치(제목 글자·문단 발췌)로 바꿉니다. 휴대폰 읽기 화면의 메모(D22)가 이 위치로
 * 저장돼 PC 편집기 여백의 같은 문단 높이에 보입니다. 고른 덩어리가 없으면 글 맨 위 여백입니다.
 */
export function blockPlace(
  blocks: readonly DocBlock[],
  index: number | null,
): Pick<Task, "sectionAnchor" | "sectionExcerpt"> {
  const block = index === null ? undefined : blocks[index];
  if (!block) return {};
  const heading = block.section >= 0 ? blocks[block.section]?.text : "";
  return {
    sectionAnchor: heading || undefined,
    sectionExcerpt:
      block.kind === "text" && block.text ? blockExcerpt(block.text) : undefined,
  };
}

export interface TaskPlace {
  /** 여백에서 붙을 덩어리 자리. null이면 글 맨 위. */
  block: number | null;
  /**
   * 위치를 다시 지정해야 하는 까닭(04 결정안 3절). paragraph: 고른 문단이 없어짐,
   * heading: 제목이 없어짐, duplicate: 같은 제목이 여러 개라 어느 것인지 모름.
   */
  relink?: "paragraph" | "heading" | "duplicate";
}

/**
 * 할 일이 글의 어디에 붙는지. 고른 문단(발췌)이 있으면 그 문단, 없으면 고른 제목.
 * 같은 발췌가 여럿이면 고른 제목 아래의 것을 먼저 씁니다.
 */
export function taskPlace(
  task: Pick<Task, "sectionAnchor" | "sectionExcerpt">,
  blocks: readonly DocBlock[],
): TaskPlace {
  const anchor = squash(task.sectionAnchor ?? "");
  const excerpt = squash(task.sectionExcerpt ?? "");
  const headings = anchor
    ? blocks.flatMap((block, index) =>
        block.kind === "heading" && block.text === anchor ? [index] : [],
      )
    : [];
  if (excerpt) {
    const matches = blocks.flatMap((block, index) =>
      block.kind === "text" && block.text.includes(excerpt) ? [index] : [],
    );
    const found =
      matches.find((index) => headings.includes(blocks[index].section)) ??
      matches[0];
    if (found !== undefined) return { block: found };
    return {
      block: headings.length === 1 ? headings[0] : null,
      relink: "paragraph",
    };
  }
  if (!anchor) return { block: null };
  if (!headings.length) return { block: null, relink: "heading" };
  return headings.length > 1
    ? { block: headings[0], relink: "duplicate" }
    : { block: headings[0] };
}

/** '위치 다시 지정'을 권하는 까닭. 여백 단추와 할 일 상세가 같은 말을 씁니다. */
export function relinkMessage(reason: NonNullable<TaskPlace["relink"]>) {
  if (reason === "paragraph")
    return t("고른 문단을 찾을 수 없어요. 위치를 다시 지정해 주세요.");
  if (reason === "heading")
    return t("고른 제목을 찾을 수 없어요. 위치를 다시 지정해 주세요.");
  return t("같은 제목이 여러 개예요. 문단을 골라 위치를 다시 지정해 주세요.");
}

export interface MarginGroup {
  /** 이 무리가 붙는 덩어리 자리. null이면 글 맨 위 여백. */
  block: number | null;
  tasks: { task: Task; relink?: TaskPlace["relink"] }[];
}

/**
 * 여백 무리(IA v2 05 §3.5, 04 결정안 3절): 할 일을 고른 문단이나 제목 높이에 묶습니다.
 * 위치가 없거나 찾지 못하면 맨 위 무리에 모읍니다. 순서는 글의 순서.
 */
export function marginGroups(
  tasks: readonly Task[],
  blocks: readonly DocBlock[],
): MarginGroup[] {
  const groups = new Map<number | null, MarginGroup>();
  for (const task of tasks) {
    const { block, relink } = taskPlace(task, blocks);
    const group = groups.get(block) ?? { block, tasks: [] };
    group.tasks.push({ task, relink });
    groups.set(block, group);
  }
  return [...groups.values()].sort((a, b) => (a.block ?? -1) - (b.block ?? -1));
}

/** 이 글의 할 일에 딸린 피드백. 처음 나온 순서로 번호(1부터)를 붙입니다. */
export function documentFeedback(
  tasks: readonly Task[],
  feedback: readonly Feedback[],
): { feedback: Feedback; number: number }[] {
  const out: { feedback: Feedback; number: number }[] = [];
  const seen = new Set<string>();
  for (const task of tasks)
    for (const id of task.feedbackIds) {
      if (seen.has(id)) continue;
      const item = feedback.find((f) => f.id === id && !f.archivedAt);
      if (!item) continue;
      seen.add(id);
      out.push({ feedback: item, number: out.length + 1 });
    }
  return out;
}

/**
 * '다룸'으로 세는 피드백 상태(05 §3.5): 수정 결과 있음·보류·고치지 않음.
 * 학생이 표시한 상태이고 교수 응답과는 다릅니다.
 */
export function isHandled(status: Feedback["status"]): boolean {
  return status === "recorded" || status === "held" || status === "unchanged";
}
