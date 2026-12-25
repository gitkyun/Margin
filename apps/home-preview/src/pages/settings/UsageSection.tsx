import { PlanRows } from "@/components/SubscriptionPlans";
import { SettingsGroup, SettingsRow } from "@/components/settings/settings-parts";
import { Button } from "@/components/ui/button";
import { Disclosure } from "@/components/ui/disclosure";
import { UsageCard, UsageMeter } from "@/components/ui/usage-meter";
import {
  monthUsage,
  recordShareText,
  shareOfMonth,
  usageBlocked,
  usagePercentText,
  usageResetText,
  useAIUsage,
  weekUsage,
  WEEKS_PER_MONTH_GUIDE,
  type AICredits,
  type UsageReading,
} from "@/lib/ai-usage";
import { formatDateTime } from "@/lib/datetime";
import { t } from "@/lib/i18n";
import { useWorkspace } from "@/lib/workspace";
import { MonthlyRunCount, StorageUsage } from "./UsageMeters";

/** 설정 › 사용량. AI 사용량 → 저장 공간 → 플랜 순서입니다. */
export function UsageSection() {
  return (
    <>
      <UsageDetails />
      <StorageUsage />
      <PlanRows />
    </>
  );
}

/** 막대 아래 보조 줄: 초기화 시각과, 진행 중인 요청이 있으면 끝나면 반영된다는 안내(막대는 정산한 값만). */
function detailOf(reading: UsageReading) {
  return [
    usageResetText(reading.resetsAt),
    reading.pending ? t("진행 중인 요청은 끝나면 반영돼요") : undefined,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** 막대 하나에 넘길 값. 읽어 주는 값은 실제 비율이고, 막대 채움만 100에서 멈춰요. */
function meterOf(name: string, reading: UsageReading) {
  const text = t("{percent} 사용", { percent: usagePercentText(reading.percent) });
  return {
    value: text,
    meter: {
      fill: reading.percent,
      name,
      now: Math.round(reading.percent * 10) / 10,
      max: 100,
      text,
    },
  };
}

function MonthBar({ credits, reading }: { credits: AICredits; reading: UsageReading }) {
  // 월 한도를 다 썼어도 추가로 받은 사용량으로 계속 쓰는 중이면 막힌 것이 아니라 주의(진한 글자)로 둡니다.
  const extra = reading.tone === "full" && credits.balance > 0;
  // 정산 기준으로는 남았어도 진행 중인 요청이 남은 한도를 잡고 있어 지금은 보낼 수 없을 때(잔액 기준).
  const held = reading.tone !== "full" && usageBlocked(credits);
  return (
    <UsageMeter
      label={t("이번 달")}
      {...meterOf(t("이번 달 AI 사용량"), reading)}
      tone={extra || held ? "caution" : reading.tone}
      detail={detailOf(reading)}
      hint={
        reading.tone === "full"
          ? extra
            ? t("이번 달 한도를 다 써서 추가로 받은 사용량을 쓰고 있어요.")
            : t("이번 달 한도를 다 썼어요. 초기화되면 다시 쓸 수 있어요.")
          : held
            ? t("남은 한도가 진행 중인 요청에 잡혀 있어요. 요청이 정리되면 다시 쓸 수 있어요.")
            : reading.tone === "caution"
              ? t("한도에 가까워요. 답변 깊이를 낮추면 사용량이 줄어요.")
              : undefined
      }
    />
  );
}

function WeekBar({
  reading,
  monthFull,
}: {
  reading: UsageReading;
  /** 이번 달 한도를 다 썼으면 '이번 달 한도 안에서는 계속 쓸 수 있어요'를 붙이지 않아요(월 안내와 어긋남). */
  monthFull: boolean;
}) {
  // 주간 기준은 안내라 넘어도 막히지 않아요. 100%를 넘어도 '다 씀'이 아니라 주의로 둡니다.
  const tone = reading.tone === "normal" ? "normal" : "caution";
  return (
    <UsageMeter
      label={t("이번 주")}
      {...meterOf(t("이번 주 AI 사용량(주간 기준 대비)"), reading)}
      tone={tone}
      detail={detailOf(reading)}
      hint={
        reading.tone === "full"
          ? monthFull
            ? t("이번 주 기준을 넘었어요.")
            : t("이번 주 기준을 넘었어요. 이번 달 한도 안에서는 계속 쓸 수 있어요.")
          : reading.tone === "caution"
            ? t("이번 주 기준에 가까워요.")
            : undefined
      }
    />
  );
}

/** 값을 모를 때(미리보기·불러오는 중·오류): 같은 자리에 빈 막대와 '—'만 둡니다. */
function EmptyBars() {
  return (
    <UsageCard hidden>
      <UsageMeter label={t("이번 주")} value="—" />
      <UsageMeter label={t("이번 달")} value="—" />
    </UsageCard>
  );
}

const kindLabel = (kind: string) =>
  kind === "grant" || kind === "monthly_grant"
    ? t("추가 사용량 받음")
    : kind === "refund"
      ? t("차감 안 함")
      : ["usage", "charge", "debit", "settle", "settlement"].includes(kind)
        ? t("AI 사용")
        : t("조정");

function History({ credits }: { credits: AICredits }) {
  const rows = [...credits.ledger].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
  return (
    <Disclosure className="usage-history" summary={t("사용 기록")}>
      {rows.length ? (
        rows.map((entry) => {
          const share = shareOfMonth(entry.amount, credits.allowance);
          return (
            <SettingsRow
              key={entry.id}
              label={kindLabel(entry.kind)}
              hint={[formatDateTime(entry.createdAt) || "—", entry.model]
                .filter(Boolean)
                .join(" · ")}
            >
              {share === undefined
                ? "—"
                : `${entry.amount > 0 ? "+" : ""}${recordShareText(share)}`}
            </SettingsRow>
          );
        })
      ) : (
        <p className="set-note">{t("아직 사용 기록이 없어요.")}</p>
      )}
      {rows.length > 0 && (
        <p className="set-note">
          {t("월 한도에서 차지한 비율이에요. 최근 50건까지 보이고, 진행 중인 요청은 끝난 뒤에 기록돼요.")}
        </p>
      )}
    </Disclosure>
  );
}

/** 주간 기준과 추가로 받은 사용량 안내. 있을 때만 한 줄로 둡니다. */
function usageNotes(credits: AICredits, weekly: boolean, monthFull: boolean) {
  const grant = credits.grant
    ? (shareOfMonth(credits.grant, credits.allowance) ?? 0)
    : 0;
  return [
    weekly &&
      t("주간 막대는 월 한도를 {weeks}주로 나눈 기준이에요. 실제 제한은 월 한도예요.", {
        weeks: WEEKS_PER_MONTH_GUIDE,
      }),
    grant > 0 &&
      (monthFull
        ? t("추가로 받은 사용량이 월 한도의 {share}만큼 있어요.", {
            share: recordShareText(grant),
          })
        : t(
            "추가로 받은 사용량이 월 한도의 {share}만큼 있어요. 이번 달 한도를 다 쓰면 이어서 써요.",
            { share: recordShareText(grant) },
          )),
  ].filter(Boolean);
}

/**
 * 설정 › 사용량 › AI 사용량(D-PRD-29). 크레딧 숫자 대신 한도 대비 %로 보여 줍니다.
 * 이번 달 = 서버의 월 기본분 정산 ÷ 월 한도. 이번 주 = 서버의 이번 주 사용량 ÷ (월 한도 ÷ 4)이고
 * 안내용 기준이에요. 실제 제한은 월 한도입니다. 값이 없으면 지어내지 않고 빈 막대와 안내만 둡니다.
 */
export function UsageDetails() {
  const { mode } = useWorkspace();
  const usage = useAIUsage();
  const credits = usage.isError ? undefined : usage.data?.credits;
  const month = credits ? monthUsage(credits) : undefined;
  const week = credits ? weekUsage(credits) : undefined;
  const monthFull = month?.tone === "full";
  const notes = credits && month ? usageNotes(credits, !!week, monthFull) : [];
  return (
    <SettingsGroup title={t("AI 사용량")}>
      {credits && month ? (
        <>
          <UsageCard>
            {week && <WeekBar reading={week} monthFull={monthFull} />}
            <MonthBar credits={credits} reading={month} />
          </UsageCard>
          {notes.length > 0 && <p className="set-note">{notes.join(" ")}</p>}
          <MonthlyRunCount />
          <History credits={credits} />
        </>
      ) : (
        <>
          <EmptyBars />
          {mode === "preview" ? (
            <p className="set-note">
              {t("미리보기에서는 AI를 실행할 수 없어 사용량을 세지 않아요.")}
            </p>
          ) : usage.isError ? (
            <div className="set-note" role="alert">
              {t("사용량을 불러오지 못했어요.")}{" "}
              <Button variant="link" onClick={() => usage.refetch()}>
                {t("다시 불러오기")}
              </Button>
            </div>
          ) : usage.isPending ? (
            <p className="set-note" role="status">
              {t("사용량을 불러오는 중")}
            </p>
          ) : credits && credits.allowance <= 0 ? (
            <p className="set-note">{t("이번 달 AI 한도가 없어요.")}</p>
          ) : (
            <p className="set-note">{t("서버에서 사용량을 아직 받지 못했어요.")}</p>
          )}
        </>
      )}
    </SettingsGroup>
  );
}
