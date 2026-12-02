import { dateLocale, t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icons";
import { Segments } from "@/components/experience";
import {
  VersionCompareSlider,
  VersionSheet,
} from "@/components/VersionCompareSlider";
import type { DocumentVersion } from "@/lib/domain";
import { hasDocumentSnapshotDiff, snapshotVisibility } from "@/lib/writing-draft";
import { WordDiff } from "@/pages/writing/WordDiff";

export type CompareMode = "words" | "slider";

/**
 * 비교 보기(IA v2 05 §3.7, WRT-04). 버전을 고르면 본문 자리가 이 화면으로 바뀝니다(`?compare=<버전 id>`).
 * 제목·본문 구조(서식)·공개 범위 기준을 함께 보여 주고, 되살리기는 지금 내용을 지우지 않고 새 버전으로 남깁니다.
 */
export function CompareView({
  version,
  current,
  currentTitle,
  currentContent,
  currentVisibility,
  mode,
  onMode,
  onRestore,
  onClose,
  busy,
}: {
  version: DocumentVersion;
  current: string;
  currentTitle?: string;
  currentContent?: unknown;
  currentVisibility?: "private" | "shared";
  mode: CompareMode;
  onMode: (mode: CompareMode) => void;
  onRestore: () => void;
  onClose: () => void;
  busy: boolean;
}) {
  const label = `v${version.number}`;
  const previousVisibility = snapshotVisibility(version);
  const diff = hasDocumentSnapshotDiff(
    {
      title: version.title,
      content: version.content,
      text: version.text,
      visibility: previousVisibility,
    },
    {
      title: currentTitle ?? version.title,
      content: currentContent ?? version.content,
      text: current,
      visibility: currentVisibility,
    },
  );
  const visibilityLabel =
    currentVisibility === "shared" ? t("함께 보기") : t("나만 보기");
  const previousLabel = previousVisibility === "shared" ? t("함께 보기") : t("나만 보기");
  return (
    <section className="compare-view" aria-label={t("버전 비교")}>
      <div className="compare-view-head">
        <h2>
          {t("{version}({date})와 지금", {
            version: label,
            // 괄호 안에 또 괄호가 생기지 않게 요일 없이 씁니다.
            date: new Intl.DateTimeFormat(dateLocale(), {
              month: "long",
              day: "numeric",
            }).format(new Date(version.createdAt)),
          })}
        </h2>
        <Segments
          label={t("비교 방식")}
          size="small"
          value={mode}
          onChange={(next) => onMode(next as CompareMode)}
          options={[
            { value: "words", label: t("단어 비교") },
            { value: "slider", label: t("슬라이더") },
          ]}
        />
        <span className="compare-view-actions">
          <Button variant="outline" disabled={busy} onClick={onRestore}>
            {t("이 버전 복원")}
          </Button>
          <Button variant="outline" disabled={busy} onClick={onClose}>
            <Icon name="close" size={16} />
            {t("닫기")}
          </Button>
        </span>
      </div>
      <p className="compare-view-note">
        {t(
          "지금 내용을 보존하고 {version}을 새 버전으로 복원해요. 공개 범위는 유지해요.",
          { version: label },
        )}
      </p>
      <dl className="compare-view-meta">
        <div>
          <dt>{t("제목")}</dt>
          <dd>
            {diff.titleChanged
              ? t("{before} → {after}", {
                  before: version.title,
                  after: currentTitle ?? "",
                })
              : t("같음 ({title})", { title: version.title })}
          </dd>
        </div>
        <div>
          <dt>{t("본문·서식")}</dt>
          <dd>
            {diff.textChanged
              ? t("본문이 달라요")
              : diff.formattingOnly
                ? t("서식이나 문서 구조가 달라요")
                : t("같음")}
          </dd>
        </div>
        {currentVisibility && (
          <div>
            <dt>{t("공개 범위")}</dt>
            <dd>
              {diff.visibilityChanged
                ? t("{before} → {after}", { before: previousLabel, after: visibilityLabel })
                : previousVisibility
                  ? visibilityLabel
                  : t("이전 기록 없음 · 현재 {current}", { current: visibilityLabel })}
            </dd>
          </div>
        )}
      </dl>
      {mode === "words" ? (
        <WordDiff before={version.text} after={current} />
      ) : (
        <div>
          <div className="version-compare-scroll">
            <VersionCompareSlider
              label={t("{before} · {after} 비교", {
                before: label,
                after: t("지금"),
              })}
              sideLabels={{
                before: t("이전 버전 · {label}", { label }),
                after: t("현재 버전"),
              }}
              before={
                <VersionSheet tone="before" label={label} text={version.text} />
              }
              after={
                <VersionSheet tone="after" label={t("지금")} text={current} />
              }
            />
          </div>
          <p className="version-compare-hint">
            {t(
              "가운데 손잡이를 끌거나, 손잡이에 포커스를 두고 좌우 방향키로 5%씩 옮겨요.",
            )}
          </p>
        </div>
      )}
    </section>
  );
}
