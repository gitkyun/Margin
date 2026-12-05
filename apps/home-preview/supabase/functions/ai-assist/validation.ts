export type Mode =
  | "organize_meeting"
  | "suggest_revisions"
  | "ask_research"
  | "review_writing"
  | "plan_research"
  | "read_material"
  | "propose_roadmap"
  | "continue_writing"
  | "inline_edit"
  | "suggest_edits"
  | "check_feedback"
  | "transcribe_recording"
  | "extract_document"
  | "punctuate_transcript"
  | "translate_paper"
  | "citation_support"
  | "compare_extract";
export interface AIInput {
  webSearch?: boolean;
  calendar?: boolean;
  mode: Mode;
  model?: string;
  thinking?: string;
  clientRunId?: string;
  contexts?: {
    kind: string;
    id: string;
    title: string;
    text?: string;
    revision?: number;
    page?: number;
  }[];
  researchId: string;
  meetingId?: string;
  feedbackId?: string;
  recordingId?: string;
  attachmentId?: string;
  versionId?: string;
  sourceText: string;
  sourceRevision?: number;
  /** suggest_edits: 고칠 글과 (선택) 그 글 평문의 범위(UTF-16 위치) */
  documentId?: string;
  range?: { start: number; end: number };
  question?: string;
  history?: { role: "user" | "assistant"; text: string }[];
  /** citation_support: 같은 논문을 인용한 원고 주장들 */
  claims?: { id: string; text: string }[];
  /** compare_extract: 비교표 열(최대 12개) */
  columns?: { id: string; name: string; instruction: string; research?: boolean }[];
}
export interface Candidate {
  title: string;
  body?: string;
  category?: "feedback" | "decision" | "question" | "task" | "summary";
  /** organize_meeting: 발췌가 나온 원문(메모·내 전사문). 위치는 그 원문 기준 */
  sourceKind?: "memo" | "transcript";
  recordingId?: string;
  /** organize_meeting: 원문만으로 종류·주체가 애매해 학생 확인이 필요한 후보 */
  needsConfirmation?: boolean;
  /** organize_meeting: 학생에게 확인할 점(한 문장) */
  confirmNote?: string;
  sourceQuote?: string;
  sourceStart?: number;
  sourceEnd?: number;
  method?: string;
  expectedResult?: string;
  assumptions?: string;
  requiredMaterials?: string;
  suggestedTasks?: string[];
}
export class AIError extends Error {
  constructor(
    public code: string,
    message: string,
    public status = 400,
    /** RATE_LIMITED: 다시 보낼 수 있을 때까지의 초(알 때만). 화면이 남은 시간을 보여 줍니다. */
    public retryAfter?: number,
  ) {
    super(message);
    this.name = "AIError";
  }
}
/** 미팅 정리(organize_meeting) 응답 스키마. 애매한 후보는 needsConfirmation으로 학생 확인을 요청합니다(QA-35). */
export const organizeSchema = {
  type: "OBJECT",
  properties: {
    candidates: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          title: { type: "STRING" },
          body: { type: "STRING" },
          category: {
            type: "STRING",
            enum: ["summary", "feedback", "decision", "question", "task"],
          },
          sourceQuote: { type: "STRING" },
          // 원문만으로 종류·주체를 가르기 애매하면 학생에게 확인한다(PRD AI 판단 기준, QA-35).
          needsConfirmation: { type: "BOOLEAN" },
          confirmNote: { type: "STRING" },
        },
        required: ["title", "body", "category"],
      },
    },
  },
  required: ["candidates"],
};
/** 학생에게 확인할 점의 최대 글자 수 */
const CONFIRM_NOTE_LIMIT = 300;
/**
 * 문서 읽기(extract_document) 결과 글자 수 한도. 결과는 첨부 파일 본문(attachments.text)으로 저장되므로
 * DB `rms_save_record`의 `attachments.text` 한도(80,000자)와 같아야 해요. 더 길면 저장이 거절돼
 * 크레딧만 쓰고 끝나요(2026-12-05 검수). `tests/attachment-limits-contract.test.ts`가 대조합니다.
 */
export const EXTRACT_DOCUMENT_TEXT_MAX = 80000;
/** 제공사의 Retry-After(초 또는 HTTP 날짜)를 1~3600초로 읽습니다. 모르면 undefined. */
export function retryAfterSeconds(
  value: string | null,
  now = Date.now(),
): number | undefined {
  if (!value) return undefined;
  const text = value.trim();
  const seconds = /^\d+$/.test(text)
    ? Number(text)
    : Math.ceil((Date.parse(text) - now) / 1000);
  return Number.isFinite(seconds) && seconds > 0
    ? Math.min(Math.ceil(seconds), 3600)
    : undefined;
}
const uuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new AIError("INVALID_INPUT", "AI 입력 형식을 확인해 주세요.");
  return value as Record<string, unknown>;
}
function text(value: unknown, max: number, required = false): string {
  if (
    typeof value !== "string" ||
    value.length > max ||
    (required && !value.trim())
  )
    throw new AIError(
      "INVALID_OUTPUT",
      "AI 응답 형식을 확인할 수 없습니다. 다시 시도하거나 직접 작성해 주세요.",
      502,
    );
  return value;
}
/**
 * 본문 안 수정 제안(IA v2 08 §5.3) 입력. 원문은 화면이 보내지 않고 서버가 글을 직접 읽습니다.
 * 근거(contexts)는 피드백·할 일·미팅만, 8개까지.
 */
function validateSuggestEdits(input: Record<string, unknown>): AIInput {
  if (
    !uuid.test(String(input.researchId)) ||
    !uuid.test(String(input.clientRunId)) ||
    !uuid.test(String(input.documentId)) ||
    !Number.isInteger(input.sourceRevision) ||
    Number(input.sourceRevision) < 0 ||
    (input.question !== undefined &&
      (typeof input.question !== "string" || input.question.length > 2000)) ||
    (input.sourceText !== undefined && input.sourceText !== "") ||
    (input.model !== undefined && typeof input.model !== "string") ||
    (input.thinking !== undefined && typeof input.thinking !== "string")
  )
    throw new AIError("INVALID_INPUT", "고칠 글과 실행 정보를 확인해 주세요.");
  let range: AIInput["range"];
  if (input.range !== undefined) {
    const r = object(input.range);
    if (
      !Number.isInteger(r.start) ||
      !Number.isInteger(r.end) ||
      Number(r.start) < 0 ||
      Number(r.end) <= Number(r.start)
    )
      throw new AIError("INVALID_INPUT", "고칠 범위를 확인해 주세요.");
    range = { start: Number(r.start), end: Number(r.end) };
  }
  const raw = Array.isArray(input.contexts) ? input.contexts : [];
  if (raw.length > 8)
    throw new AIError("INVALID_INPUT", "근거는 8개까지 고를 수 있어요.");
  const contexts = raw.map((v) => {
    const c = object(v);
    if (
      !uuid.test(String(c.id)) ||
      !["feedback", "tasks", "meetings"].includes(String(c.kind)) ||
      typeof c.title !== "string" ||
      c.title.length > 300
    )
      throw new AIError("INVALID_INPUT", "선택한 근거를 확인해 주세요.");
    return { id: String(c.id), kind: String(c.kind), title: c.title };
  });
  return {
    mode: "suggest_edits",
    researchId: String(input.researchId),
    clientRunId: String(input.clientRunId),
    model: input.model as string | undefined,
    thinking: input.thinking as string | undefined,
    documentId: String(input.documentId),
    sourceRevision: Number(input.sourceRevision),
    ...(range ? { range } : {}),
    question: typeof input.question === "string" ? input.question : "",
    contexts,
    sourceText: "",
  };
}
export function validateInput(value: unknown): AIInput {
  const input = object(value);
  if (input.mode === "suggest_edits") {
    if (input.webSearch || input.calendar)
      throw new AIError(
        "INVALID_INPUT",
        "웹 검색과 일정 확인은 질문하기에서 따로 실행해 주세요.",
      );
    return validateSuggestEdits(input);
  }
  if (input.mode === "punctuate_transcript") {
    if (input.webSearch || input.calendar)
      throw new AIError(
        "INVALID_INPUT",
        "웹 검색과 일정 확인은 질문하기에서 따로 실행해 주세요.",
      );
    if (
      !uuid.test(String(input.researchId)) ||
      !uuid.test(String(input.clientRunId)) ||
      typeof input.sourceText !== "string" ||
      !input.sourceText.trim() ||
      input.sourceText.length > 100000 ||
      (input.recordingId !== undefined && !uuid.test(String(input.recordingId))) ||
      (input.model !== undefined && typeof input.model !== "string") ||
      (input.thinking !== undefined && typeof input.thinking !== "string")
    )
      throw new AIError("INVALID_INPUT", "정리할 전사문을 확인해 주세요.");
    return {
      mode: "punctuate_transcript",
      researchId: String(input.researchId),
      clientRunId: String(input.clientRunId),
      ...(input.recordingId ? { recordingId: String(input.recordingId) } : {}),
      model: input.model as string | undefined,
      thinking: input.thinking as string | undefined,
      sourceText: input.sourceText,
    };
  }
  if (input.mode === "translate_paper" && input.versionId !== undefined) {
    if (input.webSearch || input.calendar)
      throw new AIError(
        "INVALID_INPUT",
        "웹 검색과 일정 확인은 질문하기에서 따로 실행해 주세요.",
      );
    if (
      !uuid.test(String(input.researchId)) ||
      !uuid.test(String(input.clientRunId)) ||
      !uuid.test(String(input.versionId)) ||
      (input.sourceText !== undefined &&
        (typeof input.sourceText !== "string" ||
          input.sourceText.length > 120000)) ||
      (input.question !== undefined &&
        (typeof input.question !== "string" || input.question.length > 2000)) ||
      (input.model !== undefined && typeof input.model !== "string") ||
      (input.thinking !== undefined && typeof input.thinking !== "string")
    )
      throw new AIError("INVALID_INPUT", "번역할 논문 정보를 확인해 주세요.");
    return {
      mode: "translate_paper",
      researchId: String(input.researchId),
      clientRunId: String(input.clientRunId),
      versionId: String(input.versionId),
      sourceText: typeof input.sourceText === "string" ? input.sourceText : "",
      ...(input.question ? { question: input.question } : {}),
      model: input.model as string | undefined,
      thinking: input.thinking as string | undefined,
    };
  }
  if (input.mode === "compare_extract") {
    if (input.webSearch || input.calendar)
      throw new AIError(
        "INVALID_INPUT",
        "웹 검색과 일정 확인은 질문하기에서 따로 실행해 주세요.",
      );
    const columns = Array.isArray(input.columns) ? input.columns : [];
    const ids = new Set<string>();
    const validColumns = columns.every((value) => {
      const c = object(value);
      if (
        typeof c.id !== "string" ||
        !/^k\d{1,2}$/.test(c.id) ||
        ids.has(c.id) ||
        typeof c.name !== "string" ||
        !c.name.trim() ||
        c.name.length > 40 ||
        (c.instruction !== undefined && typeof c.instruction !== "string") ||
        String(c.instruction ?? "").length > 300 ||
        (c.research !== undefined && typeof c.research !== "boolean")
      )
        return false;
      ids.add(c.id);
      return true;
    });
    if (
      !uuid.test(String(input.researchId)) ||
      !uuid.test(String(input.clientRunId)) ||
      !uuid.test(String(input.versionId)) ||
      typeof input.sourceText !== "string" ||
      !input.sourceText.trim() ||
      input.sourceText.length > 120000 ||
      !columns.length ||
      columns.length > 12 ||
      !validColumns ||
      (input.model !== undefined && typeof input.model !== "string") ||
      (input.thinking !== undefined && typeof input.thinking !== "string")
    )
      throw new AIError("INVALID_INPUT", "비교할 원문과 열을 확인해 주세요.");
    return {
      mode: "compare_extract",
      researchId: String(input.researchId),
      clientRunId: String(input.clientRunId),
      versionId: String(input.versionId),
      sourceText: input.sourceText,
      columns: columns.map((value) => {
        const c = object(value);
        return {
          id: String(c.id),
          name: String(c.name).trim(),
          instruction: String(c.instruction ?? "").trim(),
          ...(c.research === true ? { research: true } : {}),
        };
      }),
      model: input.model as string | undefined,
      thinking: input.thinking as string | undefined,
    };
  }
  if (input.mode === "citation_support") {
    if (input.webSearch || input.calendar)
      throw new AIError(
        "INVALID_INPUT",
        "웹 검색과 일정 확인은 질문하기에서 따로 실행해 주세요.",
      );
    const claims = Array.isArray(input.claims) ? input.claims : [];
    const ids = new Set<string>();
    const validClaims = claims.every((value) => {
      const c = object(value);
      if (
        typeof c.id !== "string" ||
        !/^c\d{1,3}$/.test(c.id) ||
        ids.has(c.id) ||
        typeof c.text !== "string" ||
        !c.text.trim() ||
        c.text.length > 1500
      )
        return false;
      ids.add(c.id);
      return true;
    });
    if (
      !uuid.test(String(input.researchId)) ||
      !uuid.test(String(input.clientRunId)) ||
      !uuid.test(String(input.versionId)) ||
      typeof input.sourceText !== "string" ||
      !input.sourceText.trim() ||
      input.sourceText.length > 120000 ||
      !claims.length ||
      claims.length > 20 ||
      !validClaims ||
      (input.model !== undefined && typeof input.model !== "string") ||
      (input.thinking !== undefined && typeof input.thinking !== "string")
    )
      throw new AIError("INVALID_INPUT", "대조할 원문과 주장을 확인해 주세요.");
    return {
      mode: "citation_support",
      researchId: String(input.researchId),
      clientRunId: String(input.clientRunId),
      versionId: String(input.versionId),
      sourceText: input.sourceText,
      claims: claims.map((value) => {
        const c = object(value);
        return { id: String(c.id), text: String(c.text).trim() };
      }),
      model: input.model as string | undefined,
      thinking: input.thinking as string | undefined,
    };
  }
  if (
    input.mode === "transcribe_recording" ||
    input.mode === "extract_document"
  ) {
    if (input.webSearch || input.calendar)
      throw new AIError(
        "INVALID_INPUT",
        "웹 검색과 일정 확인은 질문하기에서 따로 실행해 주세요.",
      );
    const targetKey =
      input.mode === "transcribe_recording" ? "recordingId" : "attachmentId";
    if (
      !uuid.test(String(input.researchId)) ||
      !uuid.test(String(input.clientRunId)) ||
      !uuid.test(String(input[targetKey])) ||
      (input.model !== undefined && typeof input.model !== "string") ||
      (input.thinking !== undefined && typeof input.thinking !== "string")
    )
      throw new AIError("INVALID_INPUT", "요청과 파일 정보를 확인해 주세요.");
    return {
      mode: input.mode,
      researchId: String(input.researchId),
      clientRunId: String(input.clientRunId),
      ...(input.mode === "transcribe_recording"
        ? { recordingId: String(input.recordingId) }
        : { attachmentId: String(input.attachmentId) }),
      model: input.model as string | undefined,
      thinking: input.thinking as string | undefined,
      sourceText: "",
    };
  }
  if (
    (input.webSearch !== undefined && typeof input.webSearch !== "boolean") ||
    (input.calendar !== undefined && typeof input.calendar !== "boolean")
  )
    throw new AIError("INVALID_INPUT", "검색과 일정 옵션을 확인해 주세요.");
  if (
    (input.webSearch || input.calendar) &&
    (input.mode !== "ask_research" ||
      (input.webSearch && input.calendar) ||
      input.meetingId ||
      input.feedbackId)
  )
    throw new AIError(
      "INVALID_INPUT",
      "웹 검색과 일정 확인은 질문하기에서 따로 실행해 주세요.",
    );
  if (
    input.webSearch &&
    ((Array.isArray(input.contexts) && input.contexts.length) ||
      (Array.isArray(input.history) && input.history.length) ||
      (typeof input.sourceText === "string" && input.sourceText.trim()))
  )
    throw new AIError("INVALID_INPUT", "웹 검색에는 질문만 보낼 수 있어요.");

  const contexts = Array.isArray(input.contexts) ? input.contexts : [];
  if (contexts.length) {
    if (
      contexts.length > 8 ||
      !uuid.test(String(input.researchId)) ||
      ![
        "organize_meeting",
        "suggest_revisions",
        "ask_research",
        "review_writing",
        "plan_research",
        "read_material",
        "continue_writing",
        "inline_edit",
        "check_feedback",
        "translate_paper",
      ].includes(String(input.mode))
    )
      throw new AIError("INVALID_INPUT", "실행 범위를 확인해 주세요.");
    const maxContextText =
      input.mode === "inline_edit" || input.mode === "continue_writing"
        ? 50000
        : 120000;
    const selected = contexts.map((v) => {
      const c = object(v);
      if (
        !uuid.test(String(c.id)) ||
        ![
          "meetings",
          "recordings",
          "feedback",
          "documents",
          "versions",
          "attachments",
          "tasks",
          "phases",
          "milestones",
        ].includes(String(c.kind)) ||
        typeof c.title !== "string" ||
        (c.text !== undefined &&
          (typeof c.text !== "string" || c.text.length > maxContextText)) ||
        (c.page !== undefined &&
          (!Number.isInteger(c.page) ||
            Number(c.page) < 1 ||
            Number(c.page) > 1000))
      )
        throw new AIError("INVALID_INPUT", "선택한 자료를 확인해 주세요.");
      return c as unknown as NonNullable<AIInput["contexts"]>[number];
    });
    if (
      typeof input.question !== "string" ||
      input.question.length > 2000 ||
      typeof input.sourceText !== "string" ||
      input.sourceText.length > maxContextText ||
      !uuid.test(String(input.clientRunId))
    )
      throw new AIError("INVALID_INPUT", "질문과 실행 정보를 확인해 주세요.");
    if (
      input.history !== undefined &&
      (!Array.isArray(input.history) ||
        input.history.length > 10 ||
        input.history.some((v) => {
          const m = object(v);
          return (
            !["user", "assistant"].includes(String(m.role)) ||
            typeof m.text !== "string" ||
            m.text.length > 10000
          );
        }))
    )
      throw new AIError("INVALID_INPUT", "대화 범위를 줄여 주세요.");
    if (
      Array.isArray(input.history) &&
      input.history.reduce((n, m) => n + String(object(m).text).length, 0) >
        30000
    )
      throw new AIError("INVALID_INPUT", "대화 범위를 줄여 주세요.");
    return { ...input, contexts: selected } as unknown as AIInput;
  }
  // 기록을 첨부하지 않은 연구 대화: 질문만으로 답합니다.
  if (input.mode === "ask_research" && !input.meetingId && !input.feedbackId) {
    if (
      !uuid.test(String(input.researchId)) ||
      typeof input.question !== "string" ||
      !input.question.trim() ||
      input.question.length > 2000 ||
      !uuid.test(String(input.clientRunId))
    )
      throw new AIError("INVALID_INPUT", "질문과 실행 정보를 확인해 주세요.");
    if (
      input.history !== undefined &&
      (!Array.isArray(input.history) ||
        input.history.length > 10 ||
        input.history.some((v) => {
          const m = object(v);
          return (
            !["user", "assistant"].includes(String(m.role)) ||
            typeof m.text !== "string" ||
            m.text.length > 10000
          );
        }))
    )
      throw new AIError("INVALID_INPUT", "대화 범위를 줄여 주세요.");
    if (
      Array.isArray(input.history) &&
      input.history.reduce((n, m) => n + String(object(m).text).length, 0) >
        30000
    )
      throw new AIError("INVALID_INPUT", "대화 범위를 줄여 주세요.");
    return { ...input, sourceText: "", contexts: [] } as unknown as AIInput;
  }

  // 대상을 고르지 않은 요청: 서버가 이 연구의 기록에서 직접 찾아 읽습니다.
  if (
    [
      "organize_meeting",
      "suggest_revisions",
      "review_writing",
      "plan_research",
      "read_material",
      "check_feedback",
      "translate_paper",
    ].includes(String(input.mode)) &&
    !input.meetingId &&
    !input.feedbackId &&
    !(typeof input.sourceText === "string" && input.sourceText.trim())
  ) {
    if (
      !uuid.test(String(input.researchId)) ||
      !uuid.test(String(input.clientRunId)) ||
      (input.question !== undefined &&
        (typeof input.question !== "string" || input.question.length > 2000))
    )
      throw new AIError("INVALID_INPUT", "질문과 실행 정보를 확인해 주세요.");
    return { ...input, sourceText: "", contexts: [] } as unknown as AIInput;
  }
  if (
    !["organize_meeting", "suggest_revisions", "ask_research"].includes(
      String(input.mode),
    ) ||
    !uuid.test(String(input.researchId)) ||
    typeof input.sourceText !== "string" ||
    // 미팅 정리는 메모가 비어 있어도 됩니다. 서버가 요청한 사람의 전사문을 읽어 붙입니다(IA v2 08 §5.1).
    (!input.sourceText.trim() && input.mode !== "organize_meeting") ||
    input.sourceText.length > 50000
  )
    throw new AIError(
      "INVALID_INPUT",
      "선택한 원문과 실행 종류를 확인해 주세요.",
    );
  const mode = input.mode as Mode;
  const isMeeting =
    mode === "organize_meeting" ||
    (mode === "ask_research" && !!input.meetingId);
  if (
    isMeeting &&
    (!uuid.test(String(input.meetingId)) ||
      !Number.isInteger(input.sourceRevision) ||
      Number(input.sourceRevision) < 1)
  )
    throw new AIError(
      "INVALID_INPUT",
      "저장한 미팅 메모와 버전을 확인해 주세요.",
    );
  if (!isMeeting && !uuid.test(String(input.feedbackId)))
    throw new AIError("INVALID_INPUT", "사용할 피드백을 선택해 주세요.");
  if (
    mode === "ask_research" &&
    (Boolean(input.meetingId) === Boolean(input.feedbackId) ||
      typeof input.question !== "string" ||
      !input.question.trim() ||
      input.question.length > 2000)
  )
    throw new AIError(
      "INVALID_INPUT",
      "기록 하나와 2000자 이내의 질문을 선택해 주세요.",
    );
  let history: { role: "user" | "assistant"; text: string }[] = [];
  if (mode === "ask_research") {
    if (
      input.history !== undefined &&
      (!Array.isArray(input.history) || input.history.length > 10)
    )
      throw new AIError(
        "INVALID_INPUT",
        "이전 대화가 너무 깁니다. 새 대화를 시작해 주세요.",
      );
    history = ((input.history ?? []) as unknown[]).map((value) => {
      const m = object(value);
      if (
        !["user", "assistant"].includes(String(m.role)) ||
        typeof m.text !== "string" ||
        m.text.length > 10000
      )
        throw new AIError("INVALID_INPUT", "이전 대화 형식을 확인해 주세요.");
      return { role: m.role as "user" | "assistant", text: m.text };
    });
    if (history.reduce((n, m) => n + m.text.length, 0) > 30000)
      throw new AIError(
        "INVALID_INPUT",
        "이전 대화가 너무 깁니다. 새 대화를 시작해 주세요.",
      );
  }
  return {
    mode,
    researchId: String(input.researchId),
    sourceText: input.sourceText,
    ...(isMeeting
      ? {
          meetingId: String(input.meetingId),
          sourceRevision: Number(input.sourceRevision),
        }
      : { feedbackId: String(input.feedbackId) }),
    ...(mode === "ask_research"
      ? { question: String(input.question), history }
      : {}),
  };
}
export function normalizeCandidates(
  value: unknown,
  mode: Mode,
  source: string,
  originalQuote = "",
): Candidate[] {
  const output = object(value);
  // 원문에서 쓸 내용을 찾지 못한 경우(빈 배열)는 형식 오류와 구분해 알립니다.
  if (Array.isArray(output.candidates) && output.candidates.length === 0)
    throw new AIError(
      "NOTHING_FOUND",
      "선택한 원문에서 AI가 제안할 내용을 찾지 못했습니다. 원문을 보완하거나 직접 작성해 주세요.",
      422,
    );
  if (!Array.isArray(output.candidates) || output.candidates.length > 8)
    throw new AIError(
      "INVALID_OUTPUT",
      "AI가 사용할 수 있는 후보를 반환하지 않았습니다. 직접 작성하거나 다시 시도해 주세요.",
      502,
    );
  return output.candidates.map((item) => {
    const c = object(item),
      title = text(c.title, 200, true).trim(),
      quote = c.sourceQuote === undefined ? "" : text(c.sourceQuote, 20000),
      position = quote ? source.indexOf(quote) : -1;
    if (
      quote &&
      position < 0 &&
      !(mode === "suggest_revisions" && originalQuote.includes(quote))
    )
      throw new AIError(
        "UNVERIFIED_QUOTE",
        "AI 발췌를 원문에서 찾을 수 없어 후보를 적용하지 않았습니다. 다시 시도하거나 직접 작성해 주세요.",
        502,
      );
    const citation = quote
      ? {
          sourceQuote: quote,
          ...(position >= 0
            ? { sourceStart: position, sourceEnd: position + quote.length }
            : {}),
        }
      : {};
    if (mode === "organize_meeting") {
      if (
        !["feedback", "decision", "question"].includes(String(c.category)) ||
        !quote ||
        position < 0
      )
        throw new AIError(
          "UNVERIFIED_QUOTE",
          "정리 후보의 원문 근거를 확인할 수 없습니다. 직접 작성하거나 다시 시도해 주세요.",
          502,
        );
      return {
        title,
        category: c.category as Candidate["category"],
        body: text(c.body, 10000, true).trim(),
        ...citation,
      };
    }
    if (!Array.isArray(c.suggestedTasks) || c.suggestedTasks.length > 8)
      throw new AIError(
        "INVALID_OUTPUT",
        "AI 수정 방안의 작업 목록을 확인할 수 없습니다.",
        502,
      );
    return {
      title,
      method: text(c.method, 10000, true).trim(),
      expectedResult: text(c.expectedResult, 10000, true).trim(),
      assumptions: text(c.assumptions, 10000),
      requiredMaterials: text(c.requiredMaterials, 10000),
      suggestedTasks: c.suggestedTasks.map((v) => text(v, 500, true).trim()),
      ...citation,
    };
  });
}
export function verifySource(
  input: AIInput,
  stored: Record<string, unknown>,
): void {
  const isMeeting =
    input.mode === "organize_meeting" ||
    (input.mode === "ask_research" && !!input.meetingId);
  const original = isMeeting ? stored.memo : stored.body;
  if (
    typeof original !== "string" ||
    original !== input.sourceText ||
    (isMeeting && stored.memoRevision !== input.sourceRevision)
  )
    throw new AIError(
      "SOURCE_CHANGED",
      "원문이 변경되었습니다. 저장한 내용을 다시 불러온 뒤 AI를 실행해 주세요.",
      409,
    );
}

export function normalizeAnswer(value: unknown, max = 12000): string {
  const output = object(value);
  return text(output.answer, max, true).trim();
}

export function normalizeTranscript(value: unknown): {
  answer: string;
  segments: { text: string; final: boolean }[];
} {
  const output = object(value);
  if (!Array.isArray(output.segments) || !output.segments.length) {
    throw new AIError(
      "NOTHING_FOUND",
      "녹음에서 전사할 발화를 찾지 못했어요. 녹음 상태나 소리를 확인해 주세요.",
      422,
    );
  }
  const lines: string[] = [];
  const segments: { text: string; final: boolean }[] = [];
  let totalChars = 0;
  for (const raw of output.segments) {
    if (segments.length >= 3900) break;
    const item = object(raw);
    const spoken = typeof item.text === "string" ? item.text.trim() : "";
    if (!spoken) continue;
    const timestamp =
      typeof item.timestamp === "string" ? item.timestamp.trim().slice(0, 16) : "";
    const speaker =
      typeof item.speaker === "string" ? item.speaker.trim().slice(0, 40) : "";
    const prefix = [timestamp ? `[${timestamp}]` : "", speaker]
      .filter(Boolean)
      .join(" ");
    const line = prefix ? `${prefix}: ${spoken}` : spoken;
    if (totalChars + line.length + 1 > 95000) break;
    totalChars += line.length + 1;
    lines.push(line);
    segments.push({ text: line, final: true });
  }
  if (!segments.length) {
    throw new AIError(
      "NOTHING_FOUND",
      "녹음에서 전사할 발화를 찾지 못했어요. 녹음 상태나 소리를 확인해 주세요.",
      422,
    );
  }
  return { answer: lines.join("\n"), segments };
}

/** 미팅 정리의 근거 원문 하나(메모 또는 요청한 사람의 전사문) */
export interface OrganizeSource {
  kind: "memo" | "transcript";
  id: string;
  text: string;
}

const ORGANIZE_LIMIT = 8;
/** 있으면 글자, 없거나 형식이 다르면 빈 글자(넘치면 자름) */
const loose = (value: unknown, max: number) =>
  typeof value === "string" ? value.slice(0, max) : "";

/**
 * organize_meeting 결과(IA v2 08 §5.2). 피드백·결정·질문·할 일은 원문 발췌를 확인하고,
 * 찾지 못한 제안만 빼서 그 수를 droppedQuotes로 돌려줍니다. 요약은 한 개만, 인용 검사를 하지 않습니다.
 */
export function normalizeOrganize(
  value: unknown,
  sources: readonly OrganizeSource[],
): { candidates: Candidate[]; droppedQuotes: number } {
  const output = object(value);
  if (Array.isArray(output.candidates) && output.candidates.length === 0)
    throw new AIError(
      "NOTHING_FOUND",
      "이 원문에서 정리할 내용을 찾지 못했어요. 직접 추가할 수 있어요.",
      422,
    );
  if (
    !Array.isArray(output.candidates) ||
    output.candidates.length > ORGANIZE_LIMIT * 2
  )
    throw new AIError(
      "INVALID_OUTPUT",
      "AI가 사용할 수 있는 후보를 반환하지 않았습니다. 직접 작성하거나 다시 시도해 주세요.",
      502,
    );
  let droppedQuotes = 0;
  let summary: Candidate | null = null;
  const items: Candidate[] = [];
  for (const item of output.candidates) {
    const c = object(item);
    const category = String(c.category);
    if (category === "summary") {
      const body = loose(c.body, 10000).trim();
      if (!summary && body)
        summary = {
          title: loose(c.title, 200).trim() || "요약",
          category: "summary",
          body,
        };
      continue;
    }
    if (!["feedback", "decision", "question", "task"].includes(category))
      throw new AIError(
        "INVALID_OUTPUT",
        "AI 응답 형식을 확인할 수 없습니다. 입력은 유지됩니다.",
        502,
      );
    const title = loose(c.title, 200).trim(),
      quote = typeof c.sourceQuote === "string" ? c.sourceQuote : "";
    const found = quote
      ? sources
          .map((source) => ({ source, at: source.text.indexOf(quote) }))
          .find((hit) => hit.at >= 0)
      : undefined;
    if (!found || !title || quote.length > 20000) {
      droppedQuotes++;
      continue;
    }
    if (items.length >= ORGANIZE_LIMIT) continue;
    const confirmNote = loose(c.confirmNote, CONFIRM_NOTE_LIMIT).trim();
    items.push({
      title,
      category: category as Candidate["category"],
      body: loose(c.body, 10000).trim() || title,
      ...(c.needsConfirmation === true
        ? { needsConfirmation: true, ...(confirmNote ? { confirmNote } : {}) }
        : {}),
      sourceQuote: quote,
      sourceStart: found.at,
      sourceEnd: found.at + quote.length,
      sourceKind: found.source.kind,
      ...(found.source.kind === "transcript"
        ? { recordingId: found.source.id }
        : {}),
    });
  }
  const candidates = summary ? [summary, ...items] : items;
  if (!candidates.length)
    throw new AIError(
      "UNVERIFIED_QUOTE",
      "정리 후보의 원문 근거를 확인할 수 없습니다. 직접 작성하거나 다시 시도해 주세요.",
      502,
    );
  return { candidates, droppedQuotes };
}

/** 본문 안 수정 제안 한 건(IA v2 08 §5.3). 위치는 글 평문(documents.text) 전체 기준 UTF-16. */
export interface EditSuggestion {
  title: string;
  sourceQuote: string;
  body: string;
  sourceStart: number;
  sourceEnd: number;
}

/**
 * 수정 제안 정규화: 제안마다 sourceQuote를 고칠 범위 안에서 찾아 위치를 매깁니다.
 * 찾지 못했거나, 바꿀 글자가 같거나, 앞 제안과 겹치면 그 제안만 빼고 수를 셉니다.
 * 원고를 바꾸는 제안이라 글자가 그 자리에 정확히 있는 것만 남깁니다.
 */
export function normalizeSuggestEdits(
  value: unknown,
  text: string,
  range: { start: number; end: number } = { start: 0, end: text.length },
): { candidates: EditSuggestion[]; droppedQuotes: number } {
  const output = object(value);
  if (Array.isArray(output.candidates) && output.candidates.length === 0)
    throw new AIError(
      "NOTHING_FOUND",
      "고칠 곳을 찾지 못했어요. 범위를 바꾸거나 지시를 더 구체적으로 적어 주세요.",
      422,
    );
  if (!Array.isArray(output.candidates) || output.candidates.length > 20)
    throw new AIError(
      "INVALID_OUTPUT",
      "AI가 사용할 수 있는 수정 제안을 반환하지 않았습니다. 다시 시도해 주세요.",
      502,
    );
  const used: [number, number][] = [];
  const overlaps = (start: number, end: number) =>
    used.some(([a, b]) => start < b && a < end);
  const candidates: EditSuggestion[] = [];
  let droppedQuotes = 0;
  for (const item of output.candidates) {
    const c = object(item);
    const title = text_(c.title, 200)?.trim();
    const quote = text_(c.sourceQuote, 2000);
    const body = text_(c.body, 4000);
    // 지우기만 하는 제안은 body가 빈 글자입니다. 형식이 틀리면(null) 그 제안만 뺍니다.
    if (!title || !quote || body === null || body === quote) {
      droppedQuotes += 1;
      continue;
    }
    // 같은 글자가 여러 번 나오면 범위 안에서 앞 제안과 겹치지 않는 첫 자리를 씁니다.
    let at = text.indexOf(quote, range.start);
    while (
      at >= 0 &&
      at + quote.length <= range.end &&
      overlaps(at, at + quote.length)
    )
      at = text.indexOf(quote, at + 1);
    if (at < 0 || at + quote.length > range.end) {
      droppedQuotes += 1;
      continue;
    }
    used.push([at, at + quote.length]);
    candidates.push({
      title,
      sourceQuote: quote,
      body,
      sourceStart: at,
      sourceEnd: at + quote.length,
    });
    if (candidates.length >= 12) break;
  }
  if (!candidates.length)
    throw new AIError(
      "UNVERIFIED_QUOTE",
      "제안한 자리를 글에서 찾지 못해 적용하지 않았어요. 다시 시도해 주세요.",
      502,
    );
  candidates.sort((a, b) => a.sourceStart - b.sourceStart);
  return { candidates, droppedQuotes };
}
/** 문자열이 아니거나 너무 길면 null(그 제안만 뺌). */
function text_(value: unknown, max: number): string | null {
  return typeof value === "string" && value.length <= max ? value : null;
}
