/** 연구 도우미가 읽는 이 연구의 기록과 전사문 전체. */
export interface WorkspaceRecord {
  id: string;
  kind: string;
  data: Record<string, unknown>;
}
export interface WorkspaceContext {
  id: string;
  kind: string;
  title: string;
  text: string;
  revision?: number;
}
export type WorkspaceTask =
  | "ask_research"
  | "plan_research"
  | "organize_meeting"
  | "suggest_revisions"
  | "review_writing"
  | "read_material"
  | "check_feedback";

/** 읽는 종류. 미채택 AI 제안·개인 대화는 읽지 않고, 전사문은 본인 소유만 별도로 붙입니다. */
export const WORKSPACE_KINDS = [
  "meetings",
  "recordings",
  "feedback",
  "tasks",
  "questions",
  "decisions",
  "documents",
  "phases",
  "milestones",
  "materials",
  "attachments",
] as const;
/** Gemini 4(1M 컨텍스트)에 맞춰 늘린 모델 입력 한도. */
export const WORKSPACE_BUDGET = 120000;
const PLAN_KINDS = new Set([
  "tasks",
  "phases",
  "milestones",
  "meetings",
  "feedback",
]);
/** 종류별 한 건의 최대 글자 수. 긴 기록 하나가 나머지를 밀어내지 않게 한다. */
const PER_RECORD: Record<string, number> = {
  meetings: 12000,
  recordings: 16000,
  feedback: 4000,
  documents: 24000,
  attachments: 24000,
};
const DEFAULT_PER_RECORD = 1600;
const KIND_LABEL: Record<string, string> = {
  meetings: "미팅",
  recordings: "전사문",
  feedback: "피드백",
  tasks: "할 일",
  questions: "질문",
  decisions: "결정",
  documents: "문서",
  phases: "연구 단계",
  milestones: "주요 목표",
  materials: "자료",
  attachments: "첨부 파일",
};

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const line = (label: string, v: unknown) =>
  str(v) ? `${label}: ${str(v)}` : "";

function alive(row: WorkspaceRecord): boolean {
  return (
    WORKSPACE_KINDS.includes(row.kind as (typeof WORKSPACE_KINDS)[number]) &&
    !row.data.archivedAt &&
    !row.data.deletedAt &&
    row.data.status !== "cancelled"
  );
}

/** 기록 한 건의 원문. 선택한 기록을 서버가 읽을 때와 같은 칸을 쓴다. */
export function recordBody(
  row: WorkspaceRecord,
  transcripts?: Map<string, string>,
): string {
  const d = row.data;
  if (row.kind === "recordings") {
    return str(transcripts?.get(row.id));
  }
  const parts =
    row.kind === "meetings"
      ? [
          line("날짜", d.date),
          line("시간", d.time),
          line("목표", d.goal),
          str(d.memo),
        ]
      : row.kind === "feedback"
        ? [line("상태", d.status), str(d.body), line("메모", d.notes)]
        : row.kind === "tasks"
          ? [
              line("상태", d.status),
              line("기한", d.dueDate),
              str(d.description),
            ]
          : row.kind === "questions"
            ? [line("상태", d.status), str(d.text)]
            : row.kind === "decisions"
              ? [str(d.text), line("이유", d.reason)]
              : row.kind === "documents" || row.kind === "attachments"
                ? [str(d.text)]
                : row.kind === "phases"
                  ? [
                      line("상태", d.status),
                      line("시작", d.startDate),
                      line("목표일", d.dueDate),
                      str(d.goal),
                    ]
                  : row.kind === "milestones"
                    ? [line("상태", d.status), line("목표일", d.dueDate)]
                    : [line("종류", d.type), line("링크", d.externalUrl)];
  return parts.filter(Boolean).join("\n");
}

function title(row: WorkspaceRecord): string {
  const d = row.data;
  const name = str(d.title) || str(d.fileName) || str(d.text).slice(0, 40);
  return `${KIND_LABEL[row.kind] ?? "기록"} · ${name || "제목 없음"}`.slice(
    0,
    200,
  );
}

/** 대상이 하나인 요청은 발췌 확인과 버전 대조를 위해 저장된 원문 그대로 쓴다. */
function rawBody(
  row: WorkspaceRecord,
  transcripts?: Map<string, string>,
): string {
  const d = row.data;
  if (row.kind === "recordings") return str(transcripts?.get(row.id));
  return str(
    row.kind === "meetings"
      ? d.memo
      : row.kind === "feedback"
        ? d.body
        : d.text,
  );
}

function toContext(
  row: WorkspaceRecord,
  max: number,
  raw = false,
  transcripts?: Map<string, string>,
): WorkspaceContext {
  const body = raw ? rawBody(row, transcripts) : recordBody(row, transcripts);
  const revision =
    row.kind === "meetings"
      ? row.data.memoRevision
      : row.kind === "documents"
        ? row.data.revision
        : undefined;
  return {
    id: row.id,
    kind: row.kind,
    title: title(row),
    text:
      body.length > max
        ? body.slice(0, max) + "\n(길어서 여기까지만 읽었어요)"
        : body,
    ...(typeof revision === "number" ? { revision } : {}),
  };
}

export interface WorkspaceSelectionOptions {
  exclude?: Set<string>;
  budget?: number;
  transcripts?: Map<string, string>;
}

/**
 * 요청 종류에 맞춰 이 연구의 기록을 고른다. rows는 요청한 사람의 권한(RLS)으로 읽은 최신순 목록이어야 한다.
 * - 질문·할 일 정리: 한도 안에서 최신 기록부터 전부.
 * - 미팅 정리·수정 방법 제안·원고 검토·자료 요약: 대상이 하나여야 하므로 가장 최근 것 하나.
 * - 피드백 반영 점검: 가장 최근 문서와 미해결(또는 최근) 피드백 전체.
 */
export function workspaceContexts(
  rows: WorkspaceRecord[],
  task: WorkspaceTask,
  options: WorkspaceSelectionOptions = {},
): WorkspaceContext[] {
  const live = rows.filter(
    (row) => alive(row) && !options.exclude?.has(row.id),
  );
  const single = (kind: string, ok: (row: WorkspaceRecord) => boolean) => {
    const row = live.find((r) => r.kind === kind && ok(r));
    return row
      ? [toContext(row, WORKSPACE_BUDGET, true, options.transcripts)]
      : [];
  };
  if (task === "organize_meeting")
    return single("meetings", (r) => !!str(r.data.memo));
  if (task === "suggest_revisions") {
    const open = single(
      "feedback",
      (r) =>
        !!str(r.data.body) &&
        (r.data.status === "unprocessed" || r.data.status === "in_progress"),
    );
    return open.length ? open : single("feedback", (r) => !!str(r.data.body));
  }
  if (task === "review_writing")
    return single("documents", (r) => !!str(r.data.text));
  if (task === "read_material")
    return single("attachments", (r) => !!str(r.data.text));
  if (task === "check_feedback") {
    const doc = live.find((r) => r.kind === "documents" && !!str(r.data.text));
    const allFeedback = live.filter(
      (r) => r.kind === "feedback" && !!str(r.data.body),
    );
    const openFeedback = allFeedback.filter(
      (r) => r.data.status === "unprocessed" || r.data.status === "in_progress",
    );
    const pickedFeedback = openFeedback.length ? openFeedback : allFeedback;
    if (!doc || !pickedFeedback.length) return [];
    let left = options.budget ?? WORKSPACE_BUDGET;
    const docBudget = Math.min(left, Math.max(30000, Math.floor(left * 0.7)));
    const docCtx = toContext(doc, docBudget, true, options.transcripts);
    const out: WorkspaceContext[] = [docCtx];
    left -= docCtx.title.length + docCtx.text.length + 16;
    for (const fb of pickedFeedback) {
      const ctx = toContext(
        fb,
        Math.min(PER_RECORD.feedback, left),
        false,
        options.transcripts,
      );
      const size = ctx.title.length + ctx.text.length + 16;
      if (size > left) break;
      out.push(ctx);
      left -= size;
    }
    return out;
  }
  let left = options.budget ?? WORKSPACE_BUDGET;
  const out: WorkspaceContext[] = [];
  for (const row of live) {
    if (task === "plan_research" && !PLAN_KINDS.has(row.kind)) continue;
    if (row.kind === "recordings" && !str(options.transcripts?.get(row.id))) {
      continue;
    }
    const context = toContext(
      row,
      Math.min(PER_RECORD[row.kind] ?? DEFAULT_PER_RECORD, left),
      false,
      options.transcripts,
    );
    const size = context.title.length + context.text.length + 16;
    if (size > left) break;
    out.push(context);
    left -= size;
  }
  return out;
}

export interface OverflowChunk {
  id: string;
  kind: string;
  title: string;
  text: string;
}

const CHUNK_SIZE = 1600;
const CHUNK_OVERLAP = 200;

/**
 * 한도 때문에 빠졌거나 길어서 잘린 기록 뒷부분을 의미 검색용 조각으로 나눈다.
 */
export function overflowChunks(
  rows: WorkspaceRecord[],
  included: WorkspaceContext[],
  options: WorkspaceSelectionOptions = {},
): OverflowChunk[] {
  const includedMap = new Map(included.map((c) => [c.id, c]));
  const chunks: OverflowChunk[] = [];
  for (const row of rows) {
    if (!alive(row) || options.exclude?.has(row.id)) continue;
    const body = recordBody(row, options.transcripts);
    if (!body.trim()) continue;
    const ctx = includedMap.get(row.id);
    const truncatedNotice = "\n(길어서 여기까지만 읽었어요)";
    const startOffset = ctx
      ? ctx.text.endsWith(truncatedNotice)
        ? Math.max(0, ctx.text.length - truncatedNotice.length)
        : body.length
      : 0;
    if (startOffset >= body.length) continue;
    const rowTitle = title(row);
    for (
      let pos = startOffset;
      pos < body.length;
      pos += CHUNK_SIZE - CHUNK_OVERLAP
    ) {
      const slice = body.slice(pos, pos + CHUNK_SIZE).trim();
      if (slice.length >= 40) {
        chunks.push({
          id: `${row.id}:${pos}`,
          kind: row.kind,
          title: rowTitle,
          text: slice,
        });
      }
      if (pos + CHUNK_SIZE >= body.length) break;
    }
  }
  return chunks;
}

export function workspaceSourceText(contexts: WorkspaceContext[]): string {
  return contexts
    .map((c, i) => `[근거 ${i + 1}] ${c.title}\n${c.text}`)
    .join("\n\n");
}

export function checkFeedbackSourceText(contexts: WorkspaceContext[]): string {
  const doc = contexts.find((c) => c.kind === "documents");
  const feedbacks = contexts.filter((c) => c.kind === "feedback");
  const parts: string[] = [];
  if (doc) parts.push(`[검토할 원고] ${doc.title}\n${doc.text}`);
  feedbacks.forEach((f, i) => {
    parts.push(`[피드백 ${i + 1}] ${f.title}\n${f.text}`);
  });
  return parts.join("\n\n");
}
