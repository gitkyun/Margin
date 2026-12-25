import { useMemo } from "react";
import { SettingsGroup } from "@/components/settings/settings-parts";
import { t } from "@/lib/i18n";
import {
  formatBytes,
  monthlyAIUsage,
  seoulMonthKey,
  storageByKind,
  type StorageKind,
} from "@/lib/usage-meters";
import { useWorkspace } from "@/lib/workspace";
import "./usage-section.css";

/**
 * 설정 › 사용량의 이번 달 AI 요청 수(한국 시간). 막대보다 낮춘 한 줄로 보여 줘요.
 * 워크스페이스에 이미 있는 실행 기록만 세고, 없는 값은 지어내지 않아요. 미리보기이거나 요청이 없으면 그리지 않아요.
 */
export function MonthlyRunCount() {
  const { data, user, mode } = useWorkspace();
  const month = seoulMonthKey(new Date());
  const ai = useMemo(
    () => monthlyAIUsage(data.aiRuns, user.id, month),
    [data.aiRuns, user.id, month],
  );
  // 요청이 없으면 '0번 · 성공 0번 · 실패 0번'을 늘어놓지 않아요.
  if (mode === "preview" || ai.total === 0) return null;
  return (
    <p className="set-note usage-runs">
      {t(
        "이번 달 AI 요청 {total}번 · 성공 {complete}번 · 실패 {failed}번. 지금 열 수 있는 연구의 요청만 세요.",
        { total: ai.total, complete: ai.complete, failed: ai.failed },
      )}
    </p>
  );
}

const KIND_LABEL: Record<StorageKind, string> = {
  material: t("자료"),
  recording: t("녹음"),
  attachment: t("첨부 파일"),
};

/**
 * 설정 › 사용량 › 저장 공간. 플랜별 저장 한도가 아직 없으므로 '얼마 중 얼마'가 아니라
 * 쓴 용량을 종류별로 나눈 막대로 보여 줘요. 막대 전체가 지금 쓴 용량입니다.
 */
export function StorageUsage() {
  const { data, user } = useWorkspace();
  const kinds = useMemo(() => storageByKind(data, user.id), [data, user.id]);
  const bytes = kinds.reduce((sum, kind) => sum + kind.bytes, 0);
  const files = kinds.reduce((sum, kind) => sum + kind.files, 0);
  const used = kinds.filter((kind) => kind.bytes > 0);
  return (
    <SettingsGroup
      title={t("저장 공간")}
      note={t(
        "내가 소유한 연구에 올린 파일을 더했어요. 검토 요청에 붙인 PDF처럼 크기가 기록되지 않은 파일은 빠져요.",
      )}
    >
      <div className="storage-usage">
        <p className="storage-usage-head">
          <strong>
            {files
              ? t("{used} 사용", { used: formatBytes(bytes) })
              : t("올린 파일이 없어요.")}
          </strong>
          {files > 0 && (
            <span>
              {[
                used.length === 1 && KIND_LABEL[used[0].kind],
                t("파일 {count}개", { count: files }),
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          )}
        </p>
        {/* 종류가 하나면 막대가 꽉 차 '용량을 다 썼다'로 읽혀 두지 않습니다. */}
        {used.length > 1 && (
          <div className="storage-usage-bar" aria-hidden="true">
            {used.map((kind) => (
              <i
                key={kind.kind}
                data-kind={kind.kind}
                style={{ flexGrow: Math.max(kind.bytes / bytes, 0.01) }}
              />
            ))}
          </div>
        )}
        {used.length > 1 && (
          <ul className="storage-usage-kinds">
            {used.map((kind) => (
              <li key={kind.kind} data-kind={kind.kind}>
                {KIND_LABEL[kind.kind]}
                <strong>{formatBytes(kind.bytes)}</strong>
              </li>
            ))}
          </ul>
        )}
      </div>
    </SettingsGroup>
  );
}
