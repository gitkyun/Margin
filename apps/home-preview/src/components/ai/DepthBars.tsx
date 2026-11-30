/** 답변 깊이를 보여 주는 신호 막대. 모델이 지원하는 단계 수에 맞춰 채웁니다. */
const FILLED: Record<string, number> = {
  minimal: 1,
  low: 1,
  medium: 2,
  high: 3,
  xhigh: 4,
  max: 4,
};

export function DepthBars({
  level,
  options,
}: {
  level?: string;
  options?: readonly string[];
}) {
  const total = options?.length ? options.length : 4;
  const idx = options?.length ? options.indexOf(level ?? "") : -1;
  const filled =
    idx >= 0 ? idx + 1 : Math.min(total, FILLED[level ?? ""] ?? 2);
  return (
    <span className="depth-bars" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => i + 1).map((n) => (
        <i
          key={n}
          data-on={n <= filled ? "true" : undefined}
          style={{ height: `${(n / total) * 100}%` }}
        />
      ))}
    </span>
  );
}
