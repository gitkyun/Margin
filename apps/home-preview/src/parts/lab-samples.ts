import { t } from "@/lib/i18n";
import { addDays, todayKey } from "@/lib/datetime";
import type { AIModelCapability } from "@/lib/ai-capabilities";
import {
  phaseTitles,
  type AIConversation,
  type Decision,
  type Material,
  type MaterialVersion,
  type Milestone,
  type Research,
  type ResearchPhase,
} from "@/lib/domain";
import type { OpenTab } from "@/lib/open-tabs";

/**
 * 부분 비교 화면(/lab)에서만 쓰는 견본. 체험 자료에 단계·목표가 없어도 칸마다 같은 모습을 보이도록
 * 화면에만 그리고 저장하지 않습니다. 칸들이 같은 체험 저장소를 나눠 쓰므로, 누르기로 만들면 칸마다 겹쳐 쌓입니다.
 */
// 칸 안에서 다른 화면으로 옮기면 주소의 parts가 사라지므로 처음 연 주소를 기억합니다(store.ts의 picks와 같은 때).
const ASKED = new URL(window.location.href).searchParams.get("parts") ?? "";

export function labAsks(...ids: string[]): boolean {
  return ids.some((id) => new RegExp(`(^|,)${id}:\\d`).test(ASKED));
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

/** 열어 둔 탭이 하나뿐이면 탭 모양을 비교할 수 없어, 같은 연구의 다른 자료를 열어 둔 것처럼 더합니다. */
export function labTabs(tabs: OpenTab[], researchId: string, materials: Material[]): OpenTab[] {
  if (!labAsks("doc-tabs")) return tabs;
  const more = materials
    .filter((m) => m.researchId === researchId && !m.archivedAt && !tabs.some((tab) => tab.id === m.id))
    .slice(0, 2)
    .map((m): OpenTab => ({ kind: "m", id: m.id, seen: 0 }));
  return [...tabs, ...more];
}

/** 버전이 하나뿐이면 버전 바꾸기를 비교할 수 없어, 같은 파일로 앞 버전 하나를 더합니다. */
export function labVersions(versions: MaterialVersion[]): MaterialVersion[] {
  const [latest] = versions;
  if (!latest || versions.length > 1 || latest.number < 2 || !labAsks("doc-title")) return versions;
  return [latest, { ...latest, id: `${latest.id}-lab`, number: latest.number - 1 }];
}

/** 체험 모드에는 모델이 없어, 입력창의 고르기 칩을 보여 줄 때만 씁니다(보내기는 막혀 있음). */
export const LAB_MODELS: AIModelCapability[] = [
  {
    id: "gemini-4-neon",
    label: "Gemini 4 Neon",
    provider: "google",
    thinking: ["low", "medium", "high"],
    recommended: true,
  },
  {
    id: "gemini-4-hydrogen",
    label: "Gemini 4 Hydrogen",
    provider: "google",
    thinking: ["low", "medium"],
  },
];

export function labConversations(researchId: string): AIConversation[] {
  const titles = [
    t("다음 미팅 전에 끝낼 일이 뭐가 있지?"),
    t("이 피드백은 어떻게 고치면 좋을까?"),
  ];
  return titles.map((title, index) => {
    const at = new Date(Date.now() - (index + 1) * 2 * 86_400_000).toISOString();
    return {
      id: `lab-conversation-${index + 1}`,
      researchId,
      createdAt: at,
      updatedAt: at,
      title,
      messages: [],
      contexts: [],
    };
  });
}

/** 결정이 하나뿐이면 묶음과 열을 비교할 수 없어, 같은 연구의 미팅에서 나온 결정 세 개를 더합니다. */
export function labDecisions(
  decisions: Decision[],
  meetings: { id: string; researchId: string; date: string | null }[],
  researchId: string,
): Decision[] {
  if (!labAsks("decision-row")) return decisions;
  const past = meetings
    .filter((m) => m.researchId === researchId && !!m.date)
    .sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
  const [first, second = first] = past;
  if (!first || !second) return decisions;
  const add = (id: string, meetingId: string, text: string, reason?: string): Decision => ({
    id,
    researchId,
    createdAt: STAMP,
    updatedAt: STAMP,
    meetingId,
    text,
    reason,
  });
  return [
    ...decisions,
    add("lab-decision-1", second.id, t("인터뷰 대상은 석사과정생으로 좁힌다."), t("박사과정생은 도구를 쓰는 방식이 달라서")),
    add("lab-decision-2", first.id, t("선행연구는 최근 5년으로 한정한다.")),
    add("lab-decision-3", first.id, t("자료 수집은 반구조화 인터뷰로 한다.")),
  ];
}

const LAB_RESEARCH = "lab-research-";

export const isLabResearch = (research: Research) => research.id.startsWith(LAB_RESEARCH);

/** 연구가 하나뿐이면 카드·줄·개수를 비교할 수 없어, 진행 중 둘과 완료 하나를 더합니다(저장하지 않음). */
export function labResearches(researches: Research[], ownerId: string): Research[] {
  if (!labAsks("research-card", "research-tabs")) return researches;
  const add = (n: number, name: string, description: string, done = false): Research => {
    const updatedAt = new Date(Date.now() - n * 3 * 86_400_000).toISOString();
    return {
      id: `${LAB_RESEARCH}${n}`,
      ownerId,
      name,
      description,
      createdAt: STAMP,
      updatedAt,
      completedAt: done ? updatedAt : undefined,
    };
  };
  return [
    ...researches,
    add(1, t("지도 미팅 기록을 다시 쓰는 방법"), t("미팅 뒤 기록이 원고 수정으로 이어지는 과정을 살펴봐요.")),
    add(2, t("연구 초기의 선행연구 정리 방법 비교"), t("석사과정생 열두 명의 정리 방법을 비교해요.")),
    add(3, t("질적 연구 수업의 피드백 사례"), "", true),
  ];
}

export function labResearchFacts(
  research: Research,
): { next: string | null; meetings: number; tasks: number } | null {
  if (!isLabResearch(research)) return null;
  const first = research.id === `${LAB_RESEARCH}1`;
  return { next: first ? addDays(todayKey(), 12) : null, meetings: first ? 7 : 1, tasks: first ? 5 : 0 };
}
