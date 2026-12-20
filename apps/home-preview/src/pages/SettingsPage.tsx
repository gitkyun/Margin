import { LanguageSwitch } from "@/components/LanguageSwitch";
import { t, tc } from "@/lib/i18n";
import { DateField } from "@/components/ui/date-field";
import { submissionDateProblem, todayKey } from "@/lib/roadmap-plan";
import { MIN_PASSWORD_LENGTH, PASSWORD_HELP } from "../lib/password-policy";
import { PasswordStrength } from "@/components/PasswordStrength";
import { Textarea } from "@/components/ui/textarea";
import { FormField, Input } from "@/components/ui/input";
import { useEffect, useId, useRef, useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { toast } from "sonner";
import { moveResearchToTrash } from "@/lib/research-card-actions";
import { Icon } from "@/components/icons";
import { useWorkspace } from "@/lib/workspace";
import { useNavigationGuard } from "@/lib/navigation-guard";
import { assertConnected, friendlyError } from "@/lib/supabase";
import { changeAccountPassword } from "@/lib/password-change";
import { AIModelSelector } from "@/components/ai/AIModelSelector";
import { useExperience } from "@/lib/experience";
import { part } from "@/parts/store";
import { useAICapabilities, resolveAISelection } from "@/lib/ai-capabilities";
import { ThemeSwitch } from "./AuthPages";
import { HourStyleSwitch } from "@/components/HourStyleSwitch";
import { SubscriptionPlans } from "@/components/SubscriptionPlans";
import { Button } from "@/components/ui/button";
import { UsageCard, UsageMeter } from "@/components/ui/usage-meter";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeadCell,
  TableRow,
} from "@montage-ui/core";
import { Disclosure } from "@/components/ui/disclosure";
import { formatDateTime } from "@/lib/datetime";
import {
  monthUsage,
  recordShareText,
  shareOfMonth,
  usagePercentText,
  usageResetText,
  useAIUsage,
  weekUsage,
  WEEKS_PER_MONTH_GUIDE,
  type AICredits,
  type UsageReading,
  usageBlocked,
} from "@/lib/ai-usage";
import { useConfirm } from "@/components/ConfirmDialog";
import { AdvisorSettings } from "./settings/AdvisorSettings";
import { ProjectInvites } from "./settings/ProjectInvites";
import { ResearchProfileFields } from "./settings/ResearchProfileFields";
import { usePreferences } from "./settings/use-preferences";
import { AgentSettings } from "./settings/AgentSettings";
import { MajiniSetting } from "./settings/MajiniSetting";
import { readAgentProfile } from "@/lib/research-agent";
import { SoundSetting } from "./settings/SoundSetting";
import { PanelSideSetting } from "./settings/PanelSideSetting";
import { MonthlyRunCount, StorageUsage } from "./settings/UsageMeters";
import "./settings/account-settings.css";
import "./settings/display-settings.css";
import {
  NO_CITATION_STYLE,
  addKeyword,
  readCitationStyle,
  readKeywords,
  sameKeywords,
} from "@/lib/research-profile";
import {
  PURPOSE_MAX,
  planExcerpt,
  parseQuestions,
  questionsText,
} from "@/lib/research-direction";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Switch } from "@montage-ui/core";
import {
  DisabledReason,
  PageHeader,
  StatusBadge,
  useDisabledReason,
} from "@/components/common";
/** 좁은 화면에서 설정 메뉴가 가로로 넘칠 때, 지금 항목이 가려져 있으면 보이는 곳으로 옮깁니다. */
function showCurrentItem(item: HTMLButtonElement | null) {
  const nav = item?.parentElement;
  if (!item || !nav) return;
  const box = nav.getBoundingClientRect();
  const own = item.getBoundingClientRect();
  // 페이지 세로 위치는 건드리지 않고 메뉴 줄만 가로로 옮겨요.
  if (own.right > box.right) nav.scrollLeft += own.right - box.right;
  else if (own.left < box.left) nav.scrollLeft -= box.left - own.left;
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
    <Disclosure summary={t("사용 기록")}>
      {rows.length ? (
        <Table>
          <TableHead>
            <TableRow>
              <TableHeadCell scope="col">{t("구분")}</TableHeadCell>
              <TableHeadCell scope="col" align="right">
                {t("월 한도 대비")}
              </TableHeadCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((entry) => {
              const share = shareOfMonth(entry.amount, credits.allowance);
              return (
                <TableRow key={entry.id}>
                  <TableCell>
                    <strong>{kindLabel(entry.kind)}</strong>
                    <div>
                      <small>
                        {formatDateTime(entry.createdAt) || "—"}
                        {entry.model ? ` · ${entry.model}` : ""}
                      </small>
                    </div>
                  </TableCell>
                  <TableCell
                    align="right"
                    sx={{ whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}
                  >
                    <strong>
                      {share === undefined
                        ? "—"
                        : `${entry.amount > 0 ? "+" : ""}${recordShareText(share)}`}
                    </strong>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      ) : (
        <p className="settings-note">{t("아직 사용 기록이 없어요.")}</p>
      )}
      <p className="settings-note">
        {t("최근 50건까지 보여요. 진행 중인 요청은 끝난 뒤에 기록돼요.")}
      </p>
    </Disclosure>
  );
}

/**
 * 계정 설정 › 사용량 › AI 사용량(D-PRD-29). 크레딧 숫자 대신 한도 대비 %로 보여 줍니다.
 * 이번 달 = 서버의 (월 기본분 정산 + 월 기본분 예약) ÷ 월 한도. 이번 주 = 서버의 이번 주 사용량 ÷ (월 한도 ÷ 4)이고
 * 안내용 기준이에요. 실제 제한은 월 한도입니다. 값이 없으면 지어내지 않고 빈 막대와 안내만 둡니다.
 */
export function UsageDetails() {
  const { mode } = useWorkspace();
  const usage = useAIUsage();
  const credits = usage.isError ? undefined : usage.data?.credits;
  const month = credits ? monthUsage(credits) : undefined;
  const week = credits ? weekUsage(credits) : undefined;
  const grant =
    credits && credits.grant ? shareOfMonth(credits.grant, credits.allowance) : undefined;
  return (
    <section className="settings-section">
      <h2>{t("AI 사용량")}</h2>
      <p>
        {t("연구 도우미와 AI 기능은 실제로 처리한 양만큼 한도를 써요.")}
      </p>
      {credits && month ? (
        <>
          <UsageCard>
            {week && <WeekBar reading={week} monthFull={month.tone === "full"} />}
            <MonthBar credits={credits} reading={month} />
          </UsageCard>
          {(week || (grant !== undefined && grant > 0)) && (
            <p className="settings-note">
              {week &&
                t(
                  "주간 막대는 월 한도를 {weeks}주로 나눈 기준이에요. 실제 제한은 월 한도예요.",
                  { weeks: WEEKS_PER_MONTH_GUIDE },
                )}
              {week && grant !== undefined && grant > 0 && " "}
              {grant !== undefined &&
                grant > 0 &&
                (month.tone === "full"
                  ? t("추가로 받은 사용량이 월 한도의 {share}만큼 있어요.", {
                      share: recordShareText(grant),
                    })
                  : t(
                      "추가로 받은 사용량이 월 한도의 {share}만큼 있어요. 이번 달 한도를 다 쓰면 이어서 써요.",
                      { share: recordShareText(grant) },
                    ))}
            </p>
          )}
          <MonthlyRunCount />
          <History credits={credits} />
        </>
      ) : (
        <>
          <EmptyBars />
          {mode === "preview" ? (
            <p className="inline-notice">
              {t("미리보기에서는 AI를 실행할 수 없어 사용량을 세지 않아요.")}
            </p>
          ) : usage.isError ? (
            <div className="inline-notice" role="alert">
              {t("사용량을 불러오지 못했어요.")}{" "}
              <Button variant="link" onClick={() => usage.refetch()}>
                {t("다시 불러오기")}
              </Button>
            </div>
          ) : usage.isPending ? (
            <p className="inline-notice" role="status">
              {t("사용량을 불러오는 중")}
            </p>
          ) : credits && credits.allowance <= 0 ? (
            <p className="inline-notice">{t("이번 달 AI 한도가 없어요.")}</p>
          ) : (
            <p className="inline-notice">
              {t("서버에서 사용량을 아직 받지 못했어요.")}
            </p>
          )}
        </>
      )}
    </section>
  );
}
/** 설정 창(IA v2 07 §1) 안에 넣을 때 쓰는 값. 넣으면 제목·왼쪽 탭을 그리지 않고 구획은 밖에서 받습니다. */
export interface EmbeddedSettingsProps {
  embedded?: boolean;
  /** 지금 화면의 `tab=` 값과 같은 이름 */
  section?: string;
}
export function AccountPage({ embedded, section }: EmbeddedSettingsProps = {}) {
  const { user, mode } = useWorkspace();
  const [params, setParams] = useSearchParams();
  const tab = (embedded ? section : params.get("tab")) ?? "profile";
  const [name, setName] = useState(user.name),
    [busy, setBusy] = useState(false);
  useEffect(() => setName(user.name), [user.name]);
  const guard = useNavigationGuard({
    dirty: tab === "profile" && name.trim() !== user.name,
    busy,
    label: t("표시 이름"),
  });
  // 빈 이름은 required가 막으므로 바뀐 것이 없을 때만 이유를 보여요.
  const nameReason = useDisabledReason(
    !busy && name.trim() === user.name && t("바뀐 내용이 없어요."),
  );
  return (
    <div className={`settings-page ${embedded ? "settings-embedded" : ""}`}>
      {!embedded && <PageHeader title={t("계정 설정")} />}
      <div className="settings-layout">
        <nav aria-label={t("계정 설정 항목")} hidden={embedded}>
          {[
            ["profile", "user", t("프로필")],
            ["appearance", "sun", t("화면 설정")],
            ["notifications", "bell", t("알림")],
            ["ai", "sparkles", t("AI 기본 설정")],
            ["usage", "chart", t("사용량")],
          ].map(([id, icon, label]) => (
            <button
              key={id}
              aria-current={tab === id ? "page" : undefined}
              ref={tab === id ? showCurrentItem : undefined}
              onClick={() => setParams({ tab: id })}
            >
              <Icon name={icon} size={18} />
              {label}
            </button>
          ))}
        </nav>
        <div className="settings-body">
          {tab === "usage" ? (
            <>
              <UsageDetails />
              <StorageUsage />
              <PlanComparison />
            </>
          ) : tab === "notifications" ? (
            <PreferenceSettings kind="notifications" />
          ) : tab === "ai" ? (
            <PreferenceSettings kind="ai" />
          ) : tab === "appearance" ? (
            <section className="display-settings">
              <h2>{t("화면 설정")}</h2>
              <div className="display-layout">
                <ThemeSwitch compact />
                <PanelSideSetting />
              </div>
              <section className="display-row">
                <div>
                  <h3>{t("언어")}</h3>
                  <p>{t("언어를 바꾸면 화면을 새로고침해요. 기록과 답장은 그대로예요.")}</p>
                </div>
                <LanguageSwitch />
              </section>
              <HourStyleSwitch />
              <SoundSetting />
              <p className="display-storage">
                {mode === "preview"
                  ? t("미리보기 설정은 이 브라우저에만 저장돼요. 사이드 창 위치는 저장되지 않아요.")
                  : t("사이드 창 위치는 계정에, 나머지 설정은 이 브라우저에 저장돼요.")}
              </p>
            </section>
          ) : (
            <section className="settings-section">
              <div className="profile-heading">
                <span className="avatar profile-avatar">
                  {user.name.slice(0, 1)}
                </span>
                <div>
                  <div className="profile-heading-title">
                    <h2>{t("내 프로필")}</h2>
                    <StatusBadge tone={mode === "preview" ? "neutral" : "active"}>
                      {mode === "preview" ? t("미리보기") : t("연결됨")}
                    </StatusBadge>
                  </div>
                  <p>{user.email}</p>
                </div>
              </div>
              <form
                noValidate
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (busy || !name.trim()) return;
                  setBusy(true);
                  try {
                    if (mode === "preview") {
                      toast.info(t("미리보기에서는 이름을 저장할 수 없어요."));
                      return;
                    }
                    const { error } = await assertConnected().auth.updateUser({
                      data: { name: name.trim() },
                    });
                    if (error) throw error;
                    guard.clear();
                    toast.success(t("표시 이름을 저장했어요."));
                  } catch (e) {
                    toast.error(friendlyError(e));
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                <FormField label={t("표시 이름")}>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={40}
                    required
                  />
                </FormField>
                <FormField
                  label={t("로그인 이메일")}
                  hint={t("로그인 이메일은 여기서 바꿀 수 없어요.")}
                >
                  <Input value={user.email} readOnly />
                </FormField>
                <div className="settings-form-actions">
                  <Button
                    variant="outline"
                    type="button"
                    disabled={busy}
                    onClick={() => setName(user.name)}
                  >
                    {t("취소")}
                  </Button>
                  <Button
                    type="submit"
                    disabled={busy || name.trim() === user.name}
                    aria-describedby={nameReason.describedBy}
                  >
                    {busy ? t("저장 중") : t("저장")}
                  </Button>
                </div>
                {nameReason.node}
              </form>
              <PasswordSettings />
              <div className="settings-security">
                <Icon name="lock" size={21} />
                <p>
                  {t(
                    "이름을 바꿔도 연구 소유권과 교수 검토 권한은 그대로예요.",
                  )}
                </p>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
export function PlanComparison() {
  return <SubscriptionPlans />;
}
function PreferenceSettings({ kind }: { kind: "notifications" | "ai" }) {
  const { mode } = useWorkspace(),
    caps = useAICapabilities(),
    preferences = usePreferences(),
    { prefs, setPrefs, persist, busy, error, setError } = preferences;
  const selection = resolveAISelection(
    caps.isError ? [] : caps.data?.models,
    prefs,
  );
  return (
    <>
      {kind === "ai" && (
        <MajiniSetting
          preferences={preferences}
          name={readAgentProfile(prefs).name}
        />
      )}
      <section className="settings-section">
        <h2>{kind === "ai" ? t("AI 기본 설정") : t("알림 설정")}</h2>
        <p>
          {kind === "ai"
            ? t(
                "내가 볼 수 있는 이 연구 기록을 바탕으로 답해요. 선택하지 않은 AI 제안과 개인 대화는 다른 사람이나 후속 요청에 보내지 않아요. 기본값을 바꿔도 AI가 자동으로 실행되지 않아요.",
              )
            : t(
                "알림은 마진 화면에서만 받아요. 설정은 바로 저장돼요.",
              )}
        </p>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (kind === "ai" && !selection.model) {
              setError(t("모델 목록을 불러온 뒤 다시 저장해 주세요."));
              return;
            }
            const preferences =
              kind === "ai"
                ? {
                    ...prefs,
                    model: selection.model!,
                    thinking: selection.thinking ?? "",
                  }
                : prefs;
            if (await persist(preferences))
              toast.success(t("설정을 저장했어요."));
          }}
        >
          {kind === "ai" ? (
            <>
              <div className="field">
                <span>{t("기본 모델")}</span>
                <AIModelSelector
                  placement="bottom"
                  models={caps.data?.models ?? []}
                  model={selection.model}
                  thinking={selection.thinking}
                  disabled={busy || mode === "preview"}
                  loading={mode === "connected" && caps.isPending}
                  failed={caps.isError}
                  onChange={(next) => setPrefs({ ...prefs, ...next })}
                />
              </div>
              {mode === "preview" && (
                <p className="inline-notice">
                  {t(
                    "미리보기에서는 서버에 연결되지 않아 모델을 불러오거나 저장할 수 없어요.",
                  )}
                </p>
              )}
              {caps.isError && (
                <div className="inline-notice" role="alert">
                  <span>
                    {caps.error instanceof Error && caps.error.message
                      ? caps.error.message
                      : t("AI 모델 정보를 불러오지 못했어요.")}
                  </span>{" "}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void caps.refetch()}
                  >
                    {t("모델 다시 불러오기")}
                  </Button>
                </div>
              )}
            </>
          ) : (
            <div className="preferences-list">
              {[
                ["review", t("검토 요청과 답변, 댓글")],
                ["assignment", t("할 일 변경")],
                ["schedule", t("미팅 일정과 조율")],
                ["collaboration", t("공동연구 변경")],
              ].map(([id, label]) => (
                <label key={id}>
                  <span>{label}</span>
                  <Switch
                    data-glass-control="switch"
                    checked={prefs[id] !== false}
                    disabled={busy}
                    onCheckedChange={async (next) => {
                      const before = prefs;
                      const updated = { ...prefs, [id]: next };
                      setPrefs(updated);
                      // 저장에 실패하면 스위치를 원래 자리로 돌려요.
                      if (await persist(updated)) {
                        toast.success(t("설정을 저장했어요."));
                      } else {
                        setPrefs(before);
                      }
                    }}
                  />
                </label>
              ))}
            </div>
          )}
          {error && (
            <p className="rms-error" role="alert">
              {error}
            </p>
          )}
          {kind === "ai" && (
            <div className="bottom-actions">
              <Button type="submit" disabled={busy}>
                {busy ? t("저장 중") : t("저장")}
              </Button>
            </div>
          )}
        </form>
      </section>
      {kind === "ai" && <AgentSettings preferences={preferences} />}
    </>
  );
}
export function ResearchSettingsPage({
  embedded,
  section,
  researchIdOverride,
}: EmbeddedSettingsProps & { researchIdOverride?: string } = {}) {
  const params0 = useParams(),
    researchId = researchIdOverride ?? params0.researchId ?? "",
    navigate = useNavigate(),
    w = useExperience(),
    { data, user, saveResearch } = w,
    [params, setParams] = useSearchParams(),
    tab = (embedded ? section : params.get("tab")) ?? "basic",
    research = data.researches.find((r) => r.id === researchId);
  const [name, setName] = useState(research?.name ?? ""),
    [description, setDescription] = useState(research?.description ?? ""),
    [purpose, setPurpose] = useState(research?.purpose ?? ""),
    [questions, setQuestions] = useState(questionsText(research?.questions)),
    [submission, setSubmission] = useState(research?.submissionDate ?? ""),
    [keywords, setKeywords] = useState(() => readKeywords(research?.keywords)),
    [keywordDraft, setKeywordDraft] = useState(""),
    [citation, setCitation] = useState(
      research?.citationStyle ?? NO_CITATION_STYLE,
    ),
    [email, setEmail] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [confirmAction, setConfirmAction] = useState<
      "archive" | "trash" | "restore" | null
    >(null);
  const base = useRef(research);
  const dense = part("settings") === 3;
  const [confirmDialog, confirm] = useConfirm();
  // 이름을 비우면 저장 버튼만 꺼지지 않고 이유를 칸 아래에 알려 줍니다(QA F-005).
  const nameBlank = !name.trim();
  // 꺼진 버튼의 이유 한 줄(감사 B2). 조건은 research를 확인한 뒤에 정합니다.
  const unchangedReasonId = useId(),
    inviteReasonId = useId(),
    ownerReasonId = useId();
  useEffect(() => {
    base.current = research;
    setName(research?.name ?? "");
    setDescription(research?.description ?? "");
    setPurpose(research?.purpose ?? "");
    setQuestions(questionsText(research?.questions));
    setSubmission(research?.submissionDate ?? "");
    setKeywords(readKeywords(research?.keywords));
    setKeywordDraft("");
    setCitation(research?.citationStyle ?? NO_CITATION_STYLE);
  }, [researchId]);
  // 칩이 되기 전 입력도 형식이 맞으면 함께 저장해요(온보딩 지도교수 칸과 같은 방식).
  const keywordList = addKeyword(keywords, keywordDraft);
  const dirty =
      !!research &&
      (name !== research.name ||
        description !== research.description ||
        purpose !== (research.purpose ?? "") ||
        questions !== questionsText(research.questions) ||
        submission !== (research.submissionDate ?? "") ||
        !sameKeywords(keywordList, readKeywords(research.keywords)) ||
        citation !== (research.citationStyle ?? NO_CITATION_STYLE)),
    guard = useNavigationGuard({ dirty, busy, label: t("연구 기본 정보") }),
    // 이미 저장된 날짜가 지났어도 그대로 두면 막지 않아요(바꿀 때만 검사).
    submissionProblem =
      !!submission &&
      submission !== (research?.submissionDate ?? "") &&
      !!submissionDateProblem(todayKey(), submission);
  if (!research)
    return (
      <p>
        {t("이 연구를 열 수 없어요.")}{" "}
        <Link to="/r">{t("내 연구로 돌아가기")}</Link>
      </p>
    );
  const owner = research.ownerId === user.id,
    members = data.members.filter((m) => m.researchId === researchId);
  // 빈 이름은 칸 아래 오류가 알려 주므로 바뀐 것이 없을 때만 보여요.
  const unchangedReason =
      !busy && !nameBlank && !dirty && t("바뀐 내용이 없어요."),
    inviteReason =
      !busy && !email.trim() && t("이메일을 입력하면 초대할 수 있어요."),
    ownerReason =
      !owner && t("연구 소유자만 보관하거나 휴지통으로 옮길 수 있어요.");
  async function perform(fn: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className={`settings-page ${embedded ? "settings-embedded" : ""}`}>
      {confirmDialog}
      {!embedded && (
        <PageHeader
          title={t("연구 설정")}
          description={research.name}
          meta={
            <>
              <span className="settings-summary-chip">
                {t("현재 단계 · {title}", {
                  title:
                    data.phases.find((p) => p.id === research.currentPhaseId)
                      ?.title ?? t("단계 미지정"),
                })}
              </span>
              <span className="settings-summary-chip">
                {t("지도교수 {count}명", {
                  count: (research.advisorEmails ?? []).length,
                })}
              </span>
              <span className="settings-summary-chip">
                {t("키워드 {count}개", { count: keywords.length })}
              </span>
              {research.submissionDate && (
                <span className="settings-summary-chip">
                  {t("목표일 {date}", { date: research.submissionDate })}
                </span>
              )}
            </>
          }
        />
      )}
      <div className="settings-layout">
        <nav aria-label={t("연구 설정 항목")} hidden={embedded}>
          {[
            ["basic", "file", t("기본 정보")],
            ["members", "users", t("공동연구자")],
            ["phases", "chart", t("연구 단계")],
            ["lifecycle", "folder", t("보관 및 삭제")],
          ].map(([id, icon, label]) => (
            <button
              key={id}
              aria-current={tab === id ? "page" : undefined}
              ref={tab === id ? showCurrentItem : undefined}
              onClick={() => {
                if (dirty) {
                  toast.info(t("바꾼 내용을 먼저 저장하거나 취소해 주세요."));
                  return;
                }
                setError("");
                setParams({ tab: id });
              }}
            >
              <Icon name={icon} size={18} />
              {label}
            </button>
          ))}
        </nav>
        <div className="settings-body">
          {error && tab !== "members" && (
            <p className="rms-error" role="alert">
              {error}
            </p>
          )}
          {tab === "basic" ? (
            <>
              <section className="settings-section">
                <h2>{t("기본 정보")}</h2>
                <form
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault();
                    void perform(async () => {
                      const saved = await saveResearch({
                        ...base.current!,
                        name: name.trim(),
                        description: description.trim(),
                        purpose: purpose.trim() || undefined,
                        questions: parseQuestions(questions),
                        submissionDate: submission || undefined,
                        keywords: keywordList.length ? keywordList : undefined,
                        citationStyle: readCitationStyle(citation),
                      });
                      base.current = saved;
                      setKeywords(readKeywords(saved.keywords));
                      setKeywordDraft("");
                      setCitation(saved.citationStyle ?? NO_CITATION_STYLE);
                      setName(saved.name);
                      setDescription(saved.description);
                      setPurpose(saved.purpose ?? "");
                      setQuestions(questionsText(saved.questions));
                      setSubmission(saved.submissionDate ?? "");
                      guard.clear();
                      toast.success(t("연구 정보를 저장했어요."));
                    });
                  }}
                >
                  <FormField
                    label={t("연구 이름")}
                    error={
                      nameBlank ? t("연구 이름을 입력해 주세요.") : undefined
                    }
                  >
                    <Input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      maxLength={120}
                      required
                    />
                  </FormField>
                  <FormField
                    label={
                      <>
                        {" "}
                        {t("설명")} <small>{tc("optional", "선택")}</small>{" "}
                      </>
                    }
                  >
                    <Textarea
                      rows={dense ? 2 : 5}
                      value={description}
                      maxLength={3000}
                      onChange={(e) => setDescription(e.target.value)}
                    />
                  </FormField>
                  <FormField
                    label={
                      <>
                        {" "}
                        {t("연구 목적")}{" "}
                        <small>{tc("optional", "선택")}</small>{" "}
                      </>
                    }
                  >
                    <Textarea
                      rows={dense ? 1 : 3}
                      value={purpose}
                      maxLength={PURPOSE_MAX}
                      onChange={(e) => setPurpose(e.target.value)}
                      placeholder={t(
                        "이 연구로 무엇을 밝히려 하는지 한두 문장으로 적어요.",
                      )}
                    />
                  </FormField>
                  {!purpose.trim() &&
                    planExcerpt(data.documents, research.id) && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() => {
                          const excerpt = planExcerpt(
                            data.documents,
                            research.id,
                          );
                          if (excerpt) setPurpose(excerpt);
                        }}
                      >
                        {t("계획서에서 가져오기")}
                      </Button>
                    )}
                  <FormField
                    label={
                      <>
                        {" "}
                        {t("연구 질문")}{" "}
                        <small>
                          {t("선택 · 한 줄에 하나씩, 5개까지")}
                        </small>{" "}
                      </>
                    }
                  >
                    <Textarea
                      rows={dense ? 2 : 4}
                      value={questions}
                      onChange={(e) => setQuestions(e.target.value)}
                    />
                  </FormField>
                  <FormField
                    label={
                      <>
                        {t("투고 또는 제출 목표일")}{" "}
                        <small>{tc("optional", "선택")}</small>
                      </>
                    }
                    hint={t(
                      "연구 홈에 D-Day로 보이고, 로드맵 계획 제안에 미리 채워져요.",
                    )}
                    error={
                      submissionProblem
                        ? t("오늘 뒤 5년 안의 날짜만 저장해요.")
                        : undefined
                    }
                  >
                    <DateField value={submission} onChange={setSubmission} />
                  </FormField>
                  <ResearchProfileFields
                    keywords={keywords}
                    onKeywordsChange={setKeywords}
                    keywordDraft={keywordDraft}
                    onKeywordDraftChange={setKeywordDraft}
                    citation={citation}
                    onCitationChange={setCitation}
                    disabled={busy}
                  />
                  <div className="bottom-actions">
                    <Button
                      variant="outline"
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        base.current = research;
                        setKeywords(readKeywords(research.keywords));
                        setKeywordDraft("");
                        setCitation(
                          research.citationStyle ?? NO_CITATION_STYLE,
                        );
                        setName(research.name);
                        setDescription(research.description);
                        setPurpose(research.purpose ?? "");
                        setQuestions(questionsText(research.questions));
                        setSubmission(research.submissionDate ?? "");
                      }}
                    >
                      {t("취소")}
                    </Button>
                    <Button
                      type="submit"
                      disabled={
                        busy || !name.trim() || !dirty || submissionProblem
                      }
                      aria-describedby={
                        unchangedReason ? unchangedReasonId : undefined
                      }
                    >
                      {busy ? t("저장 중") : t("저장")}
                    </Button>
                  </div>
                  <DisabledReason
                    id={unchangedReasonId}
                    reason={unchangedReason}
                  />
                </form>
              </section>
              <AdvisorSettings
                emails={research.advisorEmails ?? []}
                canEdit={
                  owner ||
                  members.some(
                    (m) => m.userId === user.id && m.status === "active",
                  )
                }
                busy={busy}
                onSave={(emails) =>
                  perform(async () => {
                    // 기본 정보 폼과 같은 기준값을 써서 서로 덮어쓰지 않게 합니다.
                    base.current = await saveResearch({
                      ...base.current!,
                      advisorEmails: emails,
                    });
                    toast.success(t("지도교수 목록을 저장했어요."));
                  })
                }
              />
            </>
          ) : tab === "members" ? (
            <section className="settings-section">
              <h2>{t("공동연구자")}</h2>
              <p>
                {t(
                  "공동연구자는 공동 기록을 함께 보고 편집할 수 있어요. ‘나만 보기’로 둔 기록, 개인 메모, AI 대화, 선택하지 않은 AI 제안은 다른 공동연구자에게 보이지 않아요.",
                )}
              </p>
              <div className="member-list">
                {members.map((m) => (
                  <div key={m.userId} className="member-row">
                    <span className="avatar">{m.name.slice(0, 1)}</span>
                    <div>
                      <strong>{m.name}</strong>
                      <small>{m.email}</small>
                    </div>
                    <StatusBadge
                    >
                      {m.role === "owner"
                        ? t("소유자")
                        : m.status === "pending"
                          ? t("수락 대기")
                          : t("편집자")}
                    </StatusBadge>
                    {owner && m.userId !== user.id && (
                      <Button
                        variant="ghost"
                        disabled={busy}
                        onClick={async () => {
                          if (
                            await confirm({
                              title:
                                m.status === "pending"
                                  ? t("{name}님의 초대를 취소할까요?", {
                                      name: m.name,
                                    })
                                  : t(
                                      "{name}님의 연구 접근을 해제할까요? 작성한 공동 기록은 그대로 남아요.",
                                      { name: m.name },
                                    ),
                              confirmLabel:
                                m.status === "pending"
                                  ? t("초대 취소")
                                  : t("접근 해제"),
                              destructive: true,
                            })
                          )
                            void perform(() =>
                              w.action("rms_member_action", {
                                researchId,
                                action: "remove",
                                userId: m.userId,
                              }),
                            );
                        }}
                      >
                        {m.status === "pending"
                          ? t("초대 취소")
                          : t("접근 해제")}
                      </Button>
                    )}
                  </div>
                ))}
              </div>
              {w.mode === "connected" ? (
                <ProjectInvites
                  researchId={researchId}
                  canInviteEditor={owner}
                  canInviteAdvisor={
                    owner ||
                    members.some(
                      (m) => m.userId === user.id && m.status === "active",
                    )
                  }
                />
              ) : (
                owner && (
                  <form
                    noValidate
                    onSubmit={(e) => {
                      e.preventDefault();
                      void perform(async () => {
                        await w.action("rms_member_action", {
                          researchId,
                          action: "invite",
                          email: email.trim(),
                        });
                        setEmail("");
                        toast.success(
                          t(
                            "초대했어요. 상대방이 수락하면 공동연구에 참여해요.",
                          ),
                        );
                      });
                    }}
                  >
                    <FormField label={t("공동연구자 이메일")} error={error}>
                      <Input
                        type="email"

                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={t("예: name@example.com")}
                      />
                    </FormField>
                    <p className="settings-note">
                      {t(
                        "마진 계정이 있는 사람만 초대할 수 있어요. 공동연구자도 검토 요청을 만들어 수정 결과를 교수님께 공유할 수 있어요.",
                      )}
                    </p>
                    <div className="bottom-actions">
                      <Button
                        type="submit"
                        disabled={busy || !email.trim()}
                        aria-describedby={
                          inviteReason ? inviteReasonId : undefined
                        }
                      >
                        {t("초대하기")}
                      </Button>
                    </div>
                    <DisabledReason id={inviteReasonId} reason={inviteReason} />
                  </form>
                )
              )}
            </section>
          ) : tab === "phases" ? (
            <section className="settings-section">
              <h2>{t("연구 단계")}</h2>
              <p>
                {t(
                  "연구 흐름에서 단계 이름과 순서를 바꾸고 현재 단계를 선택할 수 있어요. 할 일 기한은 그대로 유지돼요.",
                )}
              </p>
              <div className="settings-list">
                {data.phases
                  .filter((p) => p.researchId === researchId && !p.archivedAt)
                  .sort((a, b) => a.order - b.order)
                  .map((p) => (
                    <div key={p.id}>
                      <strong>{p.title}</strong>
                      <span>
                        {research.currentPhaseId === p.id
                          ? t("현재 단계")
                          : p.status === "done"
                            ? t("완료")
                            : p.status === "active"
                              ? t("진행 중")
                              : t("예정")}
                      </span>
                    </div>
                  ))}
              </div>
              <div className="bottom-actions">
                <Button asChild>
                  <Link to={`/r/${researchId}/flow`}>
                    {t("단계와 주요 목표 편집")}
                  </Link>
                </Button>
              </div>
            </section>
          ) : (
            <section className="settings-section">
              <h2>{t("보관 및 삭제")}</h2>
              <section className="lifecycle-block">
                <h3>{t("연구 보관")}</h3>
                <p>
                  {t(
                    "진행 중인 연구 목록에서 숨겨요. 기록, 공동연구자의 접근, 공유 중인 검토 요청은 그대로예요.",
                  )}
                </p>
                <Button
                  variant="outline"
                  disabled={!owner || busy}
                  aria-describedby={ownerReason ? ownerReasonId : undefined}
                  onClick={() =>
                    setConfirmAction(
                      research.archivedAt ? "restore" : "archive",
                    )
                  }
                >
                  {research.archivedAt ? t("연구 복원") : t("연구 보관")}
                </Button>
              </section>
              <section className="lifecycle-block danger-zone">
                <h3>{t("휴지통으로 옮기기")}</h3>
                <p>
                  {t(
                    "휴지통으로 옮기면 공동연구자가 이 연구에 접근할 수 없고, 공유 중인 검토 요청이 중지돼 교수님도 볼 수 없어요. 소유자는 휴지통에서 언제든 복원할 수 있고, 자동으로 완전히 삭제되지 않아요.",
                  )}
                </p>
                <Button
                  variant="destructive"
                  disabled={!owner || busy}
                  aria-describedby={ownerReason ? ownerReasonId : undefined}
                  onClick={() => setConfirmAction("trash")}
                >
                  {t("휴지통으로 옮기기")}
                </Button>
                <DisabledReason id={ownerReasonId} reason={ownerReason} />
              </section>
            </section>
          )}
        </div>
      </div>
      <Dialog
        open={!!confirmAction}
        onOpenChange={(v) => !v && !busy && setConfirmAction(null)}
      >
        <DialogContent className="rms-dialog">
          <DialogHeader>
            <DialogTitle>
              {confirmAction === "trash"
                ? t("연구를 휴지통으로 옮길까요?")
                : confirmAction === "archive"
                  ? t("연구를 보관할까요?")
                  : t("연구를 복원할까요?")}
            </DialogTitle>
            <DialogDescription>
              {confirmAction === "trash"
                ? t(
                    "공동연구자가 이 연구에 접근할 수 없고, 공유 중인 검토 요청이 중지돼 교수님도 볼 수 없어요. 휴지통에서 복원할 수 있지만, 검토 요청 공유는 자동으로 다시 시작되지 않아요.",
                  )
                : confirmAction === "archive"
                  ? t(
                      "진행 중인 연구 목록에서 숨겨요. 기록, 공동연구자의 접근, 공유 중인 검토 요청은 그대로이고, 보관함에서 복원할 수 있어요.",
                    )
                  : t("진행 중인 연구 목록에 다시 보여요.")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => setConfirmAction(null)}
            >
              {t("취소")}
            </Button>
            <Button
              variant={confirmAction === "trash" ? "destructive" : "default"}
              disabled={busy || !owner}
              onClick={() => {
                if (!owner) return;
                void perform(async () => {
                  if (confirmAction === "trash") {
                    await moveResearchToTrash(research, saveResearch);
                  } else {
                    await saveResearch({
                      ...research,
                      archivedAt:
                        confirmAction === "archive"
                          ? new Date().toISOString()
                          : undefined,
                    });
                  }
                  setConfirmAction(null);
                  guard.clear();
                  navigate(
                    confirmAction === "trash"
                      ? "/r?view=trash"
                      : confirmAction === "archive"
                        ? "/r?view=archived"
                        : "/r",
                  );
                });
              }}
            >
              {confirmAction === "trash"
                ? busy
                  ? t("옮기는 중")
                  : t("휴지통으로 옮기기")
                : confirmAction === "archive"
                  ? busy
                    ? t("보관하는 중")
                    : t("보관")
                  : busy
                    ? t("복원하는 중")
                    : t("복원")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PasswordSettings() {
  const { user, mode } = useWorkspace();
  const [authSupport, setAuthSupport] = useState<
    "checking" | "email" | "social" | "preview"
  >(mode === "connected" ? "checking" : "preview");
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (mode !== "connected") {
      setAuthSupport("preview");
      return;
    }
    let alive = true;
    void assertConnected()
      .auth.getUser()
      .then(({ data }) => {
        if (!alive) return;
        const authUser = data.user;
        const providers = Array.isArray(authUser?.app_metadata?.providers)
          ? (authUser.app_metadata.providers as string[])
          : [];
        const hasEmailIdentity =
          providers.includes("email") ||
          authUser?.app_metadata?.provider === "email" ||
          (authUser?.identities ?? []).some((i) => i.provider === "email");
        setAuthSupport(hasEmailIdentity ? "email" : "social");
      })
      .catch(() => {
        if (alive) setAuthSupport("email");
      });
    return () => {
      alive = false;
    };
  }, [mode, user.id]);

  const passwordReason = useDisabledReason(
    !busy &&
      (!current || !next || !confirmation) &&
      t("세 칸을 모두 입력하면 비밀번호를 바꿀 수 있어요."),
  );
  if (authSupport === "checking") return null;
  if (authSupport === "preview") {
    return (
      <section className="password-settings">
        <h3>{t("비밀번호 변경")}</h3>
        <p className="settings-note">
          {t("미리보기에서는 비밀번호를 바꿀 수 없어요.")}
        </p>
      </section>
    );
  }
  if (authSupport === "social") {
    return (
      <section className="password-settings">
        <h3>{t("비밀번호 변경")}</h3>
        <p className="settings-note">
          {t("소셜 로그인 계정은 여기서 비밀번호를 바꿀 수 없어요.")}
        </p>
      </section>
    );
  }
  return (
    <section className="password-settings">
      <h3>{t("비밀번호 변경")}</h3>
      <p>{t("현재 비밀번호를 확인한 뒤 새 비밀번호로 바꿔요.")}</p>
      <form
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          setError("");
          setSuccess(false);
          if (next.length < 8) {
            setError(t("새 비밀번호는 8자 이상으로 입력해 주세요."));
            return;
          }
          if (next !== confirmation) {
            setError(t("새 비밀번호 확인이 일치하지 않아요."));
            return;
          }
          if (current === next) {
            setError(t("현재 비밀번호와 다른 비밀번호를 입력해 주세요."));
            return;
          }
          setBusy(true);
          try {
            if (mode !== "connected")
              throw new Error(t("미리보기에서는 비밀번호를 바꿀 수 없어요."));
            await changeAccountPassword(user, current, next, confirmation);
            setCurrent("");
            setNext("");
            setConfirmation("");
            setSuccess(true);
          } catch (e) {
            setError(friendlyError(e));
          } finally {
            setBusy(false);
          }
        }}
      >
        <FormField label={t("현재 비밀번호")}>
          <Input
            type="password"
            autoComplete="current-password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            required
            disabled={busy}
          />
        </FormField>
        <FormField
          label={t("새 비밀번호")}
          hint={next ? undefined : PASSWORD_HELP}
        >
          <Input
            type="password"
            autoComplete="new-password"
            value={next}
            onChange={(e) => setNext(e.target.value)}
            minLength={MIN_PASSWORD_LENGTH}
            required
            disabled={busy}
          />
        </FormField>
        {next && <PasswordStrength value={next} />}
        <FormField label={t("새 비밀번호 확인")}>
          <Input
            type="password"
            autoComplete="new-password"
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            required
            disabled={busy}
          />
        </FormField>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        {success && <p role="status">{t("비밀번호를 바꿨어요.")}</p>}
        <div className="settings-form-actions">
          <Button
            type="submit"
            disabled={busy || !current || !next || !confirmation}
            aria-describedby={passwordReason.describedBy}
          >
            {busy ? t("변경 중") : t("비밀번호 변경")}
          </Button>
        </div>
        {passwordReason.node}
      </form>
    </section>
  );
}
