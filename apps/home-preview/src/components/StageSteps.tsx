import type { ResearchPhase } from "@/lib/domain";
import { phaseShare, phaseWindow } from "@/lib/home-brief";
import "./stage-steps.css";

/**
 * 연구 단계를 칸으로 보여 주는 막대. 끝난 단계는 회색, 지금 단계는 오늘까지만 파랗게 채워요.
 * 홈 머리와 내 연구 카드가 함께 씁니다. 뜻은 옆의 글(몇 단계, 이름)이 전하므로 읽기 도구에는 숨겨요.
 */
export function StageSteps({
  phases,
  current,
  today,
}: {
  phases: ResearchPhase[];
  current?: ResearchPhase;
  today: string;
}) {
  if (phases.length < 2) return null;
  const index = current ? phases.indexOf(current) : -1;
  return (
    <span className="stage-steps" aria-hidden="true">
      {phaseWindow(phases, index).map((phase) => (
        <span
          key={phase.id}
          data-state={
            phase === current
              ? "now"
              : phase.status === "done"
                ? "done"
                : undefined
          }
        >
          {phase === current && (
            <span style={{ width: `${phaseShare(phase, today) * 100}%` }} />
          )}
        </span>
      ))}
    </span>
  );
}
