import type { ReviewRequest, WorkspaceData } from "./domain";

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
    canRespondLatest,
  };
}
