import { AssistantMascot } from "@/components/brand/Brand";
import { useState } from "react";
import { VersionCompareSlider } from "@/components/VersionCompareSlider";
import { Icon } from "@/components/icons";
import { SegmentedControl } from "@/components/ui/segmented";
import { t } from "@/lib/i18n";
import { useMediaQuery } from "@/lib/use-media-query";
import "./marketing-effects.css";

export { StartGlow } from "@/components/StartGlow";

export function AssistantGlyph({ className = "" }: { className?: string }) {
  return <AssistantMascot state="ready" size={44} className={className} />;
}

/** 소개 페이지 글쓰기 카드의 버전 비교. 글쓰기 화면과 같은 VersionCompareSlider를 씁니다. */
export function ComparePreview({
  before = t(
    "선행연구를 조금 더 보완하면 좋겠습니다. 비교 기준을 명확히 하고, 다음 미팅에 설명해 주세요.",
  ),
  after = t(
    "비교 기준을 연구 목적 · 자료 수집 방식 · 분석 관점으로 나눕니다.\n선행연구 5편을 같은 기준으로 비교합니다.\n선택한 기준과 이유를 다음 미팅에서 설명합니다.",
  ),
  className = "",
  beforeLabel = t("이전 버전"),
  afterLabel = t("수정 버전"),
  beforeTitle = t("핵심만 적었던 문장"),
  afterTitle = t("비교 기준을 구체적으로"),
}: {
  before?: string;
  after?: string;
  className?: string;
  beforeLabel?: string;
  afterLabel?: string;
  beforeTitle?: string;
  afterTitle?: string;
}) {
  const compact = useMediaQuery("(max-width: 767px)");
  const [version, setVersion] = useState("before");
  const original = (
    <div className="rms-compare-sheet rms-compare-before">
      <span>{beforeLabel}</span>
      <h4>{beforeTitle}</h4>
      <p>{before}</p>
      <span className="rms-compare-pencil" aria-hidden="true">
        <Icon name="edit" size={20} />
      </span>
    </div>
  );
  const revised = (
    <div className="rms-compare-sheet rms-compare-after">
      <span>{afterLabel}</span>
      <h4>{afterTitle}</h4>
      <ol>
        {after.split("\n").map((line, i) => (
          <li key={`${i}-${line}`}>{line}</li>
        ))}
      </ol>
    </div>
  );
  return (
    <div className={`rms-compare-preview ${className}`}>
      {compact ? (
        <div className="rms-compare-compact">
          <SegmentedControl
            fill
            label={t("이전 버전과 수정 버전 비교")}
            value={version}
            onValueChange={setVersion}
            options={[
              { value: "before", label: t("이전 버전") },
              { value: "after", label: t("수정 버전") },
            ]}
          />
          <div className="rms-compare-document" aria-live="polite">
            <div hidden={version !== "before"}>{original}</div>
            <div hidden={version !== "after"}>{revised}</div>
          </div>
        </div>
      ) : (
        <>
          <VersionCompareSlider
            className="rms-compare-stage"
            defaultPosition={48}
            before={original}
            after={revised}
          />
          <p className="rms-compare-hint">
            {t("가운데 화살표를 좌우로 움직여 비교하세요.")}
          </p>
        </>
      )}
    </div>
  );
}
