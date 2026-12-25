import type {
  AIInput,
  AIResult,
  AppUser,
  EntityKind,
  EntityMap,
  Material,
  MaterialVersion,
  Meeting,
  Question,
  Research,
  ReviewRequest,
  ReviewResponse,
  WorkspaceData,
} from "./domain";
export interface WorkspaceContextValue {
  data: WorkspaceData;
  user: AppUser;
  mode: "preview" | "connected";
  loading: boolean;
  /**
   * 실제 기록을 한 번이라도 받았는지. 연결이 끊겨 불러오기가 '대기'에 머물면 loading·error가 모두 비어 있어
   * 빈 목록이 '기록 없음'처럼 보이므로, 빈 목록으로 무언가를 정할 때는 이 값을 봅니다.
   */
  loaded?: boolean;
  error: string | null;
  refreshError: string | null;
  refresh(): Promise<void>;
  /** 미팅 준비(질문·순서·준비 표시)를 저장하고 저장된 미팅을 돌려줍니다. */
  savePreparation(meeting: Meeting, questions: Question[]): Promise<Meeting>;
  responseHistory(roundId: string): Promise<ReviewResponse[]>;
  save<K extends EntityKind>(
    kind: K,
    value: EntityMap[K],
    options?: { skipRefresh?: boolean },
  ): Promise<EntityMap[K]>;
  /** 보관합니다. 돌려주는 함수를 부르면 보관을 되돌려요(서버가 새로 찍은 수정 시각을 기준으로 저장). */
  remove(kind: EntityKind, id: string): Promise<() => Promise<void>>;
  saveResearch(value: Research): Promise<Research>;
  upload(
    file: File,
    material: Material,
    onProgress?: (value: number) => void,
    signal?: AbortSignal,
  ): Promise<MaterialVersion>;
  openFile(version: MaterialVersion): Promise<Blob>;
  runAI(input: AIInput, signal?: AbortSignal): Promise<AIResult>;
  createReview(input: {
    researchId: string;
    title: string;
    professorEmail: string;
    resultIds: string[];
    manuscriptVersionId?: string;
    requestKey?: string;
    citationSummary?: import("./scholar/citation-share").CitationShare;
  }): Promise<ReviewRequest>;
  recheck(input: {
    requestId: string;
    itemId: string;
    resultId: string;
    requestKey?: string;
  }): Promise<void>;
  /**
   * 첫 원고 항목의 다음 차수(07 3-2): 고친 PDF와 바뀐 곳을 붙입니다.
   * `afterRoundId`는 학생이 보고 있던 최신 차수입니다. 그새 다음 차수가 생겼으면 서버가 멈춥니다.
   */
  recheckManuscript(input: {
    requestId: string;
    itemId: string;
    afterRoundId: string;
    versionId: string;
    description: string;
    location: string;
    requestKey?: string;
  }): Promise<void>;
  respond(input: {
    roundId: string;
    result: "confirmed" | "changes_requested";
    comment: string;
    /** 읽던 쪽. 없으면 null로 보내 지난 값을 지웁니다. */
    page?: number | null;
  }): Promise<void>;
  comment(input: {
    roundId: string;
    body: string;
    parentId?: string;
  }): Promise<void>;
  resolveComment(id: string, resolved: boolean): Promise<void>;
  /** 내가 쓴 댓글의 본문을 고칩니다. */
  updateComment(id: string, body: string): Promise<void>;
  /** 내가 쓴 댓글을 삭제합니다. 자리는 남고 본문만 가려집니다. */
  deleteComment(id: string): Promise<void>;
  setSharing(
    requestId: string,
    status: "shared" | "stopped",
    professorEmail?: string,
  ): Promise<void>;
  markRead(roundId: string): Promise<void>;
  seedDemo(): Promise<string>;
  signOut(): Promise<void>;
}
