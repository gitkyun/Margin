import { t } from "@/lib/i18n";
import "./ready-bar.css";

/** 미팅에 가져갈 것 가운데 몇 개를 준비했는지. 홈의 다음 미팅 카드와 미팅의 준비 탭이 같은 막대를 씁니다. */
export function ReadyBar({ ready, total }: { ready: number; total: number }) {
  return (
    <span className="ready-bar">
      <span
        className="ready-bar-track"
        role="progressbar"
        aria-label={t("준비한 것")}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={ready}
      >
        <span style={{ width: `${(ready / total) * 100}%` }} />
      </span>
      {t("{done} / {total} 준비함", { done: ready, total })}
    </span>
  );
}
