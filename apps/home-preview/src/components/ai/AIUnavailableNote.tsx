import { Icon } from "@/components/icons";
import { cn } from "@/lib/utils";
import "./ai-unavailable-note.css";

/**
 * 'AI 사용 불가' 공용 안내(IA v2 09 A1·A2, QA-44). 문구는 `useAIUnavailable()`의 이유를 그대로 씁니다.
 * 실행 버튼의 `aria-describedby`로 이 줄의 `id`를 이어 꺼진 이유를 함께 읽게 합니다.
 */
export function AIUnavailableNote({
  id,
  reason,
  className,
}: {
  id?: string;
  reason: string | null;
  className?: string;
}) {
  if (!reason) return null;
  return (
    <p
      id={id}
      className={cn("ai-unavailable-note", className ?? "is-plain")}
      role="status"
      data-ai-unavailable=""
    >
      <Icon name="info" size={16} />
      <span>{reason}</span>
    </p>
  );
}
