import { t } from "@/lib/i18n";
import { addDays } from "@/lib/datetime";
import { phaseTitles, type Milestone, type ResearchPhase } from "@/lib/domain";

/**
 * 부분 비교 화면(/lab)에서만 쓰는 견본. 체험 자료에 단계·목표가 없어도 칸마다 같은 모습을 보이도록
 * 화면에만 그리고 저장하지 않습니다. 칸들이 같은 체험 저장소를 나눠 쓰므로, 누르기로 만들면 칸마다 겹쳐 쌓입니다.
 */
export function labAsks(...ids: string[]): boolean {
  const asked = new URL(window.location.href).searchParams.get("parts") ?? "";
  return ids.some((id) => new RegExp(`(^|,)${id}:\\d`).test(asked));
}

const STAMP = "2026-01-01T00:00:00.000Z";

/** 기본 단계 여섯 개. 두 번째 단계가 지금 단계이고, 오늘을 사이에 두고 한 달씩 이어집니다. */
export function labPhases(researchId: string, today: string): {
  phases: ResearchPhase[];
  milestones: Milestone[];
  currentId: string;
} {
  const phases = phaseTitles.map((title, order): ResearchPhase => {
    const startDate = addDays(today, -45 + order * 30);
    return {
      id: `lab-phase-${order + 1}`,
      researchId,
      createdAt: STAMP,
      updatedAt: STAMP,
      title,
      order,
      startDate,
      dueDate: addDays(startDate, 29),
      status: order === 0 ? "done" : order === 1 ? "active" : "planned",
      dependsOn: [],
      visibility: "shared",
    } as ResearchPhase;
  });
  const milestone = (
    n: number,
    title: string,
    days: number,
    phase: number,
    done = false,
  ): Milestone =>
    ({
      id: `lab-milestone-${n}`,
      researchId,
      createdAt: STAMP,
      updatedAt: STAMP,
      title,
      phaseId: phases[phase].id,
      dueDate: addDays(today, days),
      taskIds: [],
      documentIds: [],
      status: done ? "done" : "planned",
      visibility: "shared",
    }) as Milestone;
  return {
    phases,
    milestones: [
      milestone(1, t("연구 주제 확정"), -20, 0, true),
      milestone(2, t("선행연구 정리 마치기"), 9, 1),
      milestone(3, t("연구계획서 심사"), 38, 2),
    ],
    currentId: phases[1].id,
  };
}
