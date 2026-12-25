import { t } from "@/lib/i18n";
import { formatDate } from "@/lib/datetime";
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
  const label = t("버전 {number}", { number: version.number });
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
  // 같은 것은 말하지 않고, 달라진 것만 한 줄씩 적습니다. 본문이 달라진 곳은 아래 글이 보여 줍니다.
  const changes = [
    diff.titleChanged && {
      name: t("제목"),
      text: t("{before} → {after}", {
        before: version.title,
        after: currentTitle ?? "",
      }),
    },
    diff.visibilityChanged && {
      name: t("공개 범위"),
      text: t("{before} → {after}", { before: previousLabel, after: visibilityLabel }),
    },
    !diff.textChanged &&
      diff.formattingOnly && {
        name: t("본문"),
        text: t("글자는 같고 서식만 달라요"),
      },
  ].filter((item) => !!item);
  const same = !changes.length && !diff.textChanged;
  return (
    <section className="compare-view" aria-label={t("버전 비교")}>
      <div className="compare-view-head">
        <div className="compare-view-title">
          <h2>
            {t("{version}({date})과 지금 글", {
              version: label,
              // 괄호 안에 또 괄호가 생기지 않게 요일 없이 씁니다.
              date: formatDate(version.createdAt, { month: "long", day: "numeric" }),
            })}
          </h2>
          <p className="compare-view-note">
            {same
              ? t("지금 글과 같은 내용이에요.")
              : t("복원해도 지금 글은 버전으로 남고, 공개 범위는 그대로예요.")}
          </p>
        </div>
        <span className="compare-view-actions">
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
          <Button variant="outline" size="sm" disabled={busy} onClick={onRestore}>
            {t("이 버전 복원")}
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label={t("비교 닫기")} disabled={busy} onClick={onClose}>
            <Icon name="close" size={18} />
          </Button>
        </span>
      </div>
      {changes.length > 0 && (
        <dl className="compare-view-meta">
          {changes.map((change) => (
            <div key={change.name}>
              <dt>{change.name}</dt>
              <dd>{change.text}</dd>
            </div>
          ))}
        </dl>
      )}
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
                <VersionSheet tone="before" text={version.text} other={current} />
              }
              after={
                <VersionSheet tone="after" text={current} other={version.text} />
              }
            />
          </div>
          <p className="version-compare-hint">
            {t(
              "가운데 손잡이를 끌거나, 손잡이를 선택한 뒤 좌우 방향키로 5%씩 옮겨요.",
            )}
          </p>
        </div>
      )}
    </section>
  );
}
