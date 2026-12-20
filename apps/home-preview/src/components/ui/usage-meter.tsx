import { ProgressIndicator } from "@montage-ui/core";
import type { ReactNode } from "react";
import "./usage-meter.css";

export type UsageMeterTone = "normal" | "caution" | "full";

const toneFill: Record<UsageMeterTone, string> = {
  normal: "var(--brand)",
  caution: "var(--warning)",
  full: "var(--danger)",
};

/** 사용량 막대를 담는 묶음 카드. 막대 사이에는 가는 선 하나가 들어가요. */
export function UsageCard({
  children,
  hidden,
}: {
  children: ReactNode;
  /** 값을 모를 때 자리만 보여 주는 카드는 읽어 주지 않아요. */
  hidden?: boolean;
}) {
  return (
    <div className="ds-usage-card" aria-hidden={hidden || undefined}>
      {children}
    </div>
  );
}

/**
 * 사용량 막대 한 줄(D-PRD-29): 왼쪽 이름, 오른쪽 값, 8px 둥근 막대(Montage ProgressIndicator), 아래 보조 줄과 주의 문장.
 * 색은 막대 채움과 주의 문장에만 씁니다(평소 브랜드 · 주의 cautionary · 다 씀 negative).
 * `meter`가 없으면 값을 모르는 상태라 빈 막대만 그리고 접근성 트리에는 막대를 넣지 않아요(가짜 0%를 만들지 않음).
 */
export function UsageMeter({
  label,
  value,
  meter,
  tone = "normal",
  detail,
  hint,
}: {
  label: ReactNode;
  value: ReactNode;
  meter?: {
    /** 막대 채움(%). 0~100 밖은 잘라서 그려요. */
    fill: number;
    /** 읽어 주는 이름 */
    name: string;
    now: number;
    max: number;
    /** 읽어 주는 값 글자 */
    text: string;
  };
  tone?: UsageMeterTone;
  detail?: ReactNode;
  hint?: ReactNode;
}) {
  const fill = meter ? Math.min(100, Math.max(0, meter.fill)) : 0;
  return (
    <div className="ds-usage-meter" data-tone={tone}>
      <div className="ds-usage-meter-head">
        <span className="ds-usage-meter-label">{label}</span>
        <span className="ds-usage-meter-value">{value}</span>
      </div>
      <div className="ds-usage-meter-track">
        {meter && (
          <ProgressIndicator
            // 0보다 크면 아주 작아도 둥근 끝이 보이게 조금은 채웁니다(읽어 주는 값은 그대로).
            percent={fill > 0 ? Math.max(fill, 1.5) : 0}
            role="meter"
            aria-label={meter.name}
            aria-valuemin={0}
            aria-valuemax={meter.max}
            aria-valuenow={Math.min(meter.now, meter.max)}
            aria-valuetext={meter.text}
            sx={{
              height: "100%",
              borderRadius: "inherit",
              backgroundColor: "transparent",
              "&::after": {
                borderRadius: "inherit",
                backgroundColor: toneFill[tone],
                "@media (prefers-reduced-motion: reduce)": { transition: "none" },
              },
            }}
          />
        )}
      </div>
      {detail && <p className="ds-usage-meter-detail">{detail}</p>}
      {hint && <p className="ds-usage-meter-hint">{hint}</p>}
    </div>
  );
}
