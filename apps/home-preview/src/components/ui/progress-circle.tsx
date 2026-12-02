import "./progress-circle.css";

export type ProgressCircleProps = {
  value?: number;
  size?: 16 | 20 | 24 | 32;
  label: string;
};

export function ProgressCircle({
  value,
  size = 24,
  label,
}: ProgressCircleProps) {
  const percent =
    value !== undefined && Number.isFinite(value)
      ? Math.max(0, Math.min(100, value))
      : undefined;

  return (
    <span
      className="ds-progress-circle"
      data-size={size}
      data-indeterminate={percent === undefined || undefined}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle
          className="ds-progress-track"
          cx="12"
          cy="12"
          r="10"
          strokeWidth="2"
        />
        {percent !== 0 && (
          <circle
            className="ds-progress-value"
            cx="12"
            cy="12"
            r="10"
            strokeWidth="2"
            strokeLinecap="round"
            pathLength="100"
            strokeDasharray={
              percent === 100 ? undefined : `${percent ?? 25} 100`
            }
            transform="rotate(-90 12 12)"
          />
        )}
      </svg>
    </span>
  );
}
