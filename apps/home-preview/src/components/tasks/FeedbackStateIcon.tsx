import type { Feedback } from "@/lib/domain";

/**
 * 피드백이 어디까지 왔는지 보여 주는 동그라미. 시작 전은 점선, 진행 중은 끝낸 할 일만큼 찬 원,
 * 수정 결과가 있으면 체크, 보류는 멈춤, 고치지 않음은 줄표입니다. 할 일의 체크 칸과 같은 자리·크기라 두 목록의 시작선이 같습니다.
 * 교수님 응답은 다른 상태라 여기에 합치지 않습니다(DR-STATE-05). '추가 수정 필요'(revise)는 상세의 '교수 확인' 단계만 씁니다. 뜻은 옆의 상태 글자가 말하므로 낭독에서는 뺍니다.
 */
export function FeedbackStateIcon({
  status,
  done = 0,
  total = 0,
}: {
  status: Feedback["status"] | "revise";
  /** 이 피드백으로 만든 할 일 가운데 끝낸 수 */
  done?: number;
  total?: number;
}) {
  // 하나도 안 끝냈어도 시작한 것은 보이게 최소 한 조각을 채웁니다.
  const share = total ? Math.min(0.9, Math.max(0.2, done / total)) : 0.5;
  return (
    <svg className="feedback-state" data-status={status} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle className="feedback-state-ring" cx="10" cy="10" r="8.25" />
      {status === "in_progress" && (
        <circle
          className="feedback-state-pie"
          cx="10"
          cy="10"
          r="2.75"
          pathLength="100"
          strokeDasharray={`${share * 100} 100`}
          transform="rotate(-90 10 10)"
        />
      )}
      {status === "recorded" && <path d="m6.5 10.2 2.4 2.4 4.6-5" />}
      {status === "revise" && <path d="M10 6.25v4.5M10 13.6v.05" />}
      {status === "held" && <path d="M8 7.25v5.5M12 7.25v5.5" />}
      {status === "unchanged" && <path d="M6.75 10h6.5" />}
    </svg>
  );
}
