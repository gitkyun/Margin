import { monthKey as seoulMonthKey } from "./datetime";
import type { WorkspaceData } from "./domain";

/** 서울 기준 달(YYYY-MM). 월간 사용량을 셀 때 씁니다(lib/datetime). */
export { seoulMonthKey };

export interface MonthlyAIUsage {
  total: number;
  complete: number;
  failed: number;
}

/**
 * 이번 달(서울 기준) 내가 실행한 AI 요청 수. 워크스페이스에 내려온 실행 기록만 세므로
 * 지금 열 수 있는 연구의 실행만 들어가요(휴지통에서 완전히 지운 연구는 빠짐).
 */
export function monthlyAIUsage(
  runs: WorkspaceData["aiRuns"],
  userId: string,
  monthKey: string,
): MonthlyAIUsage {
  const mine = runs.filter((run) => {
    if (run.userId !== userId) return false;
    const created = new Date(run.createdAt);
    return (
      !Number.isNaN(created.getTime()) && seoulMonthKey(created) === monthKey
    );
  });
  return {
    total: mine.length,
    complete: mine.filter((run) => run.status === "complete").length,
    failed: mine.filter((run) => run.status === "failed").length,
  };
}

/** 저장 공간을 나누어 보여 주는 세 종류 */
export type StorageKind = "material" | "recording" | "attachment";

export interface StorageUsage {
  bytes: number;
  files: number;
}

/**
 * 내가 소유한 연구에 올린 파일(자료 버전·녹음·첨부)의 크기 합. 기록에 적힌 실제 파일 크기만 더하고,
 * 크기가 없는 파일(검토 요청 PDF 등)은 셀 수 없어 뺍니다. 같은 저장 경로는 한 번만 셉니다.
 */
export function storageUsage(
  data: Pick<
    WorkspaceData,
    "researches" | "versions" | "recordings" | "attachments"
  >,
  userId: string,
): StorageUsage {
  const kinds = storageByKind(data, userId);
  return {
    bytes: kinds.reduce((sum, kind) => sum + kind.bytes, 0),
    files: kinds.reduce((sum, kind) => sum + kind.files, 0),
  };
}

/** 위와 같은 기준으로 센 자료·녹음·첨부별 크기와 개수. 쓴 것이 없는 종류도 0으로 돌려줍니다. */
export function storageByKind(
  data: Pick<
    WorkspaceData,
    "researches" | "versions" | "recordings" | "attachments"
  >,
  userId: string,
): (StorageUsage & { kind: StorageKind })[] {
  const owned = new Set(
    data.researches.filter((r) => r.ownerId === userId).map((r) => r.id),
  );
  const seen = new Set<string>();
  const count = (
    kind: StorageKind,
    files: { id: string; researchId: string; size: number; storagePath?: string }[],
  ) => {
    let bytes = 0;
    let total = 0;
    for (const file of files) {
      if (!owned.has(file.researchId)) continue;
      if (!Number.isFinite(file.size) || file.size <= 0) continue;
      const key = file.storagePath || `${file.researchId}:${file.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      bytes += file.size;
      total += 1;
    }
    return { kind, bytes, files: total };
  };
  return [
    count("material", data.versions),
    count("recording", data.recordings),
    count("attachment", data.attachments),
  ];
}

/** 바이트를 읽기 쉬운 크기로(1024 단위, 소수 한 자리) */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const rounded =
    value >= 100 ? Math.round(value) : Math.round(value * 10) / 10;
  return `${rounded} ${units[unit]}`;
}
