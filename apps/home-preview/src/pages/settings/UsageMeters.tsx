import { t } from "@/lib/i18n";
import { useMemo } from "react";
import { useWorkspace } from "@/lib/workspace";
import {
  formatBytes,
  monthlyAIUsage,
  seoulMonthKey,
  storageScale,
  storageUsage,
} from "@/lib/usage-meters";
import { UsageCard, UsageMeter } from "@/components/ui/usage-meter";
import "./account-settings.css";

/**
 * 계정 설정 › 사용량의 이번 달 AI 요청 수(한국 시간). 막대보다 낮춘 한 줄로 보여 줘요.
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
    <p className="usage-runs">
      {t(
        "이번 달 AI 요청 {total}번 · 성공 {complete}번 · 실패 {failed}번. 지금 열 수 있는 연구의 요청만 세요.",
        { total: ai.total, complete: ai.complete, failed: ai.failed },
      )}
    </p>
  );
}

/**
 * 계정 설정 › 사용량 › 저장 공간: 내가 올린 파일의 크기 합. AI 사용량과 같은 막대를 씁니다.
 * 플랜별 저장 한도는 아직 없어서 막대 끝은 500MB 단위 눈금이에요.
 */
export function StorageUsage() {
  const { data, user } = useWorkspace();
  const storage = useMemo(() => storageUsage(data, user.id), [data, user.id]);
  const scale = storageScale(storage.bytes);
  const used = formatBytes(storage.bytes);
  const max = formatBytes(scale.max);
  return (
    <section className="settings-section">
      <h2>{t("저장 공간")}</h2>
      <p>
        {t("내가 소유한 연구에 올린 자료와 녹음, 첨부 파일의 용량을 합산했어요.")}
      </p>
      <UsageCard>
        <UsageMeter
          label={t("올린 파일 {count}개", { count: storage.files })}
          value={used}
          meter={{
            fill: (storage.bytes / scale.max) * 100,
            name: t("저장 공간 사용량"),
            now: storage.bytes,
            max: scale.max,
            text: t("{used} 사용, 눈금 {max}", { used, max }),
          }}
          detail={
            storage.files === 0
              ? t("아직 올린 파일이 없어요.")
              : t("막대 끝은 {max}예요. 플랜별 저장 한도는 아직 정하지 않았어요.", {
                  max,
                })
          }
        />
      </UsageCard>
      <p className="settings-note">
        {t("검토 요청에 붙인 PDF처럼 크기가 기록되지 않은 파일은 빠져요.")}
      </p>
    </section>
  );
}
