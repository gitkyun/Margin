import type { Research, ReviewRequest, WorkspaceData } from "./domain";

/**
 * 이 연구에서 검토 요청을 만들고 원고를 고칠 수 있는지: 보관하지 않은 연구의 소유자 또는 활성 편집자.
 * 상단 [검토 요청], 휴대폰 홈, 자료 화면의 [이 PDF로 검토 요청]이 같은 규칙을 씁니다.
 */
export function canEditResearch(
  research: Research | undefined,
  userId: string,
  data: Pick<WorkspaceData, "members">,
): boolean {
  if (!research || research.archivedAt) return false;
  return (
    research.ownerId === userId ||
    data.members.some(
      (member) =>
        member.researchId === research.id &&
        member.userId === userId &&
        member.status === "active" &&
        member.role === "editor",
    )
  );
}

export interface ReviewPermissions {
  /** 연구 소유자 또는 활성 연구 멤버인지 */
  canManageResearch: boolean;
  /** 보낸 쪽에서 공유 설정과 재확인 요청을 관리할 수 있는지 */
  canManageSending: boolean;
  /** 이 검토 요청의 지정된 지도교수인지 (연구 편집자 멤버 여부와 무관) */
  isAssignedProfessor: boolean;
  /** 검토 요청을 열람할 수 있는지 */
  canRead: boolean;
  /** 공유 중인 검토에서 댓글·응답 등 쓰기 동작을 할 수 있는지 */
  canWrite: boolean;
  /**
   * 댓글·답글·해결·내 댓글 고치기를 할 수 있는지. 서버(`rms_comment`·`rms_can_read_round`)와 같은
   * 규칙이에요: 보낸 쪽은 공유를 중지한 동안에도 쓸 수 있고, 지정 교수는 공유 중일 때만 써요
   * (QA-67). 공유가 중지되면 교수는 읽지도 못하니 보낸 쪽 댓글이 교수에게 새지 않아요.
   */
  canComment: boolean;
  /** 최신 차수일 때 교수 검토 응답 폼을 표시하고 제출할 수 있는지 */
  canRespondLatest: boolean;
}

/**
 * 지정 교수는 연구 편집 권한이 있어도 해당 검토에서는 받는 쪽 권한을 적용합니다.
 */
export function reviewPermissions(
  request: ReviewRequest | undefined,
  userId: string,
  data: Pick<WorkspaceData, "researches" | "members">,
): ReviewPermissions {
  if (!request) {
    return {
      canManageResearch: false,
      canManageSending: false,
      isAssignedProfessor: false,
      canRead: false,
      canWrite: false,
      canComment: false,
      canRespondLatest: false,
    };
  }
  const research = data.researches.find((r) => r.id === request.researchId);
  const canManageResearch =
    !!research &&
    !research.deletedAt &&
    (research.ownerId === userId ||
      data.members.some(
        (m) =>
          m.researchId === research.id &&
          m.userId === userId &&
          m.status === "active",
      ));
  const isAssignedProfessor = request.professorId === userId;
  const canManageSending = canManageResearch && !isAssignedProfessor;
  const canRead =
    !research?.deletedAt &&
    (canManageSending || (isAssignedProfessor && request.status === "shared"));
  const canWrite = canRead && request.status === "shared";
  const canRespondLatest = isAssignedProfessor && canWrite;
  return {
    canManageResearch,
    canManageSending,
    isAssignedProfessor,
    canRead,
    canWrite,
    canComment: canRead,
    canRespondLatest,
  };
}
